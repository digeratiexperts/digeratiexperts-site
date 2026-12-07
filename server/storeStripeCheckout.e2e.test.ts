import type { AddressInfo } from "node:net";
import type { Server } from "node:http";
import express from "express";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { storeProducts } from "../client/src/data/storeProducts";
import { readStoreCart, writeStoreCart } from "../client/src/lib/storeCart";
import { STORE_ORDER_AGREEMENTS } from "@shared/storeOrderAgreements";
import { hubPaidOrderSchema, verifyPaidOrderRequest } from "./integrations/hubPaidOrderContract";
import { handOffPaidOrder, orderAcceptancesAsAcknowledgements } from "./integrations/hubPaidOrderHandoff";
import { createMemoryPaidOrderOutboxRepo } from "./integrations/hubPaidOrderOutbox";
import { processPaidOrderOutbox } from "./integrations/hubPaidOrderWorker";
import { createStripeClient } from "./payments/stripeApi";
import { stripeSignatureHeader } from "./payments/stripeSignature";
import { resetStripeTaxRegistrationCache } from "./payments/stripeTax";
import { autoRenewConsentRequiredSkus } from "@shared/autoRenewContract";
import { isPhysicalFulfillmentProduct, isRecurringSubscriptionProduct } from "./secureStoreCheckout";
import { registerStoreStripeCheckout, registerStripeWebhook, type StripeCheckoutDeps } from "./storeStripeCheckout";
import { createMemoryStripeCheckoutRepo } from "./storeStripeRepo";

/*
 * End to end, in one process, with Stripe and the Hub replaced by local fakes:
 * cart -> tax quote -> order and hosted checkout -> signed webhook (bank
 * payment clearing, then cleared) -> paid-order outbox -> signed hand-off the
 * fake Hub verifies against the contract. Nothing leaves the machine.
 */

const WEBHOOK_SECRET = "whsec_e2e_only";
const HUB_SECRET = "hub-e2e-only";
const TAX_RATE = 0.0875; // fake Stripe's answer; the site never holds a rate

const product = storeProducts.find(
  (p) =>
    p.isCheckoutEnabled &&
    !p.isContractOnly &&
    (p.requiredClientType === "public" || p.requiredClientType === "comanaged") &&
    p.pricingType === "one_time" &&
    Number(p.basePrice) > 0 &&
    !isPhysicalFulfillmentProduct(p) &&
    !isRecurringSubscriptionProduct(p) &&
    autoRenewConsentRequiredSkus([{ sku: p.sku }]).length === 0 &&
    p.category !== "ucaas_subscriptions",
);

const env = {
  STORE_STRIPE_CHECKOUT: "on",
  STRIPE_SECRET_KEY: "sk_test_e2e",
  STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET,
  STRIPE_TAX_CODES_JSON: JSON.stringify(product ? { [product.category]: "txcd_20060017" } : {}),
  STORE_ACH_RECOMMENDED_FROM_CENTS: "100000",
  APP_URL: "https://site.test",
} as NodeJS.ProcessEnv;

const agreements = STORE_ORDER_AGREEMENTS.map((a) => ({ ...a, version: "2026.12-test", approvedBy: { by: "test", on: "2026-12-06" } }));

const stripeCalls: Array<{ path: string; body: string; headers: Record<string, string> }> = [];
const fakeStripe = (async (url: string, init: RequestInit) => {
  const path = new URL(url).pathname;
  const body = String(init.body ?? "");
  stripeCalls.push({ path, body: decodeURIComponent(body), headers: init.headers as Record<string, string> });
  const json = (status: number, value: unknown) => new Response(JSON.stringify(value), { status });
  if (path === "/v1/tax/registrations") return json(200, { data: [{ country: "US", status: "active" }] });
  if (path === "/v1/tax/calculations") {
    const params = new URLSearchParams(body);
    let subtotal = 0;
    for (const [k, v] of params) if (/^line_items\[\d+\]\[amount\]$/.test(k)) subtotal += Number(v);
    const tax = Math.round(subtotal * TAX_RATE);
    return json(200, { id: "taxcalc_e2e", tax_amount_exclusive: tax, amount_total: subtotal + tax, tax_breakdown: [] });
  }
  if (path === "/v1/customers") return json(200, { id: "cus_e2e" });
  if (path === "/v1/checkout/sessions") return json(200, { id: "cs_test_e2e", url: "https://checkout.stripe.com/c/pay/cs_test_e2e" });
  return json(404, { error: { message: "unexpected" } });
}) as unknown as typeof fetch;

