/**
 * Send transactional (and newsletter) mail through the Hub
 * (de.site.transactional-mail/v1). Off unless SITE_TRANSACTIONAL_MAIL_ENABLED=1.
 * When the flag is on, a matching template never goes through another sender:
 * a 503, 403 or a missing secret is a failed send, not a fallback.
 *
 * 503 covers a missing Hub flag or secret, a placeholder phone or postal
 * address still in the Hub copy, and a newsletter whose compliance header
 * is not configured. Those are logged as unavailable (template, messageId
 * and HTTP status only). Never log an address, URL or unsubscribe token.
 */
import { randomBytes } from "node:crypto";
import { z } from "zod";
import { logger } from "../logger";
import { shouldBlockMutation } from "../stagingReviewGuard";
import { outboundSecret } from "./deSyncAuth";
import { flagEnabled, retryAfterMs, siteRequestHeaders } from "./siteSignedRequest";
import { hubOrigin } from "./techSalesClient";

export const SITE_TRANSACTIONAL_MAIL_CONTRACT = "de.site.transactional-mail/v1";
export const SITE_TRANSACTIONAL_MAIL_PATH = "/api/integrations/site/mail/transactional";
export const SITE_TRANSACTIONAL_MAIL_FLAG = "SITE_TRANSACTIONAL_MAIL_ENABLED";
export const SITE_TRANSACTIONAL_MAIL_TEMPLATES = [
  "sign-in-code",
  "password-reset",
  "email-verification",
  "welcome",
  "portal-invite",
  "ticket-update",
  "lead-acknowledgement",
  "newsletter",
] as const;
export type TransactionalMailTemplate = (typeof SITE_TRANSACTIONAL_MAIL_TEMPLATES)[number];

export const TICKET_UPDATE_STATUSES = ["opened", "in_progress", "waiting_on_you", "resolved", "closed"] as const;
export type TicketUpdateStatus = (typeof TICKET_UPDATE_STATUSES)[number];

export const LEAD_ACK_TOPICS = ["assessment", "consultation", "quote", "general"] as const;
export type LeadAckTopic = (typeof LEAD_ACK_TOPICS)[number];

/** Matches PORTAL_INVITE_TTL_MS (7 days). Kept here to avoid a circular import. */
export const PORTAL_INVITE_EXPIRES_IN_MINUTES = 10_080;

const messageIdSchema = z.string().regex(/^[A-Za-z0-9_-]{8,64}$/);
const emailSchema = z.string().trim().min(3).max(254).email();
const plain = (max: number) =>
  z
    .string()
    .trim()
    .min(1)
    .max(max)
    .regex(/^[^<>\u0000-\u001f\u007f]+$/);

const httpsUrl = z.string().max(2048).superRefine((value, ctx) => {
  try {
    const parsed = new URL(value);
    if (parsed.protocol !== "https:" || parsed.username || parsed.password) {
      ctx.addIssue({ code: "custom", message: "https url required" });
    }
  } catch {
    ctx.addIssue({ code: "custom", message: "https url required" });
  }
});

const signInDataSchema = z.strictObject({
  code: z.string().regex(/^\d{6,8}$/),
  expiresInMinutes: z.number().int().min(1).max(60),
});
const passwordResetDataSchema = z.strictObject({
  resetUrl: httpsUrl,
  expiresInMinutes: z.number().int().min(1).max(1440),
});
const emailVerificationDataSchema = z.strictObject({
  verifyUrl: httpsUrl,
  expiresInMinutes: z.number().int().min(1).max(10_080),
});
const welcomeDataSchema = z.strictObject({
  firstName: plain(60).optional(),
  portalUrl: httpsUrl.optional(),
});
const portalInviteDataSchema = z.strictObject({
  firstName: plain(60).optional(),
  inviteUrl: httpsUrl,
  expiresInMinutes: z.number().int().min(1).max(43_200),
});
const ticketUpdateDataSchema = z.strictObject({
  // Left out for now, until the Hub has a ticket number to show.
  ticketNumber: z.string().regex(/^[A-Za-z0-9-]{1,24}$/).optional(),
  subject: plain(120),
  status: z.enum(TICKET_UPDATE_STATUSES),
  ticketUrl: httpsUrl.optional(),
});
const leadAckDataSchema = z.strictObject({
  firstName: plain(60).optional(),
  topic: z.enum(LEAD_ACK_TOPICS),
  reference: z.string().regex(/^[A-Za-z0-9-]{1,40}$/).optional(),
});
const newsletterDataSchema = z.strictObject({
  subject: plain(120),
  headline: plain(160),
  paragraphs: z.array(plain(2000)).min(1).max(8),
  cta: z.strictObject({ label: plain(80), url: httpsUrl }).optional(),
});

