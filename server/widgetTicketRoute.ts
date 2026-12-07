import { DeadlineError, withDeadline } from "./deadline";
import type { Express, NextFunction, Request, RequestHandler, Response } from "express";
import rateLimit from "express-rate-limit";
import { logSecurityEvent } from "./middleware/security";
import { getUser as portalAuthGetUser } from "./portalAuthStore";
import { storage } from "./storage";
import { splitVisitorName, zohoClient, zohoDeskService } from "./zoho";
import { isZohoOAuthError } from "./zoho/zohoOAuthErrors";
import { isZohoAuthUnavailableError, type ZohoConnectionState } from "./zoho/oauth";
import { PRIMARY_PHONE, reachUsPhrase } from "@shared/companyContact";
import { deskTicketSchema } from "@shared/deskTicket";
import { sendCardDataRejected } from "./pciGuard";
import { fallbackTicket, saveTicketOutsideDesk, type DeskFallbackOutcome, type FallbackTicket } from "./deskTicketFallback";
import { getClient as portalAuthGetClient } from "./portalAuthStore";
import { createHubTicketClient, type HubTicketClient } from "./integrations/hubTicketClient";
import { resolveJwtSecret } from "./config/authSecrets";
import { issueWidgetSecureFieldToken, registerWidgetSecureFieldRoute } from "./portalSecureFields";
import { hubPriorityFromPortal } from "./integrations/hubTicketsContract";
import {
  hubAssignedTo,
  hubFailureFields,
  hubIdempotencyKey,
  recordTicketReconciliation,
  ticketsSource,
  type ReconciliationDeps,
  type TicketsSource,
} from "./ticketsSource";

const PUBLIC_CALL_PHRASE = !PRIMARY_PHONE.display.startsWith("[")
  ? `call ${PRIMARY_PHONE.display}`
  : "contact us";


/**
 * The public DE Desk "Get Support" ticket, and a status probe for the desk it
 * writes to. Zoho Desk is the system of record; the portal row is a secondary
 * mirror and never decides the outcome the visitor sees.
 *
 * Lifted out of routes.ts so the failure paths can be exercised over real HTTP
 * with the Desk mocked. Until then the only test on this path covered
 * splitVisitorName, and every Desk failure — an expired refresh token, a
 * missing scope, a rejected payload — was flattened into one generic 502 with
 * the cause visible only in the production log.
 *
 * Since 2026-10-07 (desk-ticket-failover) a Desk failure no longer reaches the
 * visitor: the ticket goes to server/deskTicketFallback.ts (disk spool, an
 * email into the Desk inbox, an acknowledgement with a reference) and the
 * visitor sees it received. Only when every fallback layer fails do they get
 * the retry message, with their draft kept.
 */

export const WIDGET_TICKET_PATH = "/api/portal/zoho/ticket";
export const DESK_STATUS_PATH = "/api/zoho/desk/status";

// The number comes from the canonical contact module: shared/publicPhone.test.ts
// fails the build if it is spelled out anywhere else.
export const DESK_UNAVAILABLE_MESSAGE =
  `Our support desk is temporarily unavailable. Your message is still here — please try again in a few minutes, or ${reachUsPhrase()}.`;
export const TICKET_REJECTED_MESSAGE = "We couldn't open the ticket right now. Please try again.";

export type DeskFailureKind = "unavailable" | "rejected";

export interface DeskFailure {
  kind: DeskFailureKind;
  /** HTTP status Zoho answered with, when it answered at all. */
  status?: number;
  /** Zoho's own errorCode, e.g. INVALID_OAUTH. Never a token. */
  errorCode?: string;
  message: string;
  authFailure: boolean;
}

/**
 * The four-state health for a Desk failure (docs/ZOHO-OAUTH-INVENTORY.md).
 * Only a refused credential or scope is needs_reconnect; throttling, 5xx and
 * network failures are degraded (issue #418).
 */
export function deskFailureState(failure: DeskFailure): Exclude<ZohoConnectionState, "connected" | "unknown" | "not_configured"> {
  return failure.authFailure ? "needs_reconnect" : "degraded";
}

const AUTH_ERROR_CODES = new Set([
  "INVALID_OAUTH",
  "INVALID_TOKEN",
  "UNAUTHORIZED",
  "OAUTH_SCOPE_MISMATCH",
  "INVALID_OAUTHSCOPE",
]);

