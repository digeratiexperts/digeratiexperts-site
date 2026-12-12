/**
 * Every ticket a DE-owned system opens goes to the Hub ticket API
 * (de.hub.portal-tickets/v1, server/integrations/hubTicketClient.ts) and
 * nowhere else. There is no Zoho Desk path.
 *
 * When the Hub cannot take a ticket right now (not configured, unreachable,
 * a refusal), the ticket is kept on disk with the exact body and idempotency
 * key it was sent with, and the replay worker sends it again every minute.
 * The Hub dedupes on the key, so a retry never opens a second ticket. Each
 * queued ticket writes a reconciliation note and one staff alert, and the
 * client can be sent an acknowledgement with a reference. Nothing is dropped.
 *
 * A portal company that has no Hub account yet still reaches the Hub: the
 * ticket goes in unlinked (the Hub accepts a null account on the
 * website_widget channel only) with the portal company named in the text, so
 * DE can link it there.
 */
import { randomBytes } from "crypto";
import { COMPANY, reachUsPhrase } from "@shared/companyContact";
import {
  deskTicketSpoolDir,
  hubTicketSpoolDir,
  listSpoolEntries,
  removeSpoolEntry,
  updateSpoolEntry,
  writeSpoolEntry,
  type SpoolEntry,
} from "./publicSolutionSpool";
import { baseEmailTemplate, sendEmail } from "./services/notificationService";
import {
  createHubTicketClient,
  type HubTenant,
  type HubTicketClient,
  type HubTicketFailure,
} from "./integrations/hubTicketClient";
import {
  hubPriorityFromPortal,
  type HubTicket,
  type HubTicketChannel,
  type HubTicketCreateBody,
} from "./integrations/hubTicketsContract";
import {
  hubAssignedTo,
  hubFailureFields,
  hubIdempotencyKey,
  recordTicketReconciliation,
  type HubIdempotencyKind,
  type ReconciliationDeps,
} from "./ticketsSource";

/** Which DE system opened the ticket. Kept on the queued copy and in logs. */
export type HubTicketOrigin =
  | "website-widget"
  | "client-portal"
  | "service-request"
  | "representation"
  | "approval"
  | "advisor-chat";

export type HubTicketInput = {
  origin: HubTicketOrigin;
  channel: HubTicketChannel;
  /** The portal company's Hub account, or null (website visitors, unlinked companies). */
  tenant: HubTenant | null;
  subject: string;
  description: string;
  /** Portal or widget priority words; mapped to the Hub's four. */
  priority?: string | null;
  requesterEmail: string;
  requesterName?: string | null;
  /** What the client sees and staff search for (TKT-…, SR-…, DE-W-…). Generated when absent. */
  reference?: string | null;
  /** Seed for the idempotency key; defaults to the reference. */
  idempotencySeed?: string | null;
  /** The portal's own row, linked to the Hub ticket (`hub:<id>`) when the Hub takes it later. */
  portalTicketId?: string | null;
};

/** A ticket waiting for the Hub, exactly as it will be sent. */
export type QueuedHubTicket = {
  /** Spool file id: letters, digits, dash and underscore only. */
  id: string;
  reference: string;
  origin: HubTicketOrigin;
  tenant: HubTenant | null;
  body: HubTicketCreateBody;
  portalTicketId: string | null;
  createdAt: string;
  /** Why the first send did not land: not_configured, unreachable, refused, invalid. */
  reason: string;
  attempts: number;
  lastAttemptAt: string | null;
  lastStatus: number | null;
};

export type QueuedHubTicketEntry = SpoolEntry<QueuedHubTicket>;

export type HubTicketOutcome =
  | { ok: true; ticket: HubTicket; reference: string }
  | { ok: false; queued: boolean; reference: string; failure: HubTicketFailure };

export type HubTicketOutboxDeps = {
  hub: () => HubTicketClient;
  spool: (entry: QueuedHubTicketEntry) => boolean;
  updateSpool: (entry: QueuedHubTicketEntry) => boolean;
  list: () => QueuedHubTicketEntry[];
  remove: (id: string) => void;
  acknowledgeClient: (ticket: QueuedHubTicket) => Promise<boolean>;
  alertStaff: (ticket: QueuedHubTicket) => Promise<boolean>;
  /** Links the portal row to the Hub ticket once the Hub has it. */
  linkPortalTicket: (portalTicketId: string, hubTicketId: number) => Promise<void>;
  reconciliation?: ReconciliationDeps;
  now: () => Date;
};

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]!);
}

/** A reference the client can quote: DE-W- for public channels, DE-P- for the portal. */
export function ticketReference(channel: HubTicketChannel, now: Date = new Date()): string {
  const stamp = now.getTime().toString(36).toUpperCase();
  const tail = randomBytes(3).toString("hex").toUpperCase();
  return `DE-${channel === "client_portal" ? "P" : "W"}-${stamp}-${tail}`;
}