const repo = createMemoryStripeCheckoutRepo();
const outbox = createMemoryPaidOrderOutboxRepo();
const hubReceived: Array<{ body: any; verified: boolean }> = [];
const paidCalls: string[] = [];

const fakeHub = (async (_url: string, init: RequestInit) => {
  const headers = init.headers as Record<string, string>;
  const body = String(init.body);
  const check = verifyPaidOrderRequest({
    headers: { timestamp: headers["X-DE-Timestamp"], signature: headers["X-DE-Signature"], idempotencyKey: headers["Idempotency-Key"] },
    body,
    secret: HUB_SECRET,
  });
  const parsed = hubPaidOrderSchema.safeParse(JSON.parse(body));
  hubReceived.push({ body: JSON.parse(body), verified: check.ok && parsed.success });
  if (!check.ok || !parsed.success) return new Response(JSON.stringify({ error: "rejected" }), { status: 400 });
  return new Response(JSON.stringify({ hubOrderId: "ord_1", status: "received" }), { status: 201 });
}) as unknown as typeof fetch;

const deps: StripeCheckoutDeps = {
  repo: async () => repo,
  env,
  stripe: createStripeClient({ env, fetchImpl: fakeStripe }),
  agreements,
  confirmationToken: (id) => `ct-${id}`,
  isValidConfirmationToken: (id, token) => token === `ct-${id}`,
  onPaid: async (orderId) => {
    paidCalls.push(orderId);
    const order = (await repo.getOrder(orderId))!;
    const payment = await repo.getPayment(orderId);
    await handOffPaidOrder(order, {
      repo: outbox,
      enabled: true,
      loadContext: async () => ({
        acknowledgements: [],
        hubAccountId: null,
        orderAcceptances: orderAcceptancesAsAcknowledgements(await repo.listAcceptances(orderId)),
        paymentReference: payment?.paymentId ?? null,
        selection: payment?.selection ?? null,
      }),
    });
  },
};

let server: Server;
let base = "";

beforeAll(async () => {
  resetStripeTaxRegistrationCache();
  const app = express();
  registerStripeWebhook(app, deps);
  app.use(express.json());
  registerStoreStripeCheckout(
    app,
    {
      auth: (req: any, _res, next) => {
        req.userId = "user-e2e";
        req.user = { id: "user-e2e", storeRole: "comanaged", clientId: "client-e2e" };
        next();
      },
      requireBuyer: (_req, _res, next) => next(),
    },
    deps,
  );
  await new Promise<void>((resolve) => {
    server = app.listen(0, "127.0.0.1", () => resolve());
  });
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

afterAll(() => new Promise<void>((resolve) => server.close(() => resolve())));

const billing = {
  name: "Test Buyer",
  email: "buyer@example.com",
  company: "Example Co",
  address: { line1: "1 Test St", city: "Chandler", state: "AZ", postalCode: "85225", country: "US" },
};

async function post(path: string, body: unknown, headers: Record<string, string> = {}) {
  const response = await fetch(`${base}${path}`, { method: "POST", headers: { "Content-Type": "application/json", ...headers }, body: JSON.stringify(body) });
  return { status: response.status, body: (await response.json()) as any };
}

async function webhook(event: unknown, secret = WEBHOOK_SECRET) {
  const payload = JSON.stringify(event);
  const response = await fetch(`${base}/api/webhooks/stripe`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "Stripe-Signature": stripeSignatureHeader(payload, secret, Math.floor(Date.now() / 1000)) },
    body: payload,
  });
  return { status: response.status, body: (await response.json()) as any };
}