/**
 * Sort a Desk failure into the two things a visitor needs to know apart:
 * "the desk cannot be reached right now" (our side: credentials, scope,
 * connectivity — retrying later may work, and someone at DE needs to look) vs
 * "the desk refused this ticket" (their input, or a Zoho-side validation).
 *
 * Reads only the shape of the error. Nothing here touches a token.
 */
export function classifyDeskFailure(error: unknown): DeskFailure {
  // The token manager is throttled or Zoho is unreachable: the credential is fine.
  if (isZohoAuthUnavailableError(error)) {
    return { kind: "unavailable", authFailure: false, message: "Zoho Desk is temporarily unavailable" };
  }
  if (isZohoOAuthError(error) && error.product === "desk") {
    return {
      kind: "unavailable",
      authFailure: true,
      errorCode: error.code,
      message: "Zoho Desk authentication failed",
    };
  }

  const err = (error ?? {}) as {
    message?: unknown;
    response?: { status?: unknown; data?: { errorCode?: unknown; message?: unknown } };
  };
  const message = typeof err.message === "string" ? err.message : String(error ?? "unknown error");
  const status = typeof err.response?.status === "number" ? err.response.status : undefined;
  const errorCode =
    typeof err.response?.data?.errorCode === "string" ? err.response.data.errorCode : undefined;

  const refreshFailed = (isZohoOAuthError(error) && error.product === "desk") ||
    /refresh zoho desk access token|No access token in Zoho Desk/i.test(message);
  const authStatus = status === 401 || status === 403;
  const authCode = !!errorCode && (AUTH_ERROR_CODES.has(errorCode) || /oauth|scope|token/i.test(errorCode));
  const unreachable = status === undefined && !errorCode && /ECONN|ETIMEDOUT|ENOTFOUND|socket hang up|network|timeout/i.test(message);

  return {
    kind: refreshFailed || authStatus || authCode || unreachable || status === 429 || (status !== undefined && status >= 500) ? "unavailable" : "rejected",
    authFailure: refreshFailed || authStatus || authCode,
    status,
    errorCode,
    // Never pass arbitrary upstream text into logs or a public probe response.
    message: "Zoho Desk request failed",
  };
}

const widgetTicketRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: "Too many support requests. Please try again later.",
});

const deskStatusRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 30,
  message: "Too many requests.",
});

function validateInput(req: Request, res: Response, next: NextFunction) {
  if (JSON.stringify(req.body ?? {}).length > 1024 * 1024) {
    return res.status(413).json({ error: "Payload too large" });
  }
  next();
}

// The status probe reaches Zoho over the network. Cache it so a dashboard or
// a monitor polling it cannot turn into a Zoho rate-limit problem of its own.
const DESK_STATUS_TTL_MS = 60 * 1000;
/**
 * How long one status request waits on the shared probe. The probe itself is
 * bounded by the Zoho HTTP timeouts and the pool query timeout, but on
 * 2026-10-19/20 (#656) a token-store read behind it hung for nine hours and
 * every request joined the same wait; the monitor reads this route with a
 * 20 s limit, so answer "degraded" before that and let the probe finish.
 */
const DESK_PROBE_DEADLINE_MS = 15 * 1000;
let deskStatusCache: { at: number; body: DeskStatus } | null = null;
let deskStatusInFlight: Promise<DeskStatus> | null = null;

export interface DeskStatus {
  configured: boolean;
  connected: boolean;
  /**
   * connected · degraded (throttled, 5xx or unreachable; retrying, no new
   * token needed) · needs_reconnect (Zoho refused the credential or scope) ·
   * not_configured.
   */
  state: Exclude<ZohoConnectionState, "unknown">;
  /** Present only when not connected. */
  /**
   * "auth_failed" when Zoho refused the Desk credential (revoked or expired
   * refresh token, wrong client, missing scope): the fix is a new token, not
   * a retry. Our own classification only; no upstream text leaves the server.
   */
  reason?: DeskFailureKind | "not_configured" | "auth_failed";
  errorCode?: string;
  status?: number;
  /** The probe did not answer within the route deadline; the Desk itself may be fine. */
  timedOut?: boolean;
  checkedAt: string;
}

export function resetDeskStatusCacheForTests(): void {
  deskStatusCache = null;
  deskStatusInFlight = null;
}

