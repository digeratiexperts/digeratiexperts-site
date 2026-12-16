import express from "express";
import { createServer, type Server } from "http";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { ZohoOAuthError } from "./zoho/zohoOAuthErrors";
import { ZohoAuthUnavailableError } from "./zoho/oauth";

/**
 * The Zoho Desk status probe behind /api/zoho/desk/status. Tickets themselves
 * go to the Hub (widgetTicketRoute.hub.test.ts); this probe only reports the
 * health of the Desk connection and never decides where a ticket goes.
 */

vi.mock("./zoho", () => ({
  zohoClient: {
    isDeskConfigured: vi.fn(() => true),
    getDeskClient: vi.fn(),
  },
}));

vi.mock("./storage", () => ({
  storage: {
    createPortalTicket: vi.fn(),
    updatePortalTicket: vi.fn(),
  },
}));

vi.mock("./portalAuthStore", () => ({
  getUser: vi.fn(() => undefined),
  getClient: vi.fn(() => undefined),
}));

vi.mock("./middleware/security", () => ({
  logSecurityEvent: vi.fn(),
}));

const passThrough = (_req: unknown, _res: unknown, next: () => void) => next();

describe("DE Desk status probe", () => {
  let server: Server;
  let baseUrl = "";
  let isDeskConfigured: ReturnType<typeof vi.fn>;
  let getDeskClient: ReturnType<typeof vi.fn>;

  beforeAll(async () => {
    const { registerWidgetTicketRoute } = await import("./widgetTicketRoute");
    const zoho = await import("./zoho");
    isDeskConfigured = zoho.zohoClient.isDeskConfigured as ReturnType<typeof vi.fn>;
    getDeskClient = zoho.zohoClient.getDeskClient as ReturnType<typeof vi.fn>;

    const app = express();
    app.use(express.json());
    registerWidgetTicketRoute(app, {
      ticketRateLimiter: passThrough,
      statusRateLimiter: passThrough,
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

  beforeEach(async () => {
    vi.clearAllMocks();
    isDeskConfigured.mockReturnValue(true);
    const { resetDeskStatusCacheForTests } = await import("./widgetTicketRoute");
    resetDeskStatusCacheForTests();
  });

  describe("desk status probe", () => {
    it("keeps cached failures at 503 and does not let intermediaries cache them", async () => {
      getDeskClient.mockRejectedValueOnce(new Error("Failed to refresh Zoho Desk access token"));
      for (let i = 0; i < 2; i++) {
        const response = await fetch(`${baseUrl}/api/zoho/desk/status`);
        expect(response.status).toBe(503);
        expect(response.headers.get("cache-control")).toBe("no-store");
        expect(await response.json()).toMatchObject({ connected: false, cached: i === 1 });
      }
      expect(getDeskClient).toHaveBeenCalledTimes(1);
    });

    it("shares one in-flight probe across simultaneous requests", async () => {
      let release!: (value: unknown) => void;
      const get = vi.fn(() => new Promise(resolve => { release = resolve; }));
      getDeskClient.mockResolvedValueOnce({ get });
      const requests = Array.from({ length: 5 }, () => fetch(`${baseUrl}/api/zoho/desk/status`));
      await vi.waitFor(() => expect(get).toHaveBeenCalledTimes(1));
      release({ data: { data: [{ id: "org" }] } });
      const responses = await Promise.all(requests);
      expect(responses.every(r => r.status === 200)).toBe(true);
      await Promise.all(responses.map(r => r.json()));
      expect(getDeskClient).toHaveBeenCalledTimes(1);
    });

    it("answers degraded within its deadline when the probe never settles (#656), then serves the real result", async () => {
      let release!: (value: unknown) => void;
      const get = vi.fn(() => new Promise((resolve) => { release = resolve; }));
      getDeskClient.mockResolvedValueOnce({ get });
      const { registerWidgetTicketRoute } = await import("./widgetTicketRoute");
      const app = express();
      registerWidgetTicketRoute(app, {
        ticketRateLimiter: passThrough,
        statusRateLimiter: passThrough,
        fallback: (ticket, options) => fallback(ticket, options),
        probeDeadlineMs: 50,
      });
      const quick = createServer(app);
      await new Promise<void>((resolve) => quick.listen(0, "127.0.0.1", resolve));
      const address = quick.address();
      if (!address || typeof address === "string") throw new Error("no test port");
      const url = `http://127.0.0.1:${address.port}/api/zoho/desk/status`;
      try {
        const started = Date.now();
        const response = await fetch(url);
        expect(Date.now() - started).toBeLessThan(2000);
        expect(response.status).toBe(503);
        expect(await response.json()).toMatchObject({ connected: false, state: "degraded", reason: "unavailable", timedOut: true, cached: false });
        // The probe is still the one in flight; once it settles, the next request reads its real result.
        release({ data: { data: [{ id: "org" }] } });
        await vi.waitFor(async () => {
          const retry = await fetch(url);
          expect(retry.status).toBe(200);
          expect(await retry.json()).toMatchObject({ connected: true });
        });
        expect(getDeskClient).toHaveBeenCalledTimes(1);
      } finally {
        await new Promise<void>((resolve) => quick.close(() => resolve()));
      }
    });

    it("does not claim connectivity for an empty organization response", async () => {
      getDeskClient.mockResolvedValueOnce({ get: vi.fn(async () => ({ data: { data: [] } })) });
      const response = await fetch(`${baseUrl}/api/zoho/desk/status`);
      expect(response.status).toBe(503);
      expect(await response.json()).toMatchObject({ connected: false });
    });
    it("is connected when an authenticated Desk read succeeds", async () => {
      getDeskClient.mockResolvedValueOnce({ get: vi.fn(async () => ({ data: { data: [{ id: 641745124 }] } })) });

      const response = await fetch(`${baseUrl}/api/zoho/desk/status`);
      const body = (await response.json()) as Record<string, unknown>;

      expect(response.status).toBe(200);
      expect(body.configured).toBe(true);
      expect(body.connected).toBe(true);
    });

    it("names a refresh failure as auth_failed — the gap /api/zoho/status could never show", async () => {
      getDeskClient.mockRejectedValueOnce(new Error("Failed to refresh Zoho Desk access token"));

      const response = await fetch(`${baseUrl}/api/zoho/desk/status`);
      const body = (await response.json()) as Record<string, unknown>;

      expect(response.status).toBe(503);
      expect(body.configured).toBe(true);
      expect(body.connected).toBe(false);
      // A refused credential needs a new token, not a retry; say which.
      expect(body.reason).toBe("auth_failed");
      // Diagnostic, not a credential.
      expect(JSON.stringify(body)).not.toMatch(/token|secret/i);
    });

    it("reads a throttled or backing-off token manager as degraded, never auth_failed (#418)", async () => {
      getDeskClient.mockRejectedValueOnce(
        new ZohoAuthUnavailableError("Zoho Desk is temporarily unavailable: Zoho token endpoint: Access Denied", new Date()),
      );

      const response = await fetch(`${baseUrl}/api/zoho/desk/status`);
      const body = (await response.json()) as Record<string, unknown>;

      expect(response.status).toBe(503);
      expect(body).toMatchObject({ configured: true, connected: false, state: "degraded", reason: "unavailable" });
      expect(JSON.stringify(body)).not.toMatch(/Access Denied/);
    });

    it("reads a refused Desk credential as needs_reconnect", async () => {
      getDeskClient.mockRejectedValueOnce(
        new ZohoOAuthError({ message: "Zoho Desk needs to be reconnected", code: "invalid_refresh_token", product: "desk" }),
      );

      const body = (await (await fetch(`${baseUrl}/api/zoho/desk/status`)).json()) as Record<string, unknown>;
      expect(body).toMatchObject({ connected: false, state: "needs_reconnect", reason: "auth_failed" });
    });

    it("keeps a network failure as unavailable, distinct from a refused credential", async () => {
      getDeskClient.mockRejectedValueOnce(new Error("connect ECONNRESET 1.2.3.4:443"));

      const response = await fetch(`${baseUrl}/api/zoho/desk/status`);
      const body = (await response.json()) as Record<string, unknown>;

      expect(response.status).toBe(503);
      expect(body.connected).toBe(false);
      expect(body.reason).toBe("unavailable");
    });

    it("reports not configured without calling Zoho", async () => {
      isDeskConfigured.mockReturnValue(false);

      const response = await fetch(`${baseUrl}/api/zoho/desk/status`);
      const body = (await response.json()) as Record<string, unknown>;

      expect(response.status).toBe(503);
      expect(body.reason).toBe("not_configured");
      expect(getDeskClient).not.toHaveBeenCalled();
    });
  });
});
