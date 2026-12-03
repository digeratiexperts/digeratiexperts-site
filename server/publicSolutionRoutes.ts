import { randomUUID } from "crypto";
import type { Express, Request, Response } from "express";
import rateLimit from "express-rate-limit";
import {
  getFamilyById,
  publicSolutionFamilies,
  slugToFamilyId,
  toPublicFamily,
} from "../client/src/lib/businessNeeds";
import { eventBus, EventTypes } from "./eventBus";
import { apiGeneralRateLimiter } from "./middleware/rateLimiter";
import { verifyTurnstile } from "./middleware/security";
import { syncPublicSolutionRequestToCrm } from "./publicSolutionRequestCrm";
import { durablePersistenceAvailable } from "./publicSolutionRequestPersistence";
import { saveOutsideDatabase, solutionLeadEvent } from "./publicSolutionFallback";
import { queuePublicSolutionSalesHandoff } from "./publicSolutionSalesHandoff";
import { notificationService } from "./services/notificationService";
import {
  createPublicSolutionRequest,
  findPublicSolutionRequestDurable,
  getPublicSolutionRequestByReferenceDurable,
  getPublicSolutionRequestDurable,
  markPublicSolutionRequestDurabilityDurable,
  nextStepFor,
  normalizeSolutionReference,
  publicSolutionStatusView,
  submissionProblem,
  markPublicSolutionRequestCrm,
  markPublicSolutionRequestCrmDurable,
  publicFamilyExists,
  publicSolutionDraftView,
  publicSolutionRequestView,
  submitPublicSolutionRequestDurable,
  unsubmitPublicSolutionRequest,
  upsertPublicSolutionRequestDurable,
  type PublicSolutionRequest,
  type SolutionDurability,
} from "./publicSolutionRequestStore";

const SESSION_COOKIE = "de_solution_request";
import { EMAIL_RE, isValidName } from "../shared/publicContact";

const SESSION_COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: 1000 * 60 * 60 * 24 * 30,
};

/**
 * Every accepted submission creates a lead, an admin email and an outbox row,
 * so the public POST gets its own ceiling. Twenty an hour per address is far
 * above any real buyer and far below a script. Tests run many submits from one
 * address inside a minute and are exempt.
 */
const submitRateLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => process.env.VITEST === "true",
  message: { error: "Too many submissions from this connection. Please try again later." },
});

/** Reference lookups are cheap and reveal no contact data, but a scan of the 32^6 space is still not welcome. */
export const referenceLookupRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => process.env.VITEST === "true",
  message: { error: "Too many lookups from this connection. Please try again later." },
});

/**
 * Memory-only acceptance is a development and smoke-test convenience, never a
 * production behaviour: the same pass the health probe honours.
 */
function memoryOnlySubmissionAllowed(): boolean {
  return process.env.NODE_ENV !== "production" || process.env.DE_SMOKE_ALLOW_MEMORY_ONLY === "1";
}

/** The session is the httpOnly cookie and nothing else: a body or query value would let anyone name a session. */
function readSessionId(req: Request): string {
  const fromCookie = typeof req.cookies?.[SESSION_COOKIE] === "string" ? req.cookies[SESSION_COOKIE] : "";
  return fromCookie.trim().slice(0, 80);
}

/**
 * A hidden field no person fills in. A value there is a bot, and a bot gets a quiet 400 and no record.
 * Any filled value counts, not only strings: a JSON number, boolean or array is just as much a bot,
 * and a string-only check let `{"website": 1}` through.
 */
export function honeypotTripped(body: unknown): boolean {
  if (!body || typeof body !== "object") return false;
  const input = body as Record<string, unknown>;
  return [input.company_website, input.website, input.fax].some(
    (value) => value !== undefined && value !== null && String(value).trim() !== "",
  );
}

function ensureSession(req: Request, res: Response): string {
  // Drafts and submissions carry contact details; nothing here is cacheable.
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Vary", "Cookie");
  const existing = readSessionId(req);
  if (existing) {
    res.cookie(SESSION_COOKIE, existing, SESSION_COOKIE_OPTIONS);
    return existing;
  }
  const sessionId = randomUUID();
  res.cookie(SESSION_COOKIE, sessionId, SESSION_COOKIE_OPTIONS);
  return sessionId;
}