const KIND_BY_ORIGIN: Record<HubTicketOrigin, HubIdempotencyKind> = {
  "website-widget": "widget",
  "client-portal": "portal",
  "service-request": "request",
  representation: "request",
  approval: "approval",
  "advisor-chat": "advisor",
};

/**
 * The exact create body and tenant for an input. A portal ticket with no Hub
 * account goes in unlinked on the website_widget channel, which is the only
 * channel the Hub accepts without an account.
 */
export function buildHubTicketRequest(input: HubTicketInput, reference: string): { tenant: HubTenant | null; body: HubTicketCreateBody } {
  const linked = !!input.tenant?.accountId;
  const channel: HubTicketChannel = linked ? input.channel : "website_widget";
  let description = String(input.description || "").trim() || String(input.subject || "").trim() || "(no details)";
  if (!linked && input.channel === "client_portal") {
    const company = input.tenant?.portalClientId ? ` (portal company ${input.tenant.portalClientId})` : "";
    description = `${description}\n\n---\nSent from the client portal${company}. This company is not linked to a Hub account yet.`;
  }
  const seed = input.idempotencySeed || reference;
  return {
    tenant: linked ? { accountId: input.tenant!.accountId, portalClientId: input.tenant!.portalClientId ?? null } : null,
    body: {
      idempotencyKey: hubIdempotencyKey(KIND_BY_ORIGIN[input.origin], seed),
      channel,
      subject: String(input.subject || "").trim().slice(0, 200) || "(no subject)",
      description: description.slice(0, 8000),
      priority: hubPriorityFromPortal(input.priority),
      requesterEmail: String(input.requesterEmail || "").trim().toLowerCase(),
      requesterName: input.requesterName ? String(input.requesterName).trim().slice(0, 120) || null : null,
      portalReference: reference.slice(0, 80),
    },
  };
}

const ALERT_EVERY_MS = 6 * 60 * 60 * 1000;
let lastOutageAlertAt = 0;

/** Test seam. */
export function resetHubTicketAlertsForTests(): void {
  lastOutageAlertAt = 0;
}

export const defaultHubTicketOutboxDeps: HubTicketOutboxDeps = {
  hub: (() => {
    let client: HubTicketClient | null = null;
    return () => (client ??= createHubTicketClient());
  })(),
  spool: (entry) => writeSpoolEntry(entry, hubTicketSpoolDir()),
  updateSpool: (entry) => updateSpoolEntry(entry, hubTicketSpoolDir()),
  list: () => listSpoolEntries<QueuedHubTicket>(hubTicketSpoolDir()),
  remove: (id) => removeSpoolEntry(id, hubTicketSpoolDir()),
  acknowledgeClient: (ticket) =>
    sendEmail({
      to: ticket.body.requesterEmail,
      subject: `We received your support request (${ticket.reference})`,
      htmlBody: baseEmailTemplate(
        `<h2>We received your support request</h2>
         <p>Hi ${escapeHtml((ticket.body.requesterName || "").trim().split(/\s+/)[0] || "there")},</p>
         <p>Your request "${escapeHtml(ticket.body.subject)}" is with the Digerati Experts desk. Your reference is <span class="highlight">${escapeHtml(ticket.reference)}</span>.</p>
         <p>An engineer will reply by email. If it is urgent, ${escapeHtml(reachUsPhrase())}.</p>`,
        "Support request received",
      ),
      textBody: [
        "We received your support request.",
        `Request: ${ticket.body.subject}`,
        `Reference: ${ticket.reference}`,
        `An engineer will reply by email. If it is urgent, ${reachUsPhrase()}.`,
      ].join("\n"),
    }),
  alertStaff: async (ticket) => {
    // One alert per queued ticket, plus at most one outage note per six hours.
    const outage = Date.now() - lastOutageAlertAt >= ALERT_EVERY_MS;
    if (outage) lastOutageAlertAt = Date.now();
    return sendEmail({
      to: process.env.ADMIN_EMAIL || COMPANY.email,
      subject: `Ticket ${ticket.reference} is waiting for the Hub`,
      htmlBody: baseEmailTemplate(
        `<h2>A ticket could not reach the Hub yet</h2>
         <p><strong>Reference:</strong> ${escapeHtml(ticket.reference)}<br>
         <strong>From:</strong> ${escapeHtml(ticket.origin)}<br>
         <strong>Subject:</strong> ${escapeHtml(ticket.body.subject)}<br>
         <strong>Reason:</strong> ${escapeHtml(ticket.reason)}</p>
         <p>It is saved on the website server and sent to the Hub again every minute with the same idempotency key, so the Hub will hold it once.</p>
         ${outage ? "<p>If this keeps happening, check TECHSALES_HUB_URL and PORTAL_TO_HUB_SECRET on the website and the Hub's portal ticket API.</p>" : ""}`,
        "Ticket waiting for the Hub",
      ),
    });
  },
  linkPortalTicket: async (portalTicketId, hubTicketId) => {
    const { storage } = await import("./storage");
    await storage.updatePortalTicket(portalTicketId, { assignedTo: hubAssignedTo(hubTicketId) });
  },
  now: () => new Date(),
};