export const transactionalMailDataSchemas = {
  "sign-in-code": signInDataSchema,
  "password-reset": passwordResetDataSchema,
  "email-verification": emailVerificationDataSchema,
  welcome: welcomeDataSchema,
  "portal-invite": portalInviteDataSchema,
  "ticket-update": ticketUpdateDataSchema,
  "lead-acknowledgement": leadAckDataSchema,
  newsletter: newsletterDataSchema,
} as const;

export const transactionalMailRequestSchema = z.strictObject({
  contract: z.literal(SITE_TRANSACTIONAL_MAIL_CONTRACT),
  messageId: messageIdSchema,
  to: emailSchema,
  template: z.enum(SITE_TRANSACTIONAL_MAIL_TEMPLATES),
  data: z.record(z.string(), z.unknown()),
});

export function siteTransactionalMailEnabled(
  env: NodeJS.ProcessEnv | Record<string, string | undefined> = process.env,
): boolean {
  return flagEnabled(SITE_TRANSACTIONAL_MAIL_FLAG, env);
}

export function newMailMessageId(): string {
  return randomBytes(18).toString("base64url");
}

export function firstNameFromFullName(name: string | null | undefined): string | undefined {
  if (!name) return undefined;
  const first = name.trim().split(/\s+/)[0] ?? "";
  const parsed = plain(60).safeParse(first);
  return parsed.success ? parsed.data : undefined;
}

export function mapTicketStatusForHub(status: string): TicketUpdateStatus | null {
  const key = status.trim().toLowerCase().replace(/[\s-]+/g, "_");
  const aliases: Record<string, TicketUpdateStatus> = {
    opened: "opened",
    open: "opened",
    in_progress: "in_progress",
    inprogress: "in_progress",
    waiting_on_you: "waiting_on_you",
    waitingonyou: "waiting_on_you",
    waiting_on_customer: "waiting_on_you",
    pending_client: "waiting_on_you",
    resolved: "resolved",
    closed: "closed",
  };
  return aliases[key] ?? null;
}

export function buildTransactionalMailBody(input: {
  messageId: string;
  to: string;
  template: TransactionalMailTemplate;
  data: Record<string, unknown>;
}): string {
  const payload = {
    contract: SITE_TRANSACTIONAL_MAIL_CONTRACT,
    messageId: input.messageId,
    to: input.to,
    template: input.template,
    data: input.data,
  };
  const parsed = transactionalMailRequestSchema.safeParse(payload);
  if (!parsed.success) {
    throw new Error("invalid transactional mail request");
  }
  const dataParsed = transactionalMailDataSchemas[input.template].safeParse(input.data);
  if (!dataParsed.success) {
    throw new Error("invalid transactional mail data");
  }
  return JSON.stringify({
    contract: SITE_TRANSACTIONAL_MAIL_CONTRACT,
    messageId: parsed.data.messageId,
    to: parsed.data.to,
    template: parsed.data.template,
    data: dataParsed.data,
  });
}

export type TransactionalMailSuccess = {
  ok: true;
  status: "accepted";
  messageId: string;
  httpStatus: number;
};

export type TransactionalMailFailure = {
  ok: false;
  kind:
    | "disabled"
    | "not_configured"
    | "blocked"
    | "invalid"
    | "suppressed"
    | "conflict"
    | "in_progress"
    | "rate_limited"
    | "unavailable"
    | "unauthorized"
    | "network";
  status?: string;
  messageId?: string;
  httpStatus?: number | null;
  retryAfterMs?: number | null;
  error?: string;
  /** Request-level reason from the Hub, e.g. route_disabled on a 503. */
  code?: string;
};

export type TransactionalMailResult = TransactionalMailSuccess | TransactionalMailFailure;

/** Log a failed Hub send without an address, URL or token. */
export function logTransactionalMailFailure(
  result: TransactionalMailFailure,
  template: TransactionalMailTemplate,
): void {
  if (result.kind === "disabled") return;
  logger.warn("Hub transactional mail was not sent", {
    template,
    kind: result.kind,
    httpStatus: result.httpStatus ?? null,
    messageId: result.messageId ?? null,
    code: result.code ?? null,
  });
}

export interface TransactionalMailDeps {
  fetchImpl?: typeof fetch;
  resolveOrigin?: () => string | null;
  resolveSecret?: () => string;
  now?: () => Date;
  timeoutMs?: number;
  env?: NodeJS.ProcessEnv | Record<string, string | undefined>;
}

const RETRYABLE_STATUS = new Set(["unavailable", "in_progress", "rate_limited"]);
/*
 * A 503 whose body is { ok: false, code } comes from the route itself: the
 * Hub flag is off (route_disabled) or the integration secret is not set.
 * Retrying the same message straight away will not change that.
 */