function genericNotFound(res: Response) {
  return res.status(404).json({ error: "Not found" });
}

/** The draft fields. Contact details and notes are not part of a draft (the documented PUT contract). */
function draftInput(req: Request, sessionId: string) {
  return {
    sessionId,
    id: typeof req.body?.id === "string" ? req.body.id : undefined,
    familyId: req.body?.familyId,
    offerId: req.body?.offerId,
    deliveryModel: req.body?.deliveryModel,
    deliveryPreference: req.body?.deliveryPreference,
    selectedNeeds: req.body?.selectedNeeds,
    environment: req.body?.environment,
    fulfillment: req.body?.fulfillment,
    suggestion: req.body?.suggestion,
  };
}

export function registerPublicSolutionRoutes(app: Express): void {
  app.get("/api/public/solutions/families", (_req, res) => {
    res.json({ families: publicSolutionFamilies() });
  });

  app.get("/api/public/solutions/families/:id", (req, res) => {
    const raw = String(req.params.id || "");
    const familyId = slugToFamilyId(raw) || (publicFamilyExists(raw) ? raw : null);
    const family = familyId ? getFamilyById(familyId) : null;
    if (!family) return genericNotFound(res);
    return res.json({ family: toPublicFamily(family) });
  });

  app.get("/api/public/solutions/request", apiGeneralRateLimiter, async (req, res) => {
    const sessionId = ensureSession(req, res);
    // A "resume" link (?draftId=) lets a visitor continue a saved draft from
    // a different browser/device. The id is an unguessable random UUID, so
    // possession of it is the trust boundary — same model as a Stripe
    // Checkout or Calendly reschedule link. On a hit, this device's session
    // cookie is re-pointed at that draft's own session so subsequent saves
    // update the same row instead of forking a new draft.
    const draftId = typeof req.query.draftId === "string" ? req.query.draftId.trim().slice(0, 80) : "";
    let record: PublicSolutionRequest | undefined;
    let resolvedSessionId = sessionId;
    if (draftId) {
      record = await getPublicSolutionRequestDurable(draftId);
      if (record) resolvedSessionId = record.sessionId;
    }
    if (!record) {
      record = await findPublicSolutionRequestDurable(sessionId);
    }
    // A submitted solution is a record DE holds, not something to keep editing:
    // the visitor gets a fresh draft and the reference of what was sent.
    let previousReference: string | null = null;
    if (record?.status === "submitted") {
      previousReference = record.reference;
      resolvedSessionId = sessionId;
      record = undefined;
    }
    if (!record) {
      record = createPublicSolutionRequest(sessionId);
    }
    if (resolvedSessionId !== sessionId) {
      res.cookie(SESSION_COOKIE, resolvedSessionId, SESSION_COOKIE_OPTIONS);
    }
    return res.json({
      request: publicSolutionDraftView(record),
      durable: await durablePersistenceAvailable(),
      previousReference,
    });
  });

  // The confirmation page's source after a refresh, a restart or on another
  // device: the state and shape of a submitted solution by its short reference.
  // Never the contact details — those render from the submitter's own device.
  app.get("/api/public/solutions/request/status/:reference", referenceLookupRateLimiter, async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    const reference = normalizeSolutionReference(req.params.reference);
    if (!reference) return genericNotFound(res);
    const record = await getPublicSolutionRequestByReferenceDurable(reference);
    if (!record || record.status !== "submitted") return genericNotFound(res);
    return res.json({ solution: publicSolutionStatusView(record) });
  });

  // Save progress without collecting contact information. This does not create a lead.
  app.put("/api/public/solutions/request", apiGeneralRateLimiter, async (req, res) => {
    const sessionId = ensureSession(req, res);
    const saved = await upsertPublicSolutionRequestDurable(draftInput(req, sessionId), { forkSubmitted: true });
    return res.json({
      request: publicSolutionDraftView(saved.record),
      durable: saved.persisted,
      forked: saved.forked,
      previousReference: saved.previousReference,
    });
  });

  // The Store's contact step carries a Cloudflare Turnstile token (Joe, 2026-10-14).
  // Same middleware, and so the same policy, as portal sign-in and sign-up: once
  // TURNSTILE_SECRET_KEY is set a missing or failed token is refused with a 400
  // before anything is stored; without the secret it lets the submit through
  // (TURNSTILE_ENFORCE=1 refuses instead), so local dev and tests still work.
  app.post("/api/public/solutions/request", submitRateLimiter, verifyTurnstile, async (req, res) => {
    const sessionId = ensureSession(req, res);
    if (honeypotTripped(req.body)) {
      return res.status(400).json({ code: "CONTACT_REQUIRED", error: "Company, name, email, and phone are required." });
    }
    const organizationName = typeof req.body?.organizationName === "string" ? req.body.organizationName.trim() : "";
    const contactName = typeof req.body?.contactName === "string" ? req.body.contactName.trim() : "";
    const contactEmail = typeof req.body?.contactEmail === "string" ? req.body.contactEmail.trim() : "";
    const contactPhone = typeof req.body?.contactPhone === "string" ? req.body.contactPhone.trim() : "";
    if (
      organizationName.length < 2 ||
      !isValidName(contactName) ||
      !EMAIL_RE.test(contactEmail) ||
      contactPhone.replace(/\D/g, "").length < 7
    ) {
      return res.status(400).json({ code: "CONTACT_REQUIRED", error: "Company, name, email, and phone are required." });
    }

    // Needs, profile and relationship are checked before any contact detail is persisted.
    const problem = submissionProblem({
      selectedNeeds: req.body?.selectedNeeds,
      familyId: req.body?.familyId,
      environment: req.body?.environment,
      deliveryPreference: req.body?.deliveryPreference ?? req.body?.deliveryModel,
    });
    if (problem) return res.status(400).json(problem);

    const saved = await upsertPublicSolutionRequestDurable({
      ...draftInput(req, sessionId),
      organizationName,
      contactName,
      contactEmail,
      contactPhone,
      notes: req.body?.notes,
    });
    const draft = saved.record;

    let submitted;
    try {
      submitted = await submitPublicSolutionRequestDurable(
        draft,
        { name: contactName, email: contactEmail, phone: contactPhone, organizationName },
        typeof req.body?.idempotencyKey === "string" ? req.body.idempotencyKey : undefined,
      );
    } catch (error: any) {
      console.error("[solution-request] persist failed", error);
      return res.status(500).json({ error: "We could not save your solution request. Please try again." });
    }

    // A submitted solution is a lead, not disposable UI state, and it is never
    // lost (#243). In production a submit the database refused is saved three
    // other ways (disk spool, CRM, email to the lead address and sales) and is
    // accepted when any of them held. Only when all three fail is the visitor
    // asked to retry; the memory record is rolled back so the retry is a real
    // submit, not a "replay", and the browser still holds the draft.
    let durable: SolutionDurability = submitted.persisted ? "database" : "memory";
    let crmSyncedInline = false;
    let savedOutsideDatabase = false;
    if (!submitted.persisted && !submitted.replayed && !memoryOnlySubmissionAllowed()) {
      const outcome = await saveOutsideDatabase(submitted.record);
      if (!outcome.durable) {
        unsubmitPublicSolutionRequest(submitted.record.id);
        console.error("[solution-request] DURABLE_STORAGE_REQUIRED: spool, CRM and email all failed", { id: submitted.record.id });
        return res.status(503).json({
          code: "DURABLE_STORAGE_REQUIRED",
          error:
            "We could not save your solution just now. Nothing you entered was lost on this device; please try again in a moment.",
        });
      }
      durable = outcome.durable;
      savedOutsideDatabase = true;
      crmSyncedInline = outcome.crmRecorded;
      if (outcome.crmRecorded) markPublicSolutionRequestCrm(submitted.record.id, "recorded");
      console.warn("[solution-request] saved outside the database", {
        id: submitted.record.id,
        spooled: outcome.spooled,
        crm: outcome.crmRecorded,
        emailed: outcome.salesEmailed,
      });
    }

    let salesHandoffStatus: "not_required" | "pending" | "already_queued" | "queued" =
      submitted.record.salesHandoffRequiredAt
        ? submitted.record.salesHandoffQueuedAt
          ? "already_queued"
          : "pending"
        : "not_required";
    if (!savedOutsideDatabase && submitted.record.salesHandoffRequiredAt && !submitted.record.salesHandoffQueuedAt) {
      try {
        salesHandoffStatus = await queuePublicSolutionSalesHandoff(submitted.record);
      } catch (error: any) {
        console.warn("[solution-handoff] immediate queue failed; recovery remains pending:", error?.message || error);
      }
    }

    // Saved outside the database: the fallback email already told sales and the
    // Hub outbox needs the database, so the lead event waits for recovery
    // (publicSolutionReplayWorker) instead of notifying twice now.
    if (!submitted.replayed && !savedOutsideDatabase) {
      const record = submitted.record;
      // The listener sends the admin email and writes the Hub outbox from
      // these fields; without them the notification read "New Lead: undefined".
      void eventBus.emit(EventTypes.LEAD_CREATED, solutionLeadEvent(record));
      if (!crmSyncedInline) {
        void syncPublicSolutionRequestToCrm(record)
          .then((crmStatus) => markPublicSolutionRequestCrmDurable(record.id, crmStatus))
          .catch((error: any) => console.warn("[solution-request] CRM follow-up pending:", error?.message || error));
      }
    }

    if (!submitted.replayed) {
      await markPublicSolutionRequestDurabilityDurable(submitted.record.id, durable);
      // The visitor's own confirmation with their reference (#243: always).
      // Never blocks or fails the submit.
      const { reference, contactName, contactEmail } = submitted.record;
      if (reference) {
        void notificationService
          .sendSolutionRequestAcknowledgement({ reference, contactName, contactEmail })
          .catch((error: any) => console.warn("[solution-request] acknowledgement email failed:", error?.message || error));
      }
    }

    // A replay must not downgrade a CRM status the first submission already earned.
    const latest = submitted.replayed || crmSyncedInline
      ? await getPublicSolutionRequestDurable(submitted.record.id)
      : await markPublicSolutionRequestCrmDurable(submitted.record.id, "pending");
    const final = latest ?? submitted.record;
    const view = publicSolutionRequestView(final);
    return res.json({
      request: view,
      correlationId: view.correlationId,
      reference: view.reference,
      crm: view.crmStatus,
      replayed: submitted.replayed,
      durable: submitted.replayed ? (final.durable ?? durable) : durable,
      intent: view.intent,
      nextStep: nextStepFor(final),
      // An acknowledgement email with the reference is sent on every first
      // submit (#243). True means it was sent off, not that it was delivered.
      acknowledged: !submitted.replayed,
      salesHandoff: salesHandoffStatus === "already_queued" ? "queued" : salesHandoffStatus,
      message:
        (submitted.replayed ? (final.durable ?? durable) : durable) === "memory"
          ? "Your solution is recorded. DE will confirm package fit, scope, fulfillment, and pricing before you commit."
          : "Recorded with DE. DE will confirm package fit, scope, fulfillment, and pricing before you commit.",
    });
  });

  /**
   * Branded "Your Solution" PDF. Client sends a fully-resolved presentation
   * payload (labels only — no prices). Rate-limited like other public writes.
   */
  app.post("/api/public/solutions/packet-pdf", apiGeneralRateLimiter, async (req, res) => {
    try {
      const { parseSolutionPacketBody, renderSolutionPacketPdf } = await import("./pdf/solutionPacketPdf");
      const parsed = parseSolutionPacketBody(req.body);
      if ("error" in parsed) {
        return res.status(400).json({ error: parsed.error });
      }
      const pdf = await renderSolutionPacketPdf(parsed);
      const safeRef = (parsed.reference || "draft").replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 24) || "draft";
      res.setHeader("Content-Type", "application/pdf");
      res.setHeader("Content-Disposition", `attachment; filename="DE-Your-Solution-${safeRef}.pdf"`);
      res.setHeader("Cache-Control", "no-store");
      return res.send(pdf);
    } catch (error: unknown) {
      console.error("[solution-packet-pdf]", error instanceof Error ? error.message : error);
      const { PdfRendererUnavailableError } = await import("./pdf/renderHtmlToPdf");
      if (error instanceof PdfRendererUnavailableError) {
        return res.status(503).json({
          error: "PDF renderer is not available on this server yet. Print remains available.",
        });
      }
      return res.status(500).json({ error: "Failed to generate solution PDF" });
    }
  });
}