function withDefaults(deps?: Partial<HubTicketOutboxDeps>): HubTicketOutboxDeps {
  return { ...defaultHubTicketOutboxDeps, ...(deps || {}) };
}

/**
 * Sends one ticket to the Hub. On a miss the ticket is queued for replay.
 * Never throws. `acknowledge` emails the client a reference when the ticket
 * was queued (leave it off when the client already sees the ticket in the portal).
 */
export async function sendTicketToHub(
  input: HubTicketInput,
  options: { acknowledge?: boolean } = {},
  partialDeps?: Partial<HubTicketOutboxDeps>,
): Promise<HubTicketOutcome> {
  const deps = withDefaults(partialDeps);
  const now = deps.now();
  const reference = (input.reference && String(input.reference).trim()) || ticketReference(input.channel, now);
  const { tenant, body } = buildHubTicketRequest(input, reference);

  let failure: HubTicketFailure;
  try {
    const created = await deps.hub().create(tenant, body);
    if (created.ok) return { ok: true, ticket: created.data.ticket, reference };
    failure = created;
  } catch {
    failure = { ok: false, reason: "unreachable" };
  }

  const queuedTicket: QueuedHubTicket = {
    id: `${reference}`.replace(/[^A-Za-z0-9_-]/g, "-").slice(0, 80).padEnd(6, "0"),
    reference,
    origin: input.origin,
    tenant,
    body,
    portalTicketId: input.portalTicketId ?? null,
    createdAt: now.toISOString(),
    reason: failure.reason,
    attempts: 1,
    lastAttemptAt: now.toISOString(),
    lastStatus: typeof failure.status === "number" ? failure.status : null,
  };
  let queued = false;
  try {
    queued = deps.spool({ version: 1, spooledAt: now.toISOString(), salesEmailedAt: null, record: queuedTicket });
  } catch {
    queued = false;
  }

  recordTicketReconciliation(
    {
      kind: "create",
      channel: body.channel,
      ...hubFailureFields(failure),
      handedTo: queued ? "hub_outbox" : "portal_only",
      reference,
      portalClientId: tenant?.portalClientId ?? input.tenant?.portalClientId ?? null,
      hubAccountId: tenant?.accountId ?? null,
      requesterEmail: body.requesterEmail,
      subject: body.subject,
      hubTicketId: null,
    },
    deps.reconciliation,
  );

  if (queued && options.acknowledge) {
    try {
      await deps.acknowledgeClient(queuedTicket);
    } catch (error: any) {
      console.warn("[hub-tickets] client acknowledgement failed:", error?.message || error);
    }
  }
  try {
    await deps.alertStaff(queuedTicket);
  } catch {
    // A courtesy; the queued ticket is what matters.
  }
  console.warn("[hub-tickets] ticket queued for the Hub", {
    reference,
    origin: input.origin,
    reason: failure.reason,
    status: failure.status ?? null,
    queued,
  });
  return { ok: false, queued, reference, failure };
}

// ----- replay -----

const STALE_MS = 60 * 60_000;
const KEEP_EMAILED_MS = 7 * 24 * 60 * 60_000;

/** A ticket left in the old Desk failover folder, as it was written there. */
type LegacyDeskSpoolTicket = {
  id: string;
  reference: string;
  source?: string;
  email: string;
  name?: string;
  subject: string;
  description: string;
  priority?: string;
  createdAt: string;
  reason?: string;
  deskEmailedAt?: string | null;
};

export type LegacySpoolDeps = {
  list: () => SpoolEntry<LegacyDeskSpoolTicket>[];
  remove: (id: string) => void;
};

export const defaultLegacySpoolDeps: LegacySpoolDeps = {
  list: () => listSpoolEntries<LegacyDeskSpoolTicket>(deskTicketSpoolDir()),
  remove: (id) => removeSpoolEntry(id, deskTicketSpoolDir()),
};

/**
 * Moves tickets left in the old Desk failover folder into the Hub queue. One
 * that already reached the Desk inbox by email is left alone and expires
 * after a week, as before; the rest go to the Hub unlinked, keeping their
 * reference. Returns how many moved. Never throws.
 */
