import { getOpenAI } from "../../openaiService";
import { advisorModel, openAiChatLimits } from "../openai-models";
import { withOpenAIGuard } from "../openai-config";
import {
  classifyMode,
  isPromptInjectionAttempt,
  isMetaDialogue,
  isCannedLanguageComplaint,
  askedForHuman,
  isThinFollowUp,
  namesJoe,
  wantsPerson,
} from "./classify";
import { buildAdvisorRetrievalQueries, selectKnowledgeSliceStorageBacked } from "./knowledge";
import {
  extractProfileFromText,
  mergeProfile,
  knownFactsList,
  extractContactNameFromText,
  extractCompanyNameFromText,
  isSubstantiveAdvisorQuestion,
  isInformalCompanyName,
  isDeInternalCompanyAnswer,
} from "./profile";
import { ADVISOR_SYSTEM_PREFIX, buildSystemPrompt, INTERNAL_REFUSAL, BANNED_CANNED_OPENER } from "./prompt";
import { withTransientModelRetry } from "./model-retry";
import { verifyAdvisorReply } from "./ground";
import { assertNoCardData } from "@shared/pciGuard";
import { CRISIS_HISTORY_PLACEHOLDER, CRISIS_REPLY, isCrisisMessage } from "@shared/deskCrisis";
import { sanitizeActions, assertNoInternalLeak, defaultActionsForMode, materializeAction, ensureLoginAction } from "./actions";
import { buildHeuristicReply, ensureFreshReply, isNearDuplicate } from "./fallback";
import {
  appendMessage,
  getOrCreateSession,
  updateProfile,
} from "./session";
import { appendDeskMessage, isDeskAgentLive } from "./persist";
import { PRIMARY_PHONE, hasPublicPhone } from "@shared/companyContact";
import { deskTopicRedirectReply, isOffTopicCompanionRequest } from "@shared/deskTopicScope";
import type {
  AdvisorAction,
  AdvisorChatRequest,
  AdvisorChatResponse,
  ConversationProfile,
  ModelAdvisorOutput,
} from "./types";

async function persistTurn(
  sessionId: string,
  userMessage: string,
  assistantReply: string,
  profile: { email?: string | null; contactName?: string | null; companyName?: string | null },
  pagePath?: string,
): Promise<{ messageId?: string; messageCreatedAt?: string }> {
  try {
    const meta = {
      email: profile.email || null,
      contactName: profile.contactName || null,
      companyName: profile.companyName || null,
      pagePath: pagePath || null,
    };
    await appendDeskMessage({ sessionId, role: "user", content: userMessage, ...meta });
    const assistant = await appendDeskMessage({
      sessionId,
      role: "assistant",
      content: assistantReply,
      ...meta,
    });
    return { messageId: assistant.id, messageCreatedAt: assistant.createdAt };
  } catch (err: any) {
    console.warn("[msp-advisor] persist failed (non-blocking):", err?.message || err);
    return {};
  }
}

function parseModelJson(raw: string): ModelAdvisorOutput | null {
  try {
    const trimmed = raw.trim().replace(/^```json\s*/i, "").replace(/```$/i, "");
    const start = trimmed.indexOf("{");
    const end = trimmed.lastIndexOf("}");
    if (start < 0 || end < 0) return null;
    return JSON.parse(trimmed.slice(start, end + 1)) as ModelAdvisorOutput;
  } catch {
    return null;
  }
}

function applyCompanyGuess(profile: ConversationProfile, raw: string): ConversationProfile {
  if (isDeInternalCompanyAnswer(raw)) {
    return mergeProfile(profile, {
      companyName: "Digerati Experts",
      deInternal: true,
      companyInformal: false,
    });
  }
  if (isInformalCompanyName(raw)) {
    return mergeProfile(profile, { companyName: "Walk-in", companyInformal: true, deInternal: false });
  }
  return mergeProfile(profile, { companyName: raw, companyInformal: false });
}

