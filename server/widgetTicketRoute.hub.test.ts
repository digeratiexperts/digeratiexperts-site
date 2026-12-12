import express from "express";
import { createServer, type Server } from "http";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { signDeSyncRequest } from "./integrations/deSyncAuth";
import type { QueuedHubTicketEntry } from "./hubTicketOutbox";
import type { TicketReconciliationEntry } from "./ticketsSource";

/**
 * The website "Get Support" widget over real HTTP, with the Hub mocked at
 * fetch. The Hub takes the ticket; when it cannot, the ticket is queued for
 * the Hub and the visitor sees it received. Zoho Desk is never called.
 */

const deskCreate = vi.fn();
vi.mock("./zoho", () => ({
  zohoClient: { isDeskConfigured: vi.fn(() => true), getDeskClient: vi.fn() },
  zohoDeskService: { createTicket: deskCreate },
}));

vi.mock("./storage", () => ({
  storage: { createPortalTicket: vi.fn(async () => ({ id: "local-1" })), updatePortalTicket: vi.fn() },
}));

vi.mock("./portalAuthStore", () => ({
  getUser: vi.fn(() => undefined),
  getClient: vi.fn(() => undefined),
  setClient: vi.fn(),
}));

vi.mock("./middleware/security", () => ({ logSecurityEvent: vi.fn() }));

const passThrough = (_req: unknown, _res: unknown, next: () => void) => next();
const SECRET = "widget-hub-secret";

const validTicket = {
  email: "visitor@example.com",
  subject: "Printer offline",
  description: "It stopped after the update.",
  priority: "High",
  name: "Sam Visitor",
};

const hubTicket = {
  id: 77,
  number: "DE-1077",
  subject: "Printer offline",
  description: "It stopped after the update.",
  status: "open",
  priority: "high",
  requesterEmail: "visitor@example.com",
  requesterName: "Sam Visitor",
  homeSystem: "hub",
  deskTicketId: null,
  createdAt: "2026-11-06T10:00:00.000Z",
  updatedAt: "2026-11-06T10:00:00.000Z",
};

