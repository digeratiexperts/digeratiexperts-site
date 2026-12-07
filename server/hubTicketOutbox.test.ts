import { describe, expect, it, vi, beforeEach } from "vitest";
import { createHubTicketClient } from "./integrations/hubTicketClient";
import {
  adoptLegacyDeskSpool,
  buildHubTicketRequest,
  replayQueuedHubTickets,
  sendTicketToHub,
  type HubTicketOutboxDeps,
  type QueuedHubTicketEntry,
} from "./hubTicketOutbox";
import type { TicketReconciliationEntry } from "./ticketsSource";

/**
 * The Hub is the only ticket system. A ticket the Hub takes is done; a ticket
 * it misses is queued with its exact body and key and sent again until it
 * lands. No path here, or anywhere in the server, writes to Zoho Desk.
 */

const hubTicket = {
  id: 91,
  number: "DE-1091",
  subject: "Laptop won't boot",
  description: "Black screen",
  status: "open",
  priority: "high",
  requesterEmail: "sam@example.com",
  requesterName: "Sam",
  homeSystem: "hub",
  deskTicketId: null,
  createdAt: "2026-12-06T10:00:00.000Z",
  updatedAt: "2026-12-06T10:00:00.000Z",
};

type Reply = { status: number; body: unknown } | Error;

function harness(replies: Reply[]) {
  const calls: Array<{ url: string; body: any }> = [];
  const queue: QueuedHubTicketEntry[] = [];
  const notes: TicketReconciliationEntry[] = [];
  const acknowledged: string[] = [];
  const alerted: string[] = [];
  const linked: Array<[string, number]> = [];
  const removed: string[] = [];
  const hub = createHubTicketClient({
    base: () => "https://hub.example.test/api",
    secret: () => "outbox-test-secret",
    timeoutMs: 1000,
    fetch: (async (url: any, init: any) => {
      calls.push({ url: String(url), body: JSON.parse(init.body) });
      const reply = replies.length > 1 ? replies.shift()! : replies[0];
      if (reply instanceof Error) throw reply;
      return new Response(JSON.stringify(reply.body), { status: reply.status, headers: { "Content-Type": "application/json" } });
    }) as typeof fetch,
  });
  const deps: Partial<HubTicketOutboxDeps> = {
    hub: () => hub,
    spool: (e) => (queue.push(e), true),
    updateSpool: (e) => {
      const i = queue.findIndex((q) => q.record.id === e.record.id);
      if (i >= 0) queue[i] = e;
      return true;
    },
    list: () => [...queue],
    remove: (id) => {
      removed.push(id);
      const i = queue.findIndex((q) => q.record.id === id);
      if (i >= 0) queue.splice(i, 1);
    },
    acknowledgeClient: async (t) => (acknowledged.push(t.reference), true),
    alertStaff: async (t) => (alerted.push(t.reference), true),
    linkPortalTicket: async (id, hubId) => void linked.push([id, hubId]),
    reconciliation: { write: (e) => (notes.push(e), true), now: () => new Date("2026-12-06T12:00:00Z") },
    now: () => new Date("2026-12-06T12:00:00Z"),
  };
  return { deps, calls, queue, notes, acknowledged, alerted, linked, removed };
}

const created = { status: 201, body: { contract: "de.hub.portal-tickets/v1", created: true, ticket: hubTicket } };

const portalInput = {
  origin: "client-portal" as const,
  channel: "client_portal" as const,
  tenant: { accountId: "41", portalClientId: "client-1" },
  subject: "Laptop won't boot",
  description: "Black screen",
  priority: "High",
  requesterEmail: "Sam@Example.com",
  requesterName: "Sam",
  reference: "TKT-ABC-123",
  portalTicketId: "local-1",
};