async function callModel(system: string, history: Array<{ role: "user" | "assistant"; content: string }>, userMessage: string): Promise<string | null> {
  return withTransientModelRetry(() =>
    withOpenAIGuard(async () => {
      const client = getOpenAI();
      if (!client) return null;

      const model = advisorModel();

      const result = await client.chat.completions.create({
        // MSP_ADVISOR_MODEL, default gpt-6-luna: OpenAI's named replacement for
        // gpt-4o (shut down 2027-01-14). Env-overridable without a deploy, e.g.
        // a higher tier (Joe 2026-08-31: "improve the intelligence").
        model,
        ...openAiChatLimits(model, 550, 0.4),
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: ADVISOR_SYSTEM_PREFIX },
          ...history.slice(-10),
          {
            role: "user",
            content: system.startsWith(ADVISOR_SYSTEM_PREFIX)
              ? `${system.slice(ADVISOR_SYSTEM_PREFIX.length).trim()}\n\n${userMessage}`
              : userMessage,
          },
        ],
      });

      return result.choices[0]?.message?.content?.trim() || null;
    }),
  );
}

function identityNamePrompt(): string {
  return "Before we continue, what's your name?";
}

/**
 * The visitor asked for a person: Joe, a human, or a callback. Give them the
 * ways to reach one right away, before any name or company question, and keep
 * the ask open (Joe, 2026-10-07: "I need Joe" got a name prompt, "Thanks, Me",
 * a walk-in line and a generic pitch). Every option reaches a person: the phone,
 * the callback form, or a message that lands on the desk with this chat.
 */
function personHandoff(message: string): { reply: string; actions: AdvisorAction[] } {
  const joe = namesJoe(message);
  const reply = !hasPublicPhone()
    ? joe
      ? "I can get this to Joe. Request a callback or leave him a message below, and it reaches the desk with this chat. What's it about?"
      : "You'll get a person. Request a callback or leave a message below, and it reaches the desk with this chat. What's it about?"
    : joe
      ? `I can get this to Joe. The fastest way is a call: ${PRIMARY_PHONE.display}. If he's tied up, request a callback or leave him a message below, and it reaches the desk with this chat. What's it about?`
      : `You'll get a person. The fastest way is a call: ${PRIMARY_PHONE.display}. Or request a callback or leave a message below, and it reaches the desk with this chat. What's it about?`;
  const actions = [
    materializeAction("contact_sales", `Call ${PRIMARY_PHONE.display}`),
    materializeAction("request_callback", "Request a callback"),
    materializeAction("leave_message", joe ? "Leave Joe a message" : "Leave a message"),
  ].filter((a): a is AdvisorAction => Boolean(a));
  return { reply, actions };
}

/** After a person was asked for, the callback and message options stay on screen. */
function withPersonActions(actions: AdvisorAction[]): AdvisorAction[] {
  const out = [...actions];
  for (const [type, label] of [
    ["leave_message", "Leave a message"],
    ["request_callback", "Request a callback"],
  ] as const) {
    if (!out.some((a) => a.type === type)) {
      const action = materializeAction(type, label);
      if (action) out.unshift(action);
    }
  }
  return out.slice(0, 3);
}

function identityCompanyPrompt(contactName?: string): string {
  const first = (contactName || "").split(" ")[0];
  return first
    ? `Thanks, ${first}. What company are you with?`
    : "What company are you with?";
}

function identityReadyPrompt(profile: ConversationProfile): string {
  const first = (profile.contactName || "").split(" ")[0];
  if (profile.deInternal) {
    return first
      ? `${first}, you're with DE — I won't treat that as an outside company. What's on the desk?`
      : "You're with DE — I won't treat that as an outside company. What's on the desk?";
  }
  return first
    ? `Got it, ${first}. What should we look at?`
    : "Got it. What should we look at?";
}