async function probeDesk(): Promise<DeskStatus> {
  const checkedAt = new Date().toISOString();
  if (!zohoClient.isDeskConfigured()) {
    return { configured: false, connected: false, state: "not_configured", reason: "not_configured", checkedAt };
  }
  try {
    // The cheapest authenticated read Desk offers. If the refresh token, its
    // scopes or the network are wrong, this is where it shows.
    const client = await zohoClient.getDeskClient();
    const response = await client.get("/organizations");
    if (!Array.isArray(response.data?.data) || !response.data.data.some((org: { id?: unknown }) => org?.id)) {
      return { configured: true, connected: false, state: "degraded", reason: "unavailable", checkedAt };
    }
    return { configured: true, connected: true, state: "connected", checkedAt };
  } catch (error) {
    const failure = classifyDeskFailure(error);
    console.error("[DESK STATUS] Zoho Desk unreachable:", {
      kind: failure.kind,
      authFailure: failure.authFailure,
      status: failure.status,
    });
    return {
      configured: true,
      connected: false,
      state: deskFailureState(failure),
      reason: failure.authFailure ? "auth_failed" : failure.kind,
      checkedAt,
    };
  }
}

export interface WidgetTicketRouteOptions {
  /** Tests pass a pass-through so five requests do not trip the real limiter. */
  ticketRateLimiter?: RequestHandler;
  statusRateLimiter?: RequestHandler;
  /** Milliseconds a status request waits on the shared probe; tests pass a short one. */
  probeDeadlineMs?: number;
  /** Where a ticket goes when the Desk API does not take it. Tests pass a stub. */
  fallback?: (ticket: FallbackTicket, options: { acknowledge?: boolean }) => Promise<DeskFallbackOutcome>;
  /** TICKETS_SOURCE (server/ticketsSource.ts); tests pin it. */
  ticketsSource?: () => TicketsSource;
  /** The Hub ticket API client; tests pass one over a mocked Hub. */
  hubTickets?: HubTicketClient;
  /** Where reconciliation notes go; tests capture them. */
  reconciliation?: ReconciliationDeps;
  /** Signs the DE Desk secure-field token (#1179); production derives it from the portal JWT secret. */
  secureFieldTokenSecret?: () => string;
  /** Rate limiter for the widget secure-field route; tests pass a stand-in. */
  secureFieldRateLimiter?: RequestHandler;
}