const CONFIG_REFUSAL_CODES = new Set(["route_disabled", "not_configured", "integration_not_configured"]);
function isConfigRefusal(result: TransactionalMailResult): boolean {
  return !result.ok && result.httpStatus === 503 && typeof result.code === "string" && CONFIG_REFUSAL_CODES.has(result.code);
}

const INLINE_RETRY_CAP_MS = 3_000;
const INLINE_RETRIES = 2;

function kindFromHttp(httpStatus: number, status: string | undefined): TransactionalMailFailure["kind"] {
  if (status === "invalid") return "invalid";
  if (status === "suppressed") return "suppressed";
  if (status === "conflict") return "conflict";
  if (status === "in_progress") return "in_progress";
  if (status === "rate_limited") return "rate_limited";
  if (status === "unavailable") return "unavailable";
  if (httpStatus === 401) return "unauthorized";
  if (httpStatus === 400) return "invalid";
  if (httpStatus === 403) return "suppressed";
  if (httpStatus === 409) return "conflict";
  if (httpStatus === 429) return "rate_limited";
  if (httpStatus === 503) return "unavailable";
  return "unavailable";
}

async function sleep(ms: number): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, ms));
}

export async function sendTransactionalMail(
  input: {
    to: string;
    template: TransactionalMailTemplate;
    data: Record<string, unknown>;
    messageId?: string;
  },
  deps: TransactionalMailDeps = {},
): Promise<TransactionalMailResult> {
  const env = deps.env ?? process.env;
  if (!siteTransactionalMailEnabled(env)) return { ok: false, kind: "disabled" };
  if (shouldBlockMutation(`Hub transactional mail: ${input.template}`)) {
    const failure: TransactionalMailFailure = { ok: false, kind: "blocked" };
    logTransactionalMailFailure(failure, input.template);
    return failure;
  }

  const origin = (deps.resolveOrigin ?? hubOrigin)();
  const secret = (deps.resolveSecret ?? (() => outboundSecret("website_to_hub", SITE_TRANSACTIONAL_MAIL_PATH)))();
  if (!origin || !secret) {
    const failure: TransactionalMailFailure = { ok: false, kind: "not_configured", error: "Hub transactional mail is not configured" };
    logTransactionalMailFailure(failure, input.template);
    return failure;
  }

  const messageId = input.messageId ?? newMailMessageId();
  let body: string;
  try {
    body = buildTransactionalMailBody({
      messageId,
      to: input.to,
      template: input.template,
      data: input.data,
    });
  } catch (error) {
    const failure: TransactionalMailFailure = {
      ok: false,
      kind: "invalid",
      messageId,
      error: error instanceof Error ? error.message : String(error),
    };
    logTransactionalMailFailure(failure, input.template);
    return failure;
  }

  let last: TransactionalMailResult = { ok: false, kind: "network", messageId };
  for (let attempt = 0; attempt <= INLINE_RETRIES; attempt += 1) {
    last = await deliverOnce({ origin, secret, body, messageId, deps });
    if (last.ok) return last;
    if (!RETRYABLE_STATUS.has(last.kind) || isConfigRefusal(last) || attempt === INLINE_RETRIES) {
      logTransactionalMailFailure(last, input.template);
      return last;
    }
    const wait = Math.min(last.retryAfterMs ?? 250, INLINE_RETRY_CAP_MS);
    await sleep(wait);
  }
  logTransactionalMailFailure(last, input.template);
  return last;
}

async function deliverOnce(input: {
  origin: string;
  secret: string;
  body: string;
  messageId: string;
  deps: TransactionalMailDeps;
}): Promise<TransactionalMailResult> {
  const headers = siteRequestHeaders({
    secret: input.secret,
    rawBody: input.body,
    now: input.deps.now?.(),
  });
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), input.deps.timeoutMs ?? 15_000);
  try {
    const response = await (input.deps.fetchImpl ?? fetch)(`${input.origin}${SITE_TRANSACTIONAL_MAIL_PATH}`, {
      method: "POST",
      headers,
      body: input.body,
      signal: controller.signal,
    });
    const raw = await response.text().catch(() => "");
    let parsed: { status?: unknown; messageId?: unknown; ok?: unknown; code?: unknown; error?: unknown } = {};
    try {
      parsed = raw ? (JSON.parse(raw) as typeof parsed) : {};
    } catch {
      parsed = {};
    }
    const status = typeof parsed.status === "string" ? parsed.status : undefined;
    const messageId = typeof parsed.messageId === "string" ? parsed.messageId : input.messageId;
    if (response.status === 202 && status === "accepted") {
      return { ok: true, status: "accepted", messageId, httpStatus: 202 };
    }
    return {
      ok: false,
      kind: kindFromHttp(response.status, status),
      status,
      messageId,
      httpStatus: response.status,
      retryAfterMs: retryAfterMs(response.headers?.get?.("retry-after")),
      error: typeof parsed.code === "string" ? parsed.code : typeof parsed.error === "string" ? parsed.error : undefined,
      ...(typeof parsed.code === "string" ? { code: parsed.code } : {}),
    };
  } catch {
    return { ok: false, kind: "network", messageId: input.messageId, httpStatus: null };
  } finally {
    clearTimeout(timer);
  }
}