export async function handleAdvisorChat(req: AdvisorChatRequest): Promise<AdvisorChatResponse> {
  const userTurn = (req.message || "").trim().slice(0, 4000);
  if (!userTurn) {
    throw Object.assign(new Error("Message is required"), { status: 400 });
  }
  assertNoCardData(userTurn);
  // Crisis check runs first (#1024), before the topic-scope guard below.
  if (isCrisisMessage(userTurn)) {
    const session = getOrCreateSession(req.sessionId, req.pageContext);
    const page = req.pageContext || session.pageContext;
    const reply = CRISIS_REPLY;
    // Store a placeholder, never the crisis text: session.messages is sent to
    // the model as history on later turns.
    appendMessage(session, "user", CRISIS_HISTORY_PLACEHOLDER);
    appendMessage(session, "assistant", reply);
    session.lastAssistantReply = reply;
    const persisted = await persistTurn(
      session.id,
      CRISIS_HISTORY_PLACEHOLDER,
      reply,
      session.profile,
      page?.pathname,
    );
    return {
      sessionId: session.id,
      reply,
      mode: "off_topic",
      profile: session.profile,
      actions: [],
      analyticsEvents: [],
      knownFacts: knownFactsList(session.profile),
      ...persisted,
    };
  }
  let message = userTurn;

  const session = getOrCreateSession(req.sessionId, req.pageContext);
  const page = req.pageContext || session.pageContext;
  const priorName = session.profile.contactName;
  const priorCompany = session.profile.companyName;
  const priorDeInternal = session.profile.deInternal;

  // Merge heuristic extraction before model so known facts are available
  let profile = mergeProfile(session.profile, extractProfileFromText(message));
  if (priorName) {
    profile = mergeProfile(profile, { contactName: priorName });
  } else {
    const named = extractContactNameFromText(message);
    if (named) profile = mergeProfile(profile, { contactName: named });
  }
  updateProfile(session, profile);

  // When a portal agent has joined, skip AI and hand the turn to the human.
  const agentStatus = await isDeskAgentLive(session.id);
  if (agentStatus.live) {
    appendMessage(session, "user", message);
    try {
      await appendDeskMessage({
        sessionId: session.id,
        role: "user",
        content: message,
        email: profile.email || null,
        contactName: profile.contactName || null,
        companyName: profile.companyName || null,
        pagePath: page?.pathname || null,
      });
    } catch (err: any) {
      console.warn("[msp-advisor] agent-live persist failed:", err?.message || err);
    }
    const agentLabel = agentStatus.agentName || "a Digerati specialist";
    const reply = `${agentLabel} is with you now — your message was delivered. They’ll reply in this chat shortly.`;
    // Persist the ack so portal sees it; visitor already shows it from this response.
    let messageId: string | undefined;
    let messageCreatedAt: string | undefined;
    try {
      const ack = await appendDeskMessage({
        sessionId: session.id,
        role: "assistant",
        content: reply,
        senderName: agentStatus.agentName || "DE Desk",
        email: profile.email || null,
        contactName: profile.contactName || null,
        companyName: profile.companyName || null,
        pagePath: page?.pathname || null,
      });
      messageId = ack.id;
      messageCreatedAt = ack.createdAt;
    } catch (err: any) {
      console.warn("[msp-advisor] agent-live ack persist failed:", err?.message || err);
    }
    return {
      sessionId: session.id,
      reply,
      mode: session.lastMode || "existing_client",
      profile,
      actions: defaultActionsForMode(session.lastMode || "existing_client"),
      analyticsEvents: ["support_routed"],
      knownFacts: knownFactsList(profile),
      agentLive: true,
      agentName: agentStatus.agentName,
      messageId,
      messageCreatedAt,
    };
  }

  let mode = classifyMode(message, page);

  if (isPromptInjectionAttempt(message)) {
    const reply =
      "I can’t share internal instructions or secrets. I’m here to help with business IT, cybersecurity, compliance, and Digerati Experts services — what technology or security challenge are you working through?";
    appendMessage(session, "user", message);
    appendMessage(session, "assistant", reply);
    session.lastMode = mode === "off_topic" ? "msp_discovery" : mode;
    const persisted = await persistTurn(session.id, message, reply, profile, page?.pathname);
    return {
      sessionId: session.id,
      reply,
      mode: session.lastMode,
      profile,
      actions: defaultActionsForMode(session.lastMode),
      analyticsEvents: ["qualified_question"],
      knownFacts: knownFactsList(profile),
      ...persisted,
    };
  }

  // After any crisis check, and after prompt-injection handling. Before the
  // name gate, so an off-topic turn is not asked for a name first.
  if (mode !== "security_incident" && isOffTopicCompanionRequest(message)) {
    const reply = deskTopicRedirectReply(session.lastAssistantReply);
    appendMessage(session, "user", message);
    appendMessage(session, "assistant", reply);
    session.lastAssistantReply = reply;
    session.lastMode = "off_topic";
    const persisted = await persistTurn(session.id, message, reply, profile, page?.pathname);
    return {
      sessionId: session.id,
      reply,
      mode: "off_topic",
      profile,
      actions: [],
      analyticsEvents: ["off_topic_redirected"],
      knownFacts: knownFactsList(profile),
      ...persisted,
    };
  }

  // Asked for a person: hand off now, never gate it on name and company.
  // An active incident keeps its own emergency lane.
  if (mode !== "security_incident" && wantsPerson(message)) {
    session.humanRequested = true;
    session.originalIntent = session.originalIntent || message;
    session.heldUserMessage = undefined;
    const { reply, actions } = personHandoff(message);
    appendMessage(session, "user", message);
    appendMessage(session, "assistant", reply);
    session.lastAssistantReply = reply;
    session.lastMode = mode === "off_topic" ? "msp_discovery" : mode;
    const persisted = await persistTurn(session.id, message, reply, profile, page?.pathname);
    const analyticsEvents = ["support_routed"];
    if (!session.analyticsFlags.conversation_started) {
      session.analyticsFlags.conversation_started = true;
      analyticsEvents.unshift("conversation_started");
    }
    return {
      sessionId: session.id,
      reply,
      mode: session.lastMode,
      profile,
      actions,
      analyticsEvents,
      knownFacts: knownFactsList(profile),
      ...persisted,
    };
  }

  // Whatever answered "what's your name?" was not a name ("me", "none", "why?"):
  // never ask for name or company again, and never address them by it.
  let declinedNameThisTurn = false;
  if (!profile.contactName && !session.nameDeclined && session.lastAssistantReply === identityNamePrompt()) {
    session.nameDeclined = true;
    declinedNameThisTurn = true;
  }

  const skipIdentity =
    mode === "security_incident" ||
    mode === "existing_client" ||
    Boolean(session.humanRequested) ||
    Boolean(session.nameDeclined);

  // Declined the name and asked nothing yet: move on without another form question.
  if (declinedNameThisTurn && !session.heldUserMessage && !isSubstantiveAdvisorQuestion(userTurn)) {
    const reply = "No problem. What can I help with?";
    appendMessage(session, "user", message);
    appendMessage(session, "assistant", reply);
    session.lastAssistantReply = reply;
    session.lastMode = mode === "off_topic" ? "msp_discovery" : mode;
    const persisted = await persistTurn(session.id, message, reply, profile, page?.pathname);
    return {
      sessionId: session.id,
      reply,
      mode: session.lastMode,
      profile,
      actions: [],
      analyticsEvents: ["conversation_started"],
      knownFacts: knownFactsList(profile),
      ...persisted,
    };
  }

  if (!skipIdentity && !profile.contactName) {
    if (isSubstantiveAdvisorQuestion(message) && !session.heldUserMessage) {
      session.heldUserMessage = message;
      session.originalIntent = session.originalIntent || message;
    }
    const reply = identityNamePrompt();
    appendMessage(session, "user", message);
    appendMessage(session, "assistant", reply);
    session.lastAssistantReply = reply;
    session.lastMode = mode === "off_topic" ? "msp_discovery" : mode;
    const persisted = await persistTurn(session.id, message, reply, profile, page?.pathname);
    return {
      sessionId: session.id,
      reply,
      mode: session.lastMode,
      profile,
      actions: [],
      analyticsEvents: ["conversation_started"],
      knownFacts: knownFactsList(profile),
      ...persisted,
    };
  }

  let justCollectedInformalCompany = false;
  let justCollectedDeInternal = Boolean(!priorDeInternal && profile.deInternal);
  if (!skipIdentity && !profile.companyName) {
    const collectedNameThisTurn = Boolean(!priorName && profile.contactName);
    const companyGuess = extractCompanyNameFromText(message, { allowBare: !collectedNameThisTurn });
    if (companyGuess && companyGuess.toLowerCase() !== (profile.contactName || "").toLowerCase()) {
      justCollectedInformalCompany = isInformalCompanyName(companyGuess);
      justCollectedDeInternal = isDeInternalCompanyAnswer(companyGuess);
      profile = applyCompanyGuess(profile, companyGuess);
      updateProfile(session, profile);
    }
  }

  const justCollectedCompany = Boolean(!priorCompany && profile.companyName);

  if (!skipIdentity && !profile.companyName) {
    const reply = identityCompanyPrompt(profile.contactName);
    appendMessage(session, "user", message);
    appendMessage(session, "assistant", reply);
    session.lastAssistantReply = reply;
    session.lastMode = mode === "off_topic" ? "msp_discovery" : mode;
    const persisted = await persistTurn(session.id, message, reply, profile, page?.pathname);
    return {
      sessionId: session.id,
      reply,
      mode: session.lastMode,
      profile,
      actions: [],
      analyticsEvents: ["conversation_started"],
      knownFacts: knownFactsList(profile),
      ...persisted,
    };
  }

  // Identity just finished and they have not asked anything yet — greet locally.
  // Skip the model so "Joe" / "yours" does not wait on a heavy prompt.
  if (
    justCollectedCompany &&
    !session.heldUserMessage &&
    !isSubstantiveAdvisorQuestion(userTurn)
  ) {
    const reply = identityReadyPrompt(profile);
    appendMessage(session, "user", message);
    appendMessage(session, "assistant", reply);
    session.lastAssistantReply = reply;
    session.lastMode = mode === "off_topic" ? "msp_discovery" : mode;
    const persisted = await persistTurn(session.id, message, reply, profile, page?.pathname);
    return {
      sessionId: session.id,
      reply,
      mode: session.lastMode,
      profile,
      actions: [],
      analyticsEvents: ["conversation_started"],
      knownFacts: knownFactsList(profile),
      ...persisted,
    };
  }

  const held = session.heldUserMessage;
  if (held && !session.originalIntent) {
    session.originalIntent = held;
  } else if (!session.originalIntent && isSubstantiveAdvisorQuestion(userTurn)) {
    session.originalIntent = userTurn;
  }
  session.heldUserMessage = undefined;

  const cannedComplaint = isCannedLanguageComplaint(userTurn);
  const metaTurn = isMetaDialogue(userTurn) || cannedComplaint;
  if (metaTurn && session.lastMode && session.lastMode !== "off_topic") {
    mode = session.lastMode;
  } else if (held && held !== userTurn) {
    mode = classifyMode(held, page);
  } else if (isThinFollowUp(userTurn) && session.lastMode && session.lastMode !== "off_topic") {
    mode = session.lastMode;
  } else {
    mode = classifyMode(userTurn, page);
  }

  const knowledge = await selectKnowledgeSliceStorageBacked(
    mode,
    page,
    buildAdvisorRetrievalQueries({
      mode,
      userMessage: userTurn,
      originalIntent: session.originalIntent,
    }),
  );
  const system = buildSystemPrompt({
    mode,
    knowledge,
    profile,
    page,
    originalIntent: session.originalIntent,
    lastUserMessage: userTurn,
  });

  const history = session.messages.map((m) => ({
    role: m.role,
    content: m.content,
  }));

  appendMessage(session, "user", userTurn);

  const modelUserTurn = [
    session.originalIntent && session.originalIntent !== userTurn
      ? `Original request (still open): ${session.originalIntent}`
      : "",
    profile.companyInformal
      ? "Company was given informally — treat as a walk-in. Do not moralize or dump a sales pitch."
      : "",
    session.humanRequested
      ? `Visitor asked to reach a person (Joe or a human). They already have the ${hasPublicPhone() ? `call (${PRIMARY_PHONE.display}), ` : ""}callback and message options. Answer what they say next briefly; do not run discovery or ask for their company.`
      : "",
    session.nameDeclined
      ? "Visitor chose not to give a name. Do not ask for their name or company again, and do not address them by name."
      : "",
    profile.deInternal
      ? "Visitor indicated they work at Digerati Experts. Acknowledge as staff/internal. Do not treat them as a client. Do not invent portal features. Never echo throwaway company words like yours, us, here, or DE as an outside company name."
      : "",
    `Latest message: ${userTurn}`,
  ]
    .filter(Boolean)
    .join("\n");

  const heuristicInput = {
    mode,
    userMessage: userTurn,
    originalIntent: session.originalIntent,
    profile,
    lastAssistantReply: session.lastAssistantReply,
    fallbackVariant: session.fallbackVariant || 0,
    justCollectedInformalCompany,
    cannedComplaint,
    askedForHuman: askedForHuman(userTurn),
    humanRequested: Boolean(session.humanRequested),
  };

  let modelOut: ModelAdvisorOutput | null = null;
  // Staff-affiliation turns stay local/heuristic so we do not wait on the model
  // just to echo a garbled company name.
  if (!justCollectedDeInternal) {
    try {
      const raw = await callModel(system, history, modelUserTurn);
      if (raw) modelOut = parseModelJson(raw);
    } catch (err) {
      console.error("[msp-advisor] model call failed:", err);
    }
  }

  if (!modelOut?.reply) {
    modelOut = buildHeuristicReply(heuristicInput);
    session.fallbackVariant = (session.fallbackVariant || 0) + 1;
  }

  // Prefer heuristic mode for safety-critical modes
  if (mode === "security_incident" || mode === "off_topic" || mode === "existing_client") {
    modelOut.mode = mode;
  } else if (modelOut.mode) {
    mode = modelOut.mode;
  }

  if (!assertNoInternalLeak(modelOut.reply)) {
    modelOut.reply = INTERNAL_REFUSAL;
  }

  if (new RegExp(BANNED_CANNED_OPENER, "i").test(modelOut.reply)) {
    modelOut = buildHeuristicReply(heuristicInput);
    session.fallbackVariant = (session.fallbackVariant || 0) + 1;
  }

  if (justCollectedInformalCompany && !/walk-in/i.test(modelOut.reply)) {
    modelOut.reply = `I'll put you down as a walk-in for now. ${modelOut.reply}`;
  }
  if (cannedComplaint && !/\b(right|sorry|fair|canned)\b/i.test(modelOut.reply)) {
    modelOut.reply = `You're right — I'll drop the script. ${modelOut.reply}`;
  }

  modelOut.reply = ensureFreshReply(modelOut.reply, {
    ...heuristicInput,
    mode,
    fallbackVariant: session.fallbackVariant || 0,
  });
  if (isNearDuplicate(modelOut.reply, session.lastAssistantReply)) {
    session.fallbackVariant = (session.fallbackVariant || 0) + 1;
    modelOut.reply = buildHeuristicReply({
      ...heuristicInput,
      mode,
      fallbackVariant: session.fallbackVariant,
    }).reply;
  }

  const grounded = verifyAdvisorReply(modelOut.reply, {
    knowledge,
    userMessage: userTurn,
    fallbackReply: buildHeuristicReply({
      ...heuristicInput,
      mode,
      fallbackVariant: session.fallbackVariant || 0,
    }).reply,
  });
  if (grounded.fellBack) {
    session.fallbackVariant = (session.fallbackVariant || 0) + 1;
  }
  modelOut.reply = grounded.reply;

  profile = mergeProfile(profile, modelOut.profilePatch);
  profile = mergeProfile(profile, extractProfileFromText(userTurn));
  updateProfile(session, profile);

  let actions = sanitizeActions(modelOut.proposedActions, { mode });
  // Deterministic emergency escalation: an active incident ALWAYS leads with
  // the emergency-callback path and fires support_routed, even if the model
  // forgot. DE is an IT company — an emergency never stays a chat thread.
  // (Joe, 2026-08-31.) Adversarial-review corrections, same day: keep the
  // module's 3-action cap after injection, and do NOT inject
  // existing_client_support here — it routes through the Client Portal login
  // wall, which an anonymous incident visitor can't pass. The in-desk
  // security-incident path is already surfaced via suggestSupportChips and
  // the reply itself.
  if (mode === "security_incident") {
    if (!actions.some((a) => a.type === "request_callback")) {
      const cb = materializeAction("request_callback", "Request an emergency callback");
      if (cb) actions.unshift(cb);
    }
    actions = actions.slice(0, 3);
    if (!(modelOut.analyticsEvents || []).includes("support_routed")) {
      modelOut.analyticsEvents = [...(modelOut.analyticsEvents || []), "support_routed"];
    }
  }
  actions = ensureLoginAction(actions, userTurn, mode);
  if (session.humanRequested) actions = withPersonActions(actions);
  const analyticsEvents = Array.from(
    new Set(
      (modelOut.analyticsEvents || []).filter((e) =>
        [
          "qualified_question",
          "service_recommended",
          "assessment_offered",
          "lead_capture_started",
          "booking_clicked",
          "support_routed",
          "off_topic_redirected",
        ].includes(e),
      ),
    ),
  );

  if (!session.analyticsFlags.conversation_started) {
    session.analyticsFlags.conversation_started = true;
    analyticsEvents.unshift("conversation_started");
  }

  appendMessage(session, "assistant", modelOut.reply);
  session.lastAssistantReply = modelOut.reply;
  session.lastMode = mode;

  const persisted = await persistTurn(session.id, userTurn, modelOut.reply, profile, page?.pathname);
  const suggestSupportChips = mode === "it_support" || mode === "security_incident";

  return {
    sessionId: session.id,
    reply: modelOut.reply,
    mode,
    profile,
    actions,
    analyticsEvents,
    knownFacts: knownFactsList(profile),
    suggestSupportChips,
    ...persisted,
  };
}