export function adoptLegacyDeskSpool(
  partialDeps?: Partial<HubTicketOutboxDeps>,
  legacy: LegacySpoolDeps = defaultLegacySpoolDeps,
): number {
  const deps = withDefaults(partialDeps);
  let moved = 0;
  let entries: SpoolEntry<LegacyDeskSpoolTicket>[] = [];
  try {
    entries = legacy.list();
  } catch {
    return 0;
  }
  for (const entry of entries) {
    const old = entry.record;
    try {
      if (old.deskEmailedAt) {
        if (deps.now().getTime() - Date.parse(entry.spooledAt) > KEEP_EMAILED_MS) legacy.remove(old.id);
        continue;
      }
      if (!old.email || !old.subject) continue;
      const { tenant, body } = buildHubTicketRequest(
        {
          origin: old.source === "client-portal" ? "client-portal" : "website-widget",
          channel: "website_widget",
          tenant: null,
          subject: old.subject,
          description: old.description,
          priority: old.priority,
          requesterEmail: old.email,
          requesterName: old.name ?? null,
          reference: old.reference,
          idempotencySeed: `spool-${old.id}`,
        },
        old.reference,
      );
      const record: QueuedHubTicket = {
        id: old.id,
        reference: old.reference,
        origin: old.source === "client-portal" ? "client-portal" : "website-widget",
        tenant,
        body,
        portalTicketId: null,
        createdAt: old.createdAt || entry.spooledAt,
        reason: old.reason || "legacy_desk_spool",
        attempts: 0,
        lastAttemptAt: null,
        lastStatus: null,
      };
      if (deps.spool({ version: 1, spooledAt: entry.spooledAt, salesEmailedAt: null, record })) {
        legacy.remove(old.id);
        moved += 1;
      }
    } catch {
      // Leave it where it is; the next tick tries again.
    }
  }
  return moved;
}

/**
 * Sends queued tickets to the Hub. An unreachable or unconfigured Hub ends
 * the tick (try again next minute); a refusal of one ticket is recorded on
 * that ticket and the next one is tried.
 */
export async function replayQueuedHubTickets(
  partialDeps?: Partial<HubTicketOutboxDeps>,
): Promise<{ sent: number; waiting: number; refused: number }> {
  const deps = withDefaults(partialDeps);
  const entries = deps.list();
  let sent = 0;
  let refused = 0;
  for (let i = 0; i < entries.length; i += 1) {
    const entry = entries[i];
    const ticket = entry.record;
    let result: Awaited<ReturnType<HubTicketClient["create"]>>;
    try {
      result = await deps.hub().create(ticket.tenant, ticket.body);
    } catch {
      result = { ok: false, reason: "unreachable" };
    }
    if (result.ok) {
      if (ticket.portalTicketId) {
        try {
          await deps.linkPortalTicket(ticket.portalTicketId, result.data.ticket.id);
        } catch (error: any) {
          console.warn("[hub-tickets] could not link the portal row:", error?.message || error);
        }
      }
      deps.remove(ticket.id);
      sent += 1;
      console.info("[hub-tickets] queued ticket reached the Hub", { reference: ticket.reference, hubTicketId: result.data.ticket.id });
      continue;
    }
    const at = deps.now();
    const updated: QueuedHubTicket = {
      ...ticket,
      attempts: (ticket.attempts || 0) + 1,
      lastAttemptAt: at.toISOString(),
      lastStatus: typeof result.status === "number" ? result.status : null,
      reason: result.reason,
    };
    try {
      deps.updateSpool({ ...entry, record: updated });
    } catch {
      // The old copy stays; it is retried as it was.
    }
    if (at.getTime() - Date.parse(ticket.createdAt) > STALE_MS) {
      console.error("[hub-tickets] ticket waiting over an hour for the Hub", {
        reference: ticket.reference,
        reason: result.reason,
        status: result.status ?? null,
        code: result.code ?? null,
      });
    }
    if (result.reason === "refused" || result.reason === "invalid") {
      refused += 1;
      continue;
    }
    return { sent, waiting: entries.length - sent, refused };
  }
  return { sent, waiting: entries.length - sent, refused };
}

const TICK_MS = 60_000;
let timer: ReturnType<typeof setInterval> | null = null;
let running = false;

export function startHubTicketReplayWorker(): void {
  if (timer) return;
  const tick = () => {
    if (running) return;
    running = true;
    void (async () => {
      adoptLegacyDeskSpool();
      return replayQueuedHubTickets();
    })()
      .then(({ sent, waiting }) => {
        if (sent) console.info("[hub-tickets] replayed queued tickets", { sent, waiting });
      })
      .catch((error) => console.error("[hub-tickets] tick failed:", error?.message || error))
      .finally(() => {
        running = false;
      });
  };
  tick();
  timer = setInterval(tick, TICK_MS);
  timer.unref?.();
}