describe("widget ticket goes to the Hub", () => {
  let server: Server;
  let baseUrl = "";
  let hubReply: { status: number; body: unknown } | Error = { status: 201, body: {} };
  let spoolWorks = true;
  const hubCalls: Array<{ url: string; init: any }> = [];
  const notes: TicketReconciliationEntry[] = [];
  const queued: QueuedHubTicketEntry[] = [];
  const acknowledged: string[] = [];
  let getUser: ReturnType<typeof vi.fn>;
  let getClient: ReturnType<typeof vi.fn>;
  let storage: { createPortalTicket: ReturnType<typeof vi.fn>; updatePortalTicket: ReturnType<typeof vi.fn> };

  beforeAll(async () => {
    const { registerWidgetTicketRoute } = await import("./widgetTicketRoute");
    const { createHubTicketClient } = await import("./integrations/hubTicketClient");
    const auth = await import("./portalAuthStore");
    getUser = auth.getUser as unknown as ReturnType<typeof vi.fn>;
    getClient = auth.getClient as unknown as ReturnType<typeof vi.fn>;
    storage = (await import("./storage")).storage as never;

    const app = express();
    app.use(express.json());
    registerWidgetTicketRoute(app, {
      ticketRateLimiter: passThrough,
      statusRateLimiter: passThrough,
      hubTickets: createHubTicketClient({
        base: () => "https://hub.example.test/api",
        secret: () => SECRET,
        timeoutMs: 1000,
        fetch: (async (url: any, init: any) => {
          hubCalls.push({ url: String(url), init });
          if (hubReply instanceof Error) throw hubReply;
          return new Response(JSON.stringify(hubReply.body), { status: hubReply.status, headers: { "Content-Type": "application/json" } });
        }) as typeof fetch,
      }),
      outbox: {
        spool: (e) => (spoolWorks ? (queued.push(e), true) : false),
        acknowledgeClient: async (t) => (acknowledged.push(t.reference), true),
        alertStaff: async () => true,
      },
      reconciliation: { write: (e) => (notes.push(e), true), now: () => new Date("2026-11-06T12:00:00Z") },
    });
    server = createServer(app);
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    const address = server.address();
    if (!address || typeof address === "string") throw new Error("no test port");
    baseUrl = `http://127.0.0.1:${address.port}`;
  });

  afterAll(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  });

  beforeEach(() => {
    vi.clearAllMocks();
    hubCalls.length = 0;
    notes.length = 0;
    queued.length = 0;
    acknowledged.length = 0;
    spoolWorks = true;
    getUser.mockReturnValue(undefined);
    getClient.mockReturnValue(undefined);
    vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.spyOn(console, "log").mockImplementation(() => {});
  });

  async function post(body: unknown) {
    const response = await fetch(`${baseUrl}/api/portal/zoho/ticket`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    return { status: response.status, body: (await response.json()) as Record<string, unknown> };
  }

  it("the Hub takes the ticket and the visitor gets the Hub number", async () => {
    hubReply = { status: 201, body: { contract: "de.hub.portal-tickets/v1", created: true, ticket: hubTicket } };
    const res = await post(validTicket);
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ success: true, ticketNumber: "DE-1077", hubTicketId: 77 });
    expect(res.body).not.toHaveProperty("zohoTicketId");
    expect(deskCreate).not.toHaveBeenCalled();
    expect(notes).toHaveLength(0);

    const call = hubCalls[0];
    expect(call.url).toBe("https://hub.example.test/api/webhooks/portal/tickets");
    const sent = JSON.parse(call.init.body);
    expect(sent).toMatchObject({ channel: "website_widget", priority: "high", requesterEmail: "visitor@example.com", requesterName: "Sam Visitor" });
    expect(String(sent.portalReference)).toMatch(/^DE-W-/);
    expect(call.init.headers.Authorization).toBeUndefined();
    expect(
      signDeSyncRequest({
        method: "POST",
        path: "/api/webhooks/portal/tickets",
        timestamp: call.init.headers["X-DE-Timestamp"],
        eventId: call.init.headers["X-DE-Event-ID"],
        body: call.init.body,
        secret: SECRET,
      }),
    ).toBe(call.init.headers["X-DE-Signature"]);
  });

  it("a portal user's ticket names their Hub account and is mirrored to the portal as hub:<id>", async () => {
    getUser.mockReturnValue({ id: "user-1", clientId: "client-1" });
    getClient.mockReturnValue({ id: "client-1", hubAccountId: "41" });
    hubReply = { status: 201, body: { contract: "de.hub.portal-tickets/v1", created: true, ticket: hubTicket } };
    await post(validTicket);
    expect(hubCalls[0].url).toBe("https://hub.example.test/api/webhooks/portal/tickets?accountId=41&portalClientId=client-1");
    expect(storage.createPortalTicket).toHaveBeenCalledWith(expect.objectContaining({ clientId: "client-1", ticketNumber: "DE-1077" }));
    expect(storage.updatePortalTicket).toHaveBeenCalledWith("local-1", { assignedTo: "hub:77" });
  });

  it("keeps the DE Desk session on the ticket so staff can find the chat", async () => {
    hubReply = { status: 201, body: { contract: "de.hub.portal-tickets/v1", created: true, ticket: hubTicket } };
    await post({ ...validTicket, sessionId: "sess-123" });
    expect(JSON.parse(hubCalls[0].init.body).description).toContain("DE Desk session: sess-123");
  });

  it("Hub unreachable: queued for the Hub, the visitor sees it received with a reference and an email", async () => {
    hubReply = new TypeError("fetch failed");
    const res = await post(validTicket);
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ success: true, queued: true, message: "Your support request has been received." });
    expect(String(res.body.ticketNumber)).toMatch(/^DE-W-[0-9A-Z]+-[0-9A-F]{6}$/);
    expect(queued).toHaveLength(1);
    expect(queued[0].record.reference).toBe(res.body.ticketNumber);
    expect(acknowledged).toEqual([res.body.ticketNumber]);
    expect(notes[0].record).toMatchObject({ kind: "create", channel: "website_widget", hubReason: "unreachable", handedTo: "hub_outbox" });
    expect(deskCreate).not.toHaveBeenCalled();
  });

  it("Hub refuses: still queued for the Hub, never sent to Desk; the note keeps the status and code", async () => {
    hubReply = { status: 409, body: { error: "x", code: "client_mapping_required" } };
    const res = await post(validTicket);
    expect(res.body).toMatchObject({ success: true, queued: true });
    expect(notes[0].record).toMatchObject({ hubReason: "refused", hubStatus: 409, hubCode: "client_mapping_required" });
    expect(deskCreate).not.toHaveBeenCalled();
  });

  it("only when the queue cannot hold it does the visitor get the retry message", async () => {
    hubReply = new TypeError("fetch failed");
    spoolWorks = false;
    const res = await post(validTicket);
    expect(res.status).toBe(503);
    expect(res.body).toMatchObject({ success: false, code: "desk_unavailable", retryable: true });
    expect(acknowledged).toEqual([]);
  });

  it("rejects malformed input and card numbers before calling the Hub", async () => {
    expect((await post({ email: "visitor@example.com" })).status).toBe(400);
    expect((await post({ ...validTicket, priority: "Emergency" })).status).toBe(400);
    const pan = "4111111111111111";
    const res = await post({ ...validTicket, description: `please charge ${pan}` });
    expect(res.status).toBe(422);
    expect(JSON.stringify(res.body)).not.toContain(pan);
    expect(hubCalls).toHaveLength(0);
  });
});