describe("store checkout end to end (test mode, fakes for Stripe and the Hub)", () => {
  it("has a catalog item that can be sold online in this test", () => {
    expect(product, "no one-time, non-hardware, checkout-enabled product in the catalog").toBeTruthy();
  });

  let orderId = "";
  let lineItems: unknown[] = [];

  it("guide cart -> quote with Stripe Tax", async () => {
    const storage = new Map<string, string>();
    const mem = { getItem: (k: string) => storage.get(k) ?? null, setItem: (k: string, v: string) => void storage.set(k, v), removeItem: (k: string) => void storage.delete(k) };
    writeStoreCart([{ productId: product!.id, sku: product!.sku, quantity: 2 }], { path: "standalone", kit: null }, mem);
    lineItems = readStoreCart(mem)!.lines;

    const quote = await post("/api/store/checkout/stripe/quote", { lineItems, billing });
    expect(quote.status).toBe(200);
    const subtotal = Math.round(Number(product!.basePrice) * 100) * 2;
    expect(quote.body.subtotalCents).toBe(subtotal);
    expect(quote.body.taxCents).toBe(Math.round(subtotal * TAX_RATE));
    expect(quote.body.totalCents).toBe(subtotal + Math.round(subtotal * TAX_RATE));
    expect(quote.body.agreements.map((a: any) => a.key)).toEqual(["store-terms-of-sale", "store-return-and-refund"]);
  });

  it("refuses to place the order until every document is accepted", async () => {
    const refused = await post("/api/store/checkout/stripe", { lineItems, billing, paymentMethod: "ach", acceptances: [] });
    expect(refused.status).toBe(400);
    expect(refused.body.code).toBe("AGREEMENTS_REQUIRED");
    expect(repo.orders.size).toBe(0);
  });

  it("places the order and opens hosted checkout for a bank payment", async () => {
    stripeCalls.length = 0;
    const acceptances = agreements.filter((a) => a.appliesTo === "every_order").map((a) => ({ key: a.key, version: a.version }));
    const placed = await post(
      "/api/store/checkout/stripe",
      { lineItems, billing, paymentMethod: "ach", acceptances, selection: { path: "standalone", kit: null } },
      { "User-Agent": "e2e-agent" },
    );
    expect(placed.status).toBe(200);
    expect(placed.body.url).toBe("https://checkout.stripe.com/c/pay/cs_test_e2e");
    orderId = placed.body.orderId;

    const order = await repo.getOrder(orderId);
    expect(order).toMatchObject({ status: "awaiting_payment", paymentMethod: "stripe" });
    expect((await repo.getPayment(orderId))?.sessionId).toBe("cs_test_e2e");
    const recorded = await repo.listAcceptances(orderId);
    expect(recorded.map((a) => a.agreementKey).sort()).toEqual(["store-return-and-refund", "store-terms-of-sale"]);
    expect(recorded[0].userAgent).toBe("e2e-agent");

    const session = stripeCalls.find((c) => c.path === "/v1/checkout/sessions")!;
    expect(session.body).toContain("payment_method_types[0]=us_bank_account");
    expect(session.body).toContain("automatic_tax[enabled]=true");
    expect(session.body).toContain("line_items[0][price_data][product_data][tax_code]=txcd_20060017");
    expect(session.body).toContain(`client_reference_id=${orderId}`);
    expect(session.headers["Idempotency-Key"]).toBe(`de-store-session-${orderId}`);
  });

  const sessionObject = (overrides: Record<string, unknown> = {}) => {
    const subtotal = Math.round(Number(product!.basePrice) * 100) * 2;
    const tax = Math.round(subtotal * TAX_RATE);
    return {
      id: "cs_test_e2e",
      object: "checkout.session",
      client_reference_id: orderId,
      currency: "usd",
      amount_subtotal: subtotal,
      amount_total: subtotal + tax,
      total_details: { amount_tax: tax },
      payment_intent: "pi_test_e2e",
      payment_status: "paid",
      metadata: { orderId },
      ...overrides,
    };
  };

  it("rejects an unsigned or forged webhook", async () => {
    const forged = await webhook({ id: "evt_forged", type: "checkout.session.async_payment_succeeded", data: { object: sessionObject() } }, "whsec_wrong");
    expect(forged.status).toBe(400);
    expect((await repo.getOrder(orderId))?.status).toBe("awaiting_payment");
  });

  it("does not accept a payment whose amount does not match the order", async () => {
    const result = await webhook({ id: "evt_bad_amount", type: "checkout.session.async_payment_succeeded", data: { object: sessionObject({ amount_subtotal: 1 }) } });
    expect(result.status).toBe(200);
    expect((await repo.getOrder(orderId))?.status).toBe("awaiting_payment");
    expect(paidCalls).toHaveLength(0);
  });

  it("keeps a bank payment unpaid until it clears", async () => {
    const result = await webhook({ id: "evt_completed", type: "checkout.session.completed", data: { object: sessionObject({ payment_status: "unpaid" }) } });
    expect(result.status).toBe(200);
    const order = await repo.getOrder(orderId);
    expect(order?.status).toBe("awaiting_payment");
    expect(order?.notes).toContain("Bank payment submitted");
    const view = await fetch(`${base}/api/store/checkout/stripe/orders/${orderId}?ct=ct-${orderId}`).then((r) => r.json());
    expect(view.stage).toBe("payment_clearing");
  });

  it("marks the order paid once, then hands it to the Hub through the outbox", async () => {
    const event = { id: "evt_cleared", type: "checkout.session.async_payment_succeeded", data: { object: sessionObject() } };
    expect((await webhook(event)).status).toBe(200);
    expect((await webhook(event)).body.duplicate).toBe(true);
    expect((await webhook({ ...event, id: "evt_cleared_again" })).status).toBe(200);
    expect(paidCalls).toEqual([orderId]);

    const order = await repo.getOrder(orderId);
    expect(order?.status).toBe("paid");
    expect((await repo.getPayment(orderId))?.paymentId).toBe("pi_test_e2e");
    expect((await outbox.get(orderId))?.status).toBe("pending");

    const result = await processPaidOrderOutbox({
      repo: outbox,
      enabled: true,
      clientDeps: { fetchImpl: fakeHub, resolveOrigin: async () => "https://hub.test", resolveSecret: () => HUB_SECRET },
    });
    expect(result.delivered).toBe(1);
    expect(hubReceived).toHaveLength(1);
    expect(hubReceived[0].verified).toBe(true);
    const sent = hubReceived[0].body;
    expect(sent.order).toMatchObject({ id: orderId, payment: { processor: "stripe", reference: "pi_test_e2e" } });
    expect(sent.totals.taxCents).toBe(Math.round(Math.round(Number(product!.basePrice) * 100) * 2 * TAX_RATE));
    expect(sent.selection).toEqual({ path: "standalone", kit: null });
    expect(sent.acknowledgements.map((a: any) => [a.agreementKey, a.scope])).toEqual(
      expect.arrayContaining([["store-terms-of-sale", "order"], ["store-return-and-refund", "order"]]),
    );
    expect((await outbox.get(orderId))?.status).toBe("delivered");
  });

  it("will not release a Stripe order to the Hub with no recorded acceptances", async () => {
    const created = await repo.createOrder(
      {
        orderNumber: "ORD-NOACK",
        userId: null,
        clientId: null,
        lineItems: [{ sku: product!.sku, name: product!.name, quantity: 1, unitPrice: 1, total: 1, pricingType: "one_time" }],
        subtotal: "1.00",
        tax: "0.00",
        total: "1.00",
        billingEmail: "buyer@example.com",
        billingName: "Test Buyer",
        billingCompany: null,
        billingAddress: { line1: "1 Test St", city: "Chandler", state: "AZ", postalCode: "85225" },
        notes: null,
      },
      { processor: "stripe", taxCalculationId: null, shipToAddress: null, selection: null },
    );
    const paid = { ...created, status: "paid", paidAt: new Date() } as any;
    const result = await handOffPaidOrder(paid, {
      repo: outbox,
      enabled: true,
      loadContext: async () => ({ acknowledgements: [], hubAccountId: null, orderAcceptances: [] }),
    });
    expect(result.state).toBe("failed");
  });

  it("is off unless the flag is on", async () => {
    const off = express();
    off.use(express.json());
    registerStoreStripeCheckout(
      off,
      { auth: (_q, _s, n) => n(), requireBuyer: (_q, _s, n) => n() },
      { ...deps, env: { ...env, STORE_STRIPE_CHECKOUT: "" } },
    );
    const srv = await new Promise<Server>((resolve) => {
      const s = off.listen(0, "127.0.0.1", () => resolve(s));
    });
    const url = `http://127.0.0.1:${(srv.address() as AddressInfo).port}`;
    const config = await fetch(`${url}/api/store/checkout/stripe/config`).then((r) => r.json());
    expect(config.enabled).toBe(false);
    const quote = await fetch(`${url}/api/store/checkout/stripe/quote`, { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
    expect(quote.status).toBe(404);
    await new Promise<void>((resolve) => srv.close(() => resolve()));
  });
});
