import express from "express";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { registerSecureZohoStoreCheckout } from "./secureStoreCheckout";

const f = vi.hoisted(() => ({
  pricing: vi.fn(async () => []),
  tax: vi.fn(async () => ({ ok: true, tax: "0.00", total: "149.00", source: "fixture" })),
  save: vi.fn((values: Record<string, unknown>) => ({ returning: async () => [{ ...values, id: "fixture-order" }] })),
  pay: vi.fn(async () => ({ payment_session_id: "fixture-session", url: "https://example.invalid/payment" })),
}));
vi.mock("./storeClientPricing", async (original) => ({
  ...await original<typeof import("./storeClientPricing")>(), resolveClientPricingRows: f.pricing,
}));
vi.mock("./services/salesTax", async (original) => ({
  ...await original<typeof import("./services/salesTax")>(), quotePayNowSalesTax: f.tax,
}));
vi.mock("./services/orderFulfillment", () => ({ startOrderFulfillmentReconciliation() {} }));
vi.mock("./integrations/enqueueStoreOrder", () => ({ enqueueStoreOrderCreated() {} }));
vi.mock("./zohoPayments", () => ({ zohoPayments: { isConfigured: () => true, createPaymentSession: f.pay } }));
vi.mock("./db", () => ({
  dbReady: true, initPromise: Promise.resolve(),
  db: { insert: () => ({ values: f.save }), update: () => ({ set: () => ({ where: async () => {} }) }) },
}));
vi.mock("./middleware/rateLimiter", () => ({ paymentRateLimiter: (_req: unknown, _res: unknown, next: () => void) => next() }));

const address = { line1: "1 Example Way", city: "Phoenix", state: "AZ", postalCode: "85004", country: "US" };
let server: Server;
let url: string;

async function pay(billingAddress: unknown, role = "comanaged") {
  const response = await fetch(url, {
    method: "POST", headers: { "content-type": "application/json", "x-fixture-role": role },
    body: JSON.stringify({
      billing: { name: "Fixture Buyer", email: "buyer@example.invalid", address: billingAddress },
      lineItems: [{ productId: "prod-075", sku: "DE-DIG-TPL-POLICY-CORE-OT", quantity: 1 }],
    }),
  });
  return { status: response.status, body: await response.json() };
}

function expectNoSideEffects() {
  expect(f.pricing).not.toHaveBeenCalled();
  expect(f.tax).not.toHaveBeenCalled();
  expect(f.save).not.toHaveBeenCalled();
  expect(f.pay).not.toHaveBeenCalled();
}

describe("signed-in checkout billing territory", () => {
  beforeAll(async () => {
    const app = express();
    app.use(express.json());
    registerSecureZohoStoreCheckout(app, (req, _res, next) => {
      req.userId = "fixture-buyer";
      req.user = { storeRole: req.get("x-fixture-role") === "admin" ? "admin" : "comanaged" };
      next();
    }, () => (_req, _res, next) => next());
    await new Promise<void>((resolve) => { server = app.listen(0, "127.0.0.1", resolve); });
    url = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api/store/checkout/zoho`;
  });
  afterAll(async () => { await new Promise<void>((resolve) => server.close(() => resolve())); });
  afterEach(() => { vi.unstubAllEnvs(); vi.clearAllMocks(); });

  it.each([undefined, {}, { ...address, country: undefined }, { ...address, country: "CA" }, { ...address, country: "USA" }])(
    "holds addresses without a supported country", async (input) => {
      const result = await pay(input);
      expect(result).toMatchObject({ status: 409, body: { code: "country_not_served", paymentAttempted: false } });
      expectNoSideEffects();
    },
  );
  it.each([{ ...address, state: "ON" }, { ...address, state: "AZX" }, { ...address, postalCode: "" }])(
    "requires a complete US billing address before invoking integrations", async (input) => {
      expect(await pay(input)).toMatchObject({ status: 400, body: { code: "BILLING_ADDRESS_REQUIRED" } });
      expectNoSideEffects();
    },
  );
  it.each([["deny", "AZ"], ["allow", "CA"]])("respects the configured %s list for admin users", async (mode, states) => {
    vi.stubEnv("DE_STORE_STATE_BLOCKLIST_ENABLED", "1");
    vi.stubEnv("DE_STORE_STATE_LIST_MODE", mode);
    vi.stubEnv("DE_STORE_EXCLUDED_STATES", states);
    expect(await pay(address, "admin")).toMatchObject({
      status: 409, body: { code: "state_not_served", blockedRegions: ["AZ"], paymentAttempted: false },
    });
    expectNoSideEffects();
  });
  it("saves the verified buyer country for an eligible US order", async () => {
    vi.stubEnv("DE_STORE_STATE_BLOCKLIST_ENABLED", "1");
    vi.stubEnv("DE_STORE_STATE_LIST_MODE", "allow");
    vi.stubEnv("DE_STORE_EXCLUDED_STATES", "AZ");
    expect(await pay({ ...address, country: " us ", state: "az" })).toMatchObject({ status: 200, body: { orderId: "fixture-order" } });
    expect(f.tax).toHaveBeenCalledOnce();
    expect(f.save).toHaveBeenCalledWith(expect.objectContaining({ billingAddress: address }));
    expect(f.pay).toHaveBeenCalledOnce();
  });
});