export function sendSignInCodeMail(
  input: { to: string; code: string; expiresInMinutes: number; messageId?: string },
  deps?: TransactionalMailDeps,
): Promise<TransactionalMailResult> {
  return sendTransactionalMail(
    {
      to: input.to,
      template: "sign-in-code",
      data: { code: input.code, expiresInMinutes: input.expiresInMinutes },
      messageId: input.messageId,
    },
    deps,
  );
}

export function sendPasswordResetMail(
  input: { to: string; resetUrl: string; expiresInMinutes: number; messageId?: string },
  deps?: TransactionalMailDeps,
): Promise<TransactionalMailResult> {
  return sendTransactionalMail(
    {
      to: input.to,
      template: "password-reset",
      data: { resetUrl: input.resetUrl, expiresInMinutes: input.expiresInMinutes },
      messageId: input.messageId,
    },
    deps,
  );
}

export function sendEmailVerificationMail(
  input: { to: string; verifyUrl: string; expiresInMinutes: number; messageId?: string },
  deps?: TransactionalMailDeps,
): Promise<TransactionalMailResult> {
  return sendTransactionalMail(
    {
      to: input.to,
      template: "email-verification",
      data: { verifyUrl: input.verifyUrl, expiresInMinutes: input.expiresInMinutes },
      messageId: input.messageId,
    },
    deps,
  );
}

export function sendWelcomeMail(
  input: { to: string; firstName?: string; portalUrl?: string; messageId?: string },
  deps?: TransactionalMailDeps,
): Promise<TransactionalMailResult> {
  return sendTransactionalMail(
    {
      to: input.to,
      template: "welcome",
      data: {
        ...(input.firstName ? { firstName: input.firstName } : {}),
        ...(input.portalUrl ? { portalUrl: input.portalUrl } : {}),
      },
      messageId: input.messageId,
    },
    deps,
  );
}

export function sendPortalInviteMail(
  input: { to: string; firstName?: string; inviteUrl: string; expiresInMinutes?: number; messageId?: string },
  deps?: TransactionalMailDeps,
): Promise<TransactionalMailResult> {
  return sendTransactionalMail(
    {
      to: input.to,
      template: "portal-invite",
      data: {
        ...(input.firstName ? { firstName: input.firstName } : {}),
        inviteUrl: input.inviteUrl,
        expiresInMinutes: input.expiresInMinutes ?? PORTAL_INVITE_EXPIRES_IN_MINUTES,
      },
      messageId: input.messageId,
    },
    deps,
  );
}

export function sendTicketUpdateMail(
  input: {
    to: string;
    ticketNumber?: string;
    subject: string;
    status: TicketUpdateStatus;
    ticketUrl?: string;
    messageId?: string;
  },
  deps?: TransactionalMailDeps,
): Promise<TransactionalMailResult> {
  return sendTransactionalMail(
    {
      to: input.to,
      template: "ticket-update",
      data: {
        ...(input.ticketNumber ? { ticketNumber: input.ticketNumber } : {}),
        subject: input.subject,
        status: input.status,
        ...(input.ticketUrl ? { ticketUrl: input.ticketUrl } : {}),
      },
      messageId: input.messageId,
    },
    deps,
  );
}

export function sendLeadAcknowledgementMail(
  input: { to: string; firstName?: string; topic: LeadAckTopic; reference?: string; messageId?: string },
  deps?: TransactionalMailDeps,
): Promise<TransactionalMailResult> {
  return sendTransactionalMail(
    {
      to: input.to,
      template: "lead-acknowledgement",
      data: {
        ...(input.firstName ? { firstName: input.firstName } : {}),
        topic: input.topic,
        ...(input.reference ? { reference: input.reference } : {}),
      },
      messageId: input.messageId,
    },
    deps,
  );
}

export function sendNewsletterMail(
  input: {
    to: string;
    subject: string;
    headline: string;
    paragraphs: string[];
    cta?: { label: string; url: string };
    messageId?: string;
  },
  deps?: TransactionalMailDeps,
): Promise<TransactionalMailResult> {
  return sendTransactionalMail(
    {
      to: input.to,
      template: "newsletter",
      data: {
        subject: input.subject,
        headline: input.headline,
        paragraphs: input.paragraphs,
        ...(input.cta ? { cta: input.cta } : {}),
      },
      messageId: input.messageId,
    },
    deps,
  );
}
