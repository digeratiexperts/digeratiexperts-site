import cookieParser from "cookie-parser";
import express from "express";
import { createServer, type Server } from "http";
import jwt from "jsonwebtoken";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { HubAvailabilitySources } from "./storeHubAvailability";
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
  code: "TEST-ITEM-IN",
  siteSkus: ["DE-TEST-IN"],
  payableOnline: true,
  buyerState: "in_stock" as const,
  unitCostCents: 1500,
  quantityOnHand: 4,
  supplier: "ignored",
};

function sources(): HubAvailabilitySources {
  return {
    fetchPublic: async () => ({ version: 1, items: [PUBLIC_ITEM] }),
    fetchStaff: async () => ({ version: 1, items: [PUBLIC_ITEM] }),
    fetchFulfillment: async (orderId) => ({
      version: 1,
      orderId,
      state: "shipped",
      shipments: [{ carrier: "UPS", trackingNumber: "1ZTESTONLY" }],
    }),
    now: () => 1_000,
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

  it("returns buyer-safe items when the flag is on, without cost or a supplier", async () => {
    env.STORE_HUB_AVAILABILITY = "on";
    const res = await fetch(`${baseUrl}/api/store/availability`);
    expect(res.status).toBe(200);
    const body = (await res.json()) as { source: string; items: Array<Record<string, unknown>> };
    expect(body.source).toBe("hub");
    expect(body.items[0]?.buyerLabel).toBe("In stock");
    expect(JSON.stringify(body)).not.toMatch(/unitCostCents|quantityOnHand|supplier|pax8|ingram/i);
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
    const body = (await ok.json()) as { source: string; fulfillment: { state: string; label: string } };
    expect(body.source).toBe("hub");
    expect(body.fulfillment.state).toBe("shipped");
    expect(body.fulfillment.label).toBe("Shipped");
  });
});