export function registerWidgetTicketRoute(app: Express, options: WidgetTicketRouteOptions = {}): void {
  const ticketLimiter = options.ticketRateLimiter ?? widgetTicketRateLimiter;
  const statusLimiter = options.statusRateLimiter ?? deskStatusRateLimiter;
  const fallback = options.fallback ?? ((ticket, opts) => saveTicketOutsideDesk(ticket, opts));
  const probeDeadlineMs = options.probeDeadlineMs ?? DESK_PROBE_DEADLINE_MS;
  const sourceOf = options.ticketsSource ?? (() => ticketsSource());
  const hubTickets = options.hubTickets ?? createHubTicketClient();
  const secureFieldTokenSecret = options.secureFieldTokenSecret ?? (() => resolveJwtSecret());
  // DE Desk secure field (#1179): the visitor can hand DE a password for the
  // Hub ticket they just made, without it entering the chat or the ticket text.
  registerWidgetSecureFieldRoute(app, { hubTickets, tokenSecret: secureFieldTokenSecret, rateLimiter: options.secureFieldRateLimiter });

  app.get(DESK_STATUS_PATH, statusLimiter, async (_req: Request, res: Response) => {
    res.set("Cache-Control", "no-store");
    const now = Date.now();
    if (deskStatusCache && now - deskStatusCache.at < DESK_STATUS_TTL_MS) {
      return res.status(deskStatusCache.body.connected ? 200 : 503).json({ ...deskStatusCache.body, cached: true });
    }
    // Coalesce a cold/expired probe so concurrent visitors do not fan out to Zoho.
    if (!deskStatusInFlight) {
      deskStatusInFlight = probeDesk().then((body) => {
        deskStatusCache = { at: Date.now(), body };
        return body;
      }).finally(() => { deskStatusInFlight = null; });
    }
    let body: DeskStatus;
    try {
      body = await withDeadline(deskStatusInFlight, probeDeadlineMs, "desk status probe");
    } catch (error) {
      // The probe keeps running and settles the shared promise (and the cache)
      // on its own; this request stops waiting so the widget and the monitor
      // get an answer. Not cached: the next request reads the real result.
      // probeDesk() catches everything after the synchronous isDeskConfigured(),
      // so today the only rejection here is the deadline; the other branch
      // stays so an unexpected throw still answers instead of hanging.
      const timedOut = error instanceof DeadlineError;
      console.error("[DESK STATUS] probe did not answer", { timedOut, deadlineMs: probeDeadlineMs });
      body = { configured: true, connected: false, state: "degraded", reason: "unavailable", timedOut, checkedAt: new Date().toISOString() };
    }
    res.status(body.connected ? 200 : 503).json({ ...body, cached: false });
  });

  app.post(WIDGET_TICKET_PATH, ticketLimiter, validateInput, async (req: Request, res: Response) => {
    try {
      const parsed = deskTicketSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ success: false, error: "Enter a valid email, a subject (up to 200 characters), details (up to 5000 characters), and a valid urgency." });
      }
      const { email, subject, description, priority, sessionId: advisorSessionId, name } = parsed.data;
      if (sendCardDataRejected(res, subject, description, name)) return;

      const priorityValue = priority || "Medium";
      const priorityLower = String(priorityValue).toLowerCase();

      const { firstName, lastName } = splitVisitorName(
        typeof name === "string" ? name : undefined,
        String(email),
      );

      // Every way the Desk API can fail ends here: the ticket goes to the
      // fallback, and the visitor sees it received unless every layer failed.
      const viaFallback = async (reason: string) => {
        const visitorName = typeof name === "string" && name.trim() ? name.trim() : undefined;
        const ticket = fallbackTicket({
          source: "website-widget",
          email: String(email),
          ...(visitorName ? { name: visitorName } : {}),
          subject,
          description: typeof advisorSessionId === "string" && advisorSessionId.trim()
            ? `${description}\n\n---\nDE Desk session: ${advisorSessionId.trim()}`
            : description,
          priority: priorityValue,
          reason,
        });
        let outcome: DeskFallbackOutcome = { accepted: false, spooled: false, deskEmailed: false, clientAcknowledged: false };
        try {
          outcome = await fallback(ticket, { acknowledge: true });
        } catch (fallbackErr: any) {
          console.error("[WIDGET TICKET] Desk fallback failed:", fallbackErr?.message || fallbackErr);
        }
        if (!outcome.accepted) {
          return res.status(503).json({ success: false, code: "desk_unavailable", error: DESK_UNAVAILABLE_MESSAGE, retryable: true });
        }
        logSecurityEvent("WIDGET_TICKET_QUEUED", req, { email, ticketNumber: ticket.reference, reason, ...outcome });
        return res.json({
          success: true,
          ticketNumber: ticket.reference,
          queued: true,
          message: "Your support request has been received.",
        });
      };

      // TICKETS_SOURCE=hub: the Hub ticket engine is the master and Desk
      // gets the ticket through the Hub sync. When the Hub cannot take it,
      // the ticket continues down the Desk path below and a reconciliation
      // note records that it missed the Hub.
      const portalUser = portalAuthGetUser(String(email));
      if (sourceOf() === "hub") {
        const hubAccountId = portalUser?.clientId ? portalAuthGetClient(portalUser.clientId)?.hubAccountId ?? null : null;
        const visitorName = typeof name === "string" && name.trim() ? name.trim().slice(0, 120) : null;
        const hubDescription = typeof advisorSessionId === "string" && advisorSessionId.trim()
          ? `${description}\n\n---\nDE Desk session: ${advisorSessionId.trim()}`
          : String(description);
        const created = await hubTickets.create(
          hubAccountId ? { accountId: String(hubAccountId), portalClientId: portalUser?.clientId ?? null } : null,
          {
            idempotencyKey: hubIdempotencyKey("widget"),
            channel: "website_widget",
            subject: String(subject).slice(0, 200),
            description: hubDescription.slice(0, 8000),
            priority: hubPriorityFromPortal(priorityValue),
            requesterEmail: String(email).trim().toLowerCase(),
            requesterName: visitorName,
          },
        );
        if (created.ok) {
          const hubTicket = created.data.ticket;
          if (portalUser?.clientId && portalUser?.id) {
            try {
              const localTicket = await storage.createPortalTicket({
                clientId: portalUser.clientId,
                createdBy: portalUser.id,
                ticketNumber: hubTicket.number,
                subject,
                description: hubDescription,
                status: "open",
                priority: hubTicket.priority === "critical" ? "high" : hubTicket.priority,
                category: "de-desk",
              });
              await storage.updatePortalTicket(localTicket.id, { assignedTo: hubAssignedTo(hubTicket.id) });
            } catch (localErr: any) {
              console.warn("Could not mirror widget ticket to portal:", localErr?.message || localErr);
            }
          }
          logSecurityEvent("WIDGET_TICKET_CREATED", req, { email, ticketNumber: hubTicket.number, hubTicketId: hubTicket.id });
          let secureFieldToken: string | undefined;
          try {
            secureFieldToken = issueWidgetSecureFieldToken(
              {
                hubTicketId: hubTicket.id,
                accountId: hubAccountId ? String(hubAccountId) : null,
                portalClientId: hubAccountId ? portalUser?.clientId ?? null : null,
                name: visitorName,
              },
              secureFieldTokenSecret(),
            );
          } catch {
            // No signing key: the ticket stands; the visitor just gets no secure field.
          }
          return res.json({
            success: true,
            ticketNumber: hubTicket.number,
            hubTicketId: hubTicket.id,
            ...(secureFieldToken ? { secureFieldToken } : {}),
            message: "Your support request has been received.",
          });
        }
        recordTicketReconciliation(
          {
            kind: "create",
            channel: "website_widget",
            ...hubFailureFields(created),
            handedTo: "desk",
            reference: null,
            portalClientId: portalUser?.clientId ?? null,
            hubAccountId: hubAccountId ? String(hubAccountId) : null,
            deskTicketId: null,
            requesterEmail: String(email),
            subject: String(subject).slice(0, 200),
            hubTicketId: null,
          },
          options.reconciliation,
        );
      }

      if (!zohoClient.isDeskConfigured()) {
        console.error("[WIDGET TICKET] Zoho Desk is not configured");
        return viaFallback("not_configured");
      }

      let zohoTicket: { id?: string; ticketNumber?: string } | undefined;
      try {
        zohoTicket = await zohoDeskService.createTicket({
          source: "website-widget",
          subject,
          description,
          email,
          firstName,
          lastName,
          priority: priorityValue,
        });
      } catch (zohoErr) {
        const failure = classifyDeskFailure(zohoErr);
        // Enough to act on from the log, and nothing that could be a credential.
        console.error("[WIDGET TICKET] Zoho Desk create failed:", {
          kind: failure.kind,
          status: failure.status,
        });
        return viaFallback(failure.authFailure ? "auth_failed" : failure.kind);
      }

      if (typeof zohoTicket?.id !== "string" || !zohoTicket.id.trim()) {
        console.error("[WIDGET TICKET] Zoho Desk returned no ticket id");
        return viaFallback("no_ticket_id");
      }

      const zohoTicketId = zohoTicket.id;
      const ticketNumber =
        (typeof zohoTicket.ticketNumber === "string" && zohoTicket.ticketNumber.trim()) || zohoTicketId;
      console.log(`✅ Widget ticket created in Zoho Desk: ${zohoTicketId}`);

      // Secondary: mirror to the portal when the email maps to a portal account.
      // Zoho is the record; a mirror failure is logged, never shown as a
      // ticket failure, because the ticket exists. (When the database is on
      // its memory fallback this mirror is not durable — tracked as #248.)
      try {
        if (typeof advisorSessionId === "string" && advisorSessionId.trim()) {
          try {
            const { upsertDeskSession } = await import("./services/msp-advisor");
            await upsertDeskSession({
              sessionId: advisorSessionId.trim(),
              email: String(email).toLowerCase(),
            });
          } catch {}
        }

        if (portalUser?.clientId && portalUser?.id) {
          let descriptionWithChat = String(description);
          if (typeof advisorSessionId === "string" && advisorSessionId.trim()) {
            descriptionWithChat = `${description}\n\n---\nDE Desk session: ${advisorSessionId.trim()}`;
          }
          const localTicket = await storage.createPortalTicket({
            clientId: portalUser.clientId,
            createdBy: portalUser.id,
            ticketNumber,
            subject,
            description: descriptionWithChat,
            status: "open",
            priority:
              priorityLower === "high" || priorityLower === "urgent"
                ? "high"
                : priorityLower === "low"
                  ? "low"
                  : "medium",
            category: "de-desk",
          });
          try {
            await storage.updatePortalTicket(localTicket.id, { assignedTo: `zoho:${zohoTicketId}` });
          } catch {}
          console.log(`✅ Widget ticket mirrored to portal: ${ticketNumber}`);
        }
      } catch (localErr: any) {
        console.warn("Could not mirror widget ticket to portal:", localErr?.message || localErr);
      }

      res.json({
        success: true,
        ticketNumber,
        zohoTicketId,
        message: "Your support request has been received.",
      });
      logSecurityEvent("WIDGET_TICKET_CREATED", req, { email, ticketNumber, zohoTicketId });
    } catch (error: any) {
      console.error("[WIDGET TICKET ERROR]", error?.message || error);
      res.status(500).json({ error: "Failed to create ticket. Please try again.", retryable: true });
    }
  });
}
