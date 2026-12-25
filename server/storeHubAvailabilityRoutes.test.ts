import cookieParser from "cookie-parser";
import express from "express";
import { createServer, type Server } from "http";
import jwt from "jsonwebtoken";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { HubAvailabilitySources, HubGetResult } from "./storeHubAvailability";
import { resetHubAvailabilityCache } from "./storeHubAvailability";

process.env.JWT_SECRET = process.env.JWT_SECRET || "test-secret-hub-availability-routes";

vi.mock("./portalAuthStore", async () => {
  const actual = await vi.importActual<typeof import("./portalAuthStore")>("./portalAuthStore");
  return { ...actual, getUser: vi.fn() };
});

vi.mock("./portalOrg", async () => {
  const actual = await vi.importActual<typeof import("./portalOrg")>("./portalOrg");
  return { ...actual, findUserById: vi.fn() };
});

const PUBLIC_ITEM = {
  code: "DE-LAP-001",
  siteSkus: ["DE-TEST-IN"],
  payableOnline: true,
  buyerState: "in_stock" as const,
  shipsInDays: null,
  unitCostCents: 1500,
  quantityOnHand: 4,
  supplier: "ignored",
};

let publicResult: HubGetResult | Record<string, unknown> | null = { version: 1, publishedAt: "2026-12-07T16:00:00.000Z", items: [PUBLIC_ITEM] };
let staffResult: HubGetResult | Record<string, unknown> | null = { version: 1, publishedAt: "2026-12-07T16:00:00.000Z", items: [PUBLIC_ITEM] };
let fulfillmentResult: HubGetResult | Record<string, unknown> | null | "echo" = "echo";

function sources(): HubAvailabilitySources {
  return {
    fetchPublic: async () => publicResult,
    fetchStaff: async () => staffResult,
    fetchFulfillment: async (orderId) =>
      fulfillmentResult === "echo"
        ? {
            version: 1,
            orderId,
            state: "shipped",
            updatedAt: "2026-12-07T18:00:00.000Z",
            shipments: [{ carrier: "UPS", trackingNumber: "1ZTESTONLY", shippedAt: "2026-12-07T18:00:00.000Z" }],
          }
        : fulfillmentResult,
  };
}

describe("hub availability routes", () => {
  let server: Server;
  let baseUrl = "";
  let getUser: ReturnType<typeof vi.fn>;
  const env: NodeJS.ProcessEnv = { ...process.env, STORE_HUB_AVAILABILITY: "" };

  beforeAll(async () => {
    const { registerHubAvailabilityRoutes } = await import("./storeHubAvailabilityRoutes");
    const { getUser: mockedGetUser } = await import("./portalAuthStore");
    getUser = mockedGetUser as ReturnType<typeof vi.fn>;

    const app = express();
    app.use(cookieParser());
    registerHubAvailabilityRoutes(app, {
      env,
      sources: sources(),
      findOrder: async (id) => (id === "ord_test_1" ? { id: "ord_test_1", userId: "user-1", clientId: "c-1" } : null),
    });
    server = createServer(app);
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", () => resolve()));
    const addr = server.address();
    if (!addr || typeof addr === "string") throw new Error("no address");
    baseUrl = `http://127.0.0.1:${addr.port}`;
  });

  afterAll(async () => {
    await new Promise<void>((resolve, reject) => server.close((err) => (err ? reject(err) : resolve())));
  });

  beforeEach(() => {
    resetHubAvailabilityCache();
    env.STORE_HUB_AVAILABILITY = "";
    publicResult = { version: 1, publishedAt: "2026-12-07T16:00:00.000Z", items: [PUBLIC_ITEM] };
    staffResult = { version: 1, publishedAt: "2026-12-07T16:00:00.000Z", items: [PUBLIC_ITEM] };
    fulfillmentResult = "echo";
    getUser.mockReset();
  });

  it("answers 404 on every new route while the flag is off", async () => {
    const publicRes = await fetch(`${baseUrl}/api/store/availability`);
    const staffRes = await fetch(`${baseUrl}/api/internal/warehouse/availability`);
    const fulfillRes = await fetch(`${baseUrl}/api/store/orders/ord_test_1/fulfillment`);
    expect(publicRes.status).toBe(404);
    expect(staffRes.status).toBe(404);
    expect(fulfillRes.status).toBe(404);
  });

  it("returns buyer-safe items when the flag is on, without cost or a supplier, and does not cache", async () => {
    env.STORE_HUB_AVAILABILITY = "on";
    const res = await fetch(`${baseUrl}/api/store/availability`);
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe("no-store");
    const body = (await res.json()) as { source: string; items: Array<Record<string, unknown>> };
    expect(body.source).toBe("hub");
    expect(body.items[0]?.buyerLabel).toBe("In stock");
    expect(body.items[0]?.shipsInDays).toBeNull();
    expect(JSON.stringify(body)).not.toMatch(/unitCostCents|quantityOnHand|supplier|pax8|ingram/i);
  });

  it("falls back to quote_only for a SKU when the Hub feed answers 404, and does not invent payableOnline", async () => {
    env.STORE_HUB_AVAILABILITY = "on";
    publicResult = { ok: false, unavailable: true };
    const res = await fetch(`${baseUrl}/api/store/availability/DE-TEST-IN`);
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe("no-store");
    const body = (await res.json()) as { source: string; feedStatus: string; item: { buyerState: string; payableOnline: boolean; buyerLabel: string } };
    expect(body.source).toBe("none");
    expect(body.feedStatus).toBe("unavailable");
    expect(body.item.buyerState).toBe("quote_only");
    expect(body.item.payableOnline).toBe(false);
    expect(body.item.buyerLabel).toBe("Available by quote");
  });

  it("hides the staff feed from an anonymous caller", async () => {
    env.STORE_HUB_AVAILABILITY = "on";
    const res = await fetch(`${baseUrl}/api/internal/warehouse/availability`);
    expect(res.status).toBe(404);
    expect(res.headers.get("location")).toBeNull();
  });

  it("requires proof of the order before returning fulfillment", async () => {
    env.STORE_HUB_AVAILABILITY = "on";
    const denied = await fetch(`${baseUrl}/api/store/orders/ord_test_1/fulfillment`);
    expect(denied.status).toBe(401);
    const token = jwt.sign({ userId: "user-1", role: "client" }, process.env.JWT_SECRET as string, { expiresIn: "1h" });
    const ok = await fetch(`${baseUrl}/api/store/orders/ord_test_1/fulfillment`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(ok.status).toBe(200);
    expect(ok.headers.get("cache-control")).toBe("no-store");
    const body = (await ok.json()) as { source: string; fulfillment: { state: string; label: string } };
    expect(body.source).toBe("hub");
    expect(body.fulfillment.state).toBe("shipped");
    expect(body.fulfillment.label).toBe("Shipped");
  });

  it("returns no fulfillment block when the Hub has no record for the order", async () => {
    env.STORE_HUB_AVAILABILITY = "on";
    fulfillmentResult = { ok: false, unavailable: true };
    const token = jwt.sign({ userId: "user-1", role: "client" }, process.env.JWT_SECRET as string, { expiresIn: "1h" });
    const res = await fetch(`${baseUrl}/api/store/orders/ord_test_1/fulfillment`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(res.status).toBe(200);
    const body = (await res.json()) as { source: string; fulfillment: null };
    expect(body.source).toBe("none");
    expect(body.fulfillment).toBeNull();
  });
});