beforeEach(() => {
  vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.spyOn(console, "info").mockImplementation(() => {});
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("sendTicketToHub", () => {
  it("sends the ticket to the Hub under the company's account with a key seeded by the reference", async () => {
    const h = harness([created]);
    const out = await sendTicketToHub(portalInput, {}, h.deps);
    expect(out).toMatchObject({ ok: true, reference: "TKT-ABC-123" });
    expect(h.calls[0].url).toBe("https://hub.example.test/api/webhooks/portal/tickets?accountId=41&portalClientId=client-1");
    expect(h.calls[0].body).toMatchObject({
      idempotencyKey: "portal-TKT-ABC-123",
      channel: "client_portal",
      priority: "high",
      requesterEmail: "sam@example.com",
      portalReference: "TKT-ABC-123",
    });
    expect(h.queue).toHaveLength(0);
    expect(h.notes).toHaveLength(0);
    expect(h.alerted).toHaveLength(0);
  });

  it("a company with no Hub account still reaches the Hub, unlinked, with the company named", () => {
    const { tenant, body } = buildHubTicketRequest({ ...portalInput, tenant: { accountId: null, portalClientId: "client-9" } }, "TKT-1");
    expect(tenant).toBeNull();
    expect(body.channel).toBe("website_widget");
    expect(body.description).toContain("portal company client-9");
    expect(body.description).toContain("not linked to a Hub account yet");
  });

  it("an unreachable Hub queues the exact body, notes the miss, alerts staff, and acknowledges only when asked", async () => {
    const h = harness([new TypeError("fetch failed")]);
    const out = await sendTicketToHub(portalInput, {}, h.deps);
    expect(out).toMatchObject({ ok: false, queued: true, reference: "TKT-ABC-123", failure: { reason: "unreachable" } });
    expect(h.queue).toHaveLength(1);
    expect(h.queue[0].record.body).toEqual(h.calls[0].body);
    expect(h.queue[0].record).toMatchObject({ portalTicketId: "local-1", origin: "client-portal", attempts: 1 });
    expect(h.notes[0].record).toMatchObject({ kind: "create", hubReason: "unreachable", handedTo: "hub_outbox", reference: "TKT-ABC-123" });
    expect(h.alerted).toEqual(["TKT-ABC-123"]);
    expect(h.acknowledged).toEqual([]);

    const widget = harness([{ status: 503, body: {} }]);
    const w = await sendTicketToHub({ ...portalInput, origin: "website-widget", channel: "website_widget", tenant: null, reference: null }, { acknowledge: true }, widget.deps);
    expect(w.ok).toBe(false);
    expect(w.reference).toMatch(/^DE-W-[0-9A-Z]+-[0-9A-F]{6}$/);
    expect(widget.acknowledged).toEqual([w.reference]);
  });

  it("reports not queued when the queue cannot hold the ticket, so the caller can show the retry message", async () => {
    const h = harness([new TypeError("fetch failed")]);
    const out = await sendTicketToHub(portalInput, { acknowledge: true }, { ...h.deps, spool: () => false });
    expect(out).toMatchObject({ ok: false, queued: false });
    expect(h.acknowledged).toEqual([]);
    expect(h.notes[0].record.handedTo).toBe("portal_only");
  });
});

describe("replayQueuedHubTickets", () => {
  it("sends a queued ticket again with the same key, links the portal row, and clears it", async () => {
    const h = harness([new TypeError("fetch failed")]);
    await sendTicketToHub(portalInput, {}, h.deps);
    const replay = harness([created]);
    replay.queue.push(...h.queue);
    const result = await replayQueuedHubTickets(replay.deps);
    expect(result).toEqual({ sent: 1, waiting: 0, refused: 0 });
    expect(replay.calls[0].body.idempotencyKey).toBe(h.calls[0].body.idempotencyKey);
    expect(replay.linked).toEqual([["local-1", 91]]);
    expect(replay.queue).toHaveLength(0);
  });

  it("stops the tick at the first unreachable answer and keeps everything queued", async () => {
    const h = harness([new TypeError("fetch failed")]);
    await sendTicketToHub(portalInput, {}, h.deps);
    await sendTicketToHub({ ...portalInput, reference: "TKT-ABC-124" }, {}, h.deps);
    const calls = h.calls.length;
    const result = await replayQueuedHubTickets(h.deps);
    expect(result).toMatchObject({ sent: 0, waiting: 2 });
    expect(h.calls.length - calls).toBe(1);
    expect(h.queue[0].record.attempts).toBe(2);
  });

  it("a refusal of one ticket is recorded on it and the next ticket is still tried", async () => {
    const h = harness([new TypeError("fetch failed")]);
    await sendTicketToHub(portalInput, {}, h.deps);
    await sendTicketToHub({ ...portalInput, reference: "TKT-ABC-125" }, {}, h.deps);
    const replay = harness([{ status: 409, body: { code: "client_mapping_required" } }, created]);
    replay.queue.push(...h.queue);
    const result = await replayQueuedHubTickets(replay.deps);
    expect(result).toEqual({ sent: 1, waiting: 1, refused: 1 });
    expect(replay.queue[0].record).toMatchObject({ reference: "TKT-ABC-123", lastStatus: 409, reason: "refused" });
  });
});

describe("adoptLegacyDeskSpool", () => {
  it("moves tickets left in the old Desk folder into the Hub queue and leaves emailed ones to expire", () => {
    const h = harness([created]);
    const legacyRemoved: string[] = [];
    const legacy = [
      { version: 1 as const, spooledAt: "2026-12-06T11:00:00Z", salesEmailedAt: null, record: { id: "DE-W-OLD-1", reference: "DE-W-OLD-1", source: "website-widget", email: "v@example.com", subject: "Help", description: "Printer", priority: "Medium", createdAt: "2026-12-06T11:00:00Z", reason: "auth_failed", deskEmailedAt: null } },
      { version: 1 as const, spooledAt: "2026-11-01T11:00:00Z", salesEmailedAt: null, record: { id: "DE-W-OLD-2", reference: "DE-W-OLD-2", email: "v@example.com", subject: "Old", description: "x", createdAt: "2026-11-01T11:00:00Z", deskEmailedAt: "2026-11-01T11:00:01Z" } },
    ];
    const moved = adoptLegacyDeskSpool(h.deps, { list: () => legacy, remove: (id) => void legacyRemoved.push(id) });
    expect(moved).toBe(1);
    expect(h.queue[0].record).toMatchObject({ id: "DE-W-OLD-1", reference: "DE-W-OLD-1", tenant: null, body: { channel: "website_widget", idempotencyKey: "widget-spool-DE-W-OLD-1", portalReference: "DE-W-OLD-1" } });
    expect(legacyRemoved).toEqual(["DE-W-OLD-1", "DE-W-OLD-2"]);
  });
});
