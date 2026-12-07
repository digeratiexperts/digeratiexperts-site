import type { AddressInfo } from "node:net";
import type { Server } from "node:http";
import express from "express";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { storeProducts } from "../client/src/data/storeProducts";
import { readStoreCart, writeStoreCart } from "../client/src/lib/storeCart";
import { STORE_ORDER_AGREEMENTS } from "@shared/storeOrderAgreements";
import { CANONICAL_CSRA_STORE_SKU } from "@shared/canonicalCsra";
import { parseHubStoreCatalog, SITE_TO_HUB_ITEMS } from "@shared/storeHubCatalog";
import { hubPaidOrderSchema, verifyPaidOrderRequest } from "./integrations/hubPaidOrderContract";
import { handOffPaidOrder, orderAcceptancesAsAcknowledgements } from "./integrations/hubPaidOrderHandoff";
import { createMemoryPaidOrderOutboxRepo } from "./integrations/hubPaidOrderOutbox";
import { processPaidOrderOutbox } from "./integrations/hubPaidOrderWorker";
import type { ShippingQuoteInput, ShippingQuoteResult } from "./integrations/hubShippingQuote";
import type { HubTaxQuoteInput, TaxQuoteResult } from "./integrations/hubTaxQuote";
import { TAX_QUOTE_ON_HOLD, TAX_QUOTE_ON_HOLD_COPY } from "./integrations/hubTaxQuote";
import { STORE_STATE_NOT_SERVED_MESSAGE } from "@shared/storeStateBlocklist";
import { createStripeClient } from "./payments/stripeApi";
import { stripeSignatureHeader } from "./payments/stripeSignature";
import { resetStripeTaxRegistrationCache } from "./payments/stripeTax";
import { registerStoreStripeCheckout, registerStripeWebhook, type StripeCheckoutDeps } from "./storeStripeCheckout";
import { createMemoryStripeCheckoutRepo } from "./storeStripeRepo";

/*
 * End to end, in one process, with Stripe and the Hub replaced by local fakes:
 * guide cart -> Hub catalog price and tax code -> (hardware: Hub shipping quote)
 * -> tax quote -> order and hosted checkout -> signed webhook (bank payment
 * clearing, then cleared) -> paid-order outbox -> signed hand-off the fake Hub
 * verifies against the contract. Nothing leaves the machine.
 */

const WEBHOOK_SECRET = "whsec_e2e_only";
const HUB_SECRET = "hub-e2e-only";
const TAX_RATE = 0.0875; // fake Stripe's answer; the site never holds a rate

const SERVICE_SKU = CANONICAL_CSRA_STORE_SKU;
const FIREWALL_SKU = "DE-HW-NET-FW-SMB-OT";
const LAPTOP_SKU = "DE-HW-ENDPOINT-LT-BASE-OT";
const bySku = (sku: string) => storeProducts.find((p) => p.sku === sku)!;
const service = bySku(SERVICE_SKU);
const firewall = bySku(FIREWALL_SKU);
const laptop = bySku(LAPTOP_SKU);

// Hub prices on purpose differ from the site's list, to show the Hub's price is the one charged.
const HUB_SERVICE_CENTS = 240_000;
const HUB_FIREWALL_CENTS = 65_000;
const HUB_LAPTOP_CENTS = 110_000;
const SERVICE_TAX_CODE = "txcd_20060017";
const HARDWARE_TAX_CODE = "txcd_99999999";

function hubItem(code: string, over: Record<string, unknown> = {}) {
  return {
    code,
    name: code,
    category: "x",
    billing: "one_time",
    unitPriceCents: 1000,
    priceListed: true,
    taxCode: HARDWARE_TAX_CODE,
    payableOnline: true,
    ...over,
  };
}
let catalogItems: unknown[] = [];
const resetCatalog = () => {
  catalogItems = [
    hubItem(SITE_TO_HUB_ITEMS[SERVICE_SKU].code, { unitPriceCents: HUB_SERVICE_CENTS, taxCode: SERVICE_TAX_CODE }),
    hubItem(SITE_TO_HUB_ITEMS[FIREWALL_SKU].code, { unitPriceCents: HUB_FIREWALL_CENTS }),
    // The laptop shares the Hub's hardware resale code with other items; it is priced here for the test.
    hubItem(SITE_TO_HUB_ITEMS[LAPTOP_SKU].code, { unitPriceCents: HUB_LAPTOP_CENTS }),
  ];
};
resetCatalog();
let catalogAvailable = true;

const env = {
  STORE_STRIPE_CHECKOUT: "on",
  DE_STORE_STATE_BLOCKLIST_ENABLED: "on",
  DE_STORE_STATE_BLOCKLIST: "CA,NY,MA,HI",
  STRIPE_SECRET_KEY: "sk_test_e2e",
  STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET,
  STRIPE_SHIPPING_TAX_CODE: "txcd_92010001",
  STRIPE_FEE_TAX_CODE: "txcd_00000000",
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
    let subtotal = Number(params.get("shipping_cost[amount]") ?? 0);
    for (const [k, v] of params) if (/^line_items\[\d+\]\[amount\]$/.test(k)) subtotal += Number(v);
    const tax = Math.round(subtotal * TAX_RATE);
    return json(200, { id: "taxcalc_e2e", tax_amount_exclusive: tax, amount_total: subtotal + tax, tax_breakdown: [] });
  }
  if (path === "/v1/customers") return json(200, { id: "cus_e2e" });
  if (path === "/v1/checkout/sessions") return json(200, { id: "cs_test_e2e", url: "https://checkout.stripe.com/c/pay/cs_test_e2e" });
  return json(404, { error: { message: "unexpected" } });
}) as unknown as typeof fetch;

/* The Hub's shipping quote, as the Hub would answer it (the contract in its docs). */
const HUB_BLOCK_MESSAGE = "We do not ship to Hawaii right now.";
let shippingMode: "ok" | "blocked" | "hold" | "down" = "ok";
let taxQuoteMode: "ok" | "hold" = "ok";
const shippingRequests: ShippingQuoteInput[] = [];
const fakeShippingQuote = async (input: ShippingQuoteInput): Promise<ShippingQuoteResult> => {
  shippingRequests.push(input);
  if (shippingMode === "blocked") {
    return { ok: false, status: 409, code: "STATE_NOT_SERVED", message: HUB_BLOCK_MESSAGE, blockedRegions: ["HI"] };
  }
  if (shippingMode === "down") {
    return { ok: false, status: 503, code: "SHIPPING_QUOTE_UNAVAILABLE", message: "Shipping and fees cannot be quoted right now, so nothing was charged. Request a quote instead." };
  }
  const ground = { key: "ground", label: "Ground", amountCents: 1500, transitDays: "3-5" };
  const colorado = input.shipTo.state === "CO";
  const california = input.shipTo.state === "CA";
  const fees = colorado
    ? [{ lineId: "fee:co_retail_delivery_fee", kind: "co_retail_delivery_fee", region: "CO", label: "Retail delivery fees", status: "charged", amountCents: 31, quantity: 1 }]
    : california
      ? [{ lineId: "fee:ca_battery_fee", kind: "ca_battery_fee", region: "CA", label: "California battery fee", status: "charged", amountCents: 100, quantity: 1 }]
      : [];
  const feeCents = fees.reduce((s, f) => s + f.amountCents, 0);
  const hold = shippingMode === "hold";
  return {
    ok: true,
    quote: {
      quoteId: "shq_e2e",
      expiresAt: "2026-12-07T18:00:00.000Z",
      methods: hold ? [] : [ground],
      selected: hold ? null : ground,
      fees,
      shippingCents: hold ? 0 : 1500,
      feeCents,
      totalCents: (hold ? 0 : 1500) + feeCents,
      payable: !hold,
      holds: hold ? ["shipping_rates_unset"] : [],
    },
  };
};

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
  hubCatalog: async () =>
    catalogAvailable ? parseHubStoreCatalog({ version: 2, source: "hub", publishedAt: "2026-12-07T17:00:00.000Z", tiers: [], items: catalogItems }) : null,
  shippingQuote: fakeShippingQuote,
  taxQuote: async (input: HubTaxQuoteInput): Promise<TaxQuoteResult> => {
    if (taxQuoteMode === "hold") {
      return {
        ok: false,
        status: 409,
        code: TAX_QUOTE_ON_HOLD,
        message: TAX_QUOTE_ON_HOLD_COPY,
        holds: ["tax_code_pending:AZ:hardware"],
      };
    }
    const subtotal = input.lines.reduce((sum, line) => sum + line.amountCents, 0);
    const taxCents = 700;
    return {
      ok: true,
      quote: {
        quoteId: "taxq_e2e",
        expiresAt: "2026-12-07T18:00:00.000Z",
        subtotalCents: subtotal,
        taxCents,
        feeCents: 0,
        totalCents: subtotal + taxCents,
        payable: true,
        breakdown: [{ jurisdiction: "AZ", taxCents, reason: null }],
        fees: [],
      },
    };
  },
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
        shipTo: payment?.shipToAddress ?? null,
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
const shipToColorado = { line1: "1 Main St", city: "Denver", state: "CO", postalCode: "80202", country: "US" };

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

const memStorage = () => {
  const storage = new Map<string, string>();
  return { getItem: (k: string) => storage.get(k) ?? null, setItem: (k: string, v: string) => void storage.set(k, v), removeItem: (k: string) => void storage.delete(k) };
};
const accept = (filter: (a: (typeof agreements)[number]) => boolean = () => true) =>
  agreements.filter(filter).map((a) => ({ key: a.key, version: a.version }));

describe("store checkout end to end (test mode, fakes for Stripe and the Hub)", () => {
  it("sells an item the Hub marks payable", () => {
    expect(service.sku).toBe(SERVICE_SKU);
  });

  let orderId = "";
  let lineItems: unknown[] = [];
  const subtotal = HUB_SERVICE_CENTS * 2;

  it("guide cart -> quote at the Hub's price, with Stripe Tax", async () => {
    const mem = memStorage();
    writeStoreCart([{ productId: service.id, sku: service.sku, quantity: 2 }], { path: "standalone", kit: null }, mem);
    lineItems = readStoreCart(mem)!.lines;

    const quote = await post("/api/store/checkout/stripe/quote", { lineItems, billing });
    expect(quote.status).toBe(200);
    expect(quote.body.subtotalCents).toBe(subtotal);
    expect(quote.body.taxCents).toBe(Math.round(subtotal * TAX_RATE));
    expect(quote.body.totalCents).toBe(subtotal + Math.round(subtotal * TAX_RATE));
    expect(quote.body.requiresShipping).toBe(false);
    expect(quote.body.agreements.map((a: any) => a.key)).toEqual(["store-terms-of-sale", "store-return-and-refund"]);
  });

  it("does not charge for an item the Hub does not mark payable, and quotes it instead", async () => {
    catalogItems = [hubItem(SITE_TO_HUB_ITEMS[SERVICE_SKU].code, { unitPriceCents: HUB_SERVICE_CENTS, taxCode: SERVICE_TAX_CODE, payableOnline: false })];
    const quote = await post("/api/store/checkout/stripe/quote", { lineItems, billing });
    expect(quote.status).toBe(409);
    expect(quote.body).toMatchObject({ code: "NOT_PAYABLE_ONLINE", quoteRequired: true, skus: [SERVICE_SKU] });
    resetCatalog();
  });

  it("is paused, not guessed, when the Hub catalog cannot be read", async () => {
    catalogAvailable = false;
    const quote = await post("/api/store/checkout/stripe/quote", { lineItems, billing });
    expect(quote.status).toBe(503);
    expect(quote.body.code).toBe("CATALOG_UNAVAILABLE");
    catalogAvailable = true;
  });

  it("refuses to place the order until every document is accepted", async () => {
    const refused = await post("/api/store/checkout/stripe", { lineItems, billing, paymentMethod: "ach", acceptances: [] });
    expect(refused.status).toBe(400);
    expect(refused.body.code).toBe("AGREEMENTS_REQUIRED");
    expect(repo.orders.size).toBe(0);
  });

  it("places the order and opens hosted checkout for a bank payment, using the Hub's tax code", async () => {
    stripeCalls.length = 0;
    const placed = await post(
      "/api/store/checkout/stripe",
      { lineItems, billing, paymentMethod: "ach", acceptances: accept((a) => a.appliesTo === "every_order"), selection: { path: "standalone", kit: null } },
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
    expect(session.body).toContain(`line_items[0][price_data][product_data][tax_code]=${SERVICE_TAX_CODE}`);
    expect(session.body).toContain(`line_items[0][price_data][unit_amount]=${HUB_SERVICE_CENTS}`);
    expect(session.body).toContain(`client_reference_id=${orderId}`);
    expect(session.body).not.toContain("shipping_options");
    expect(session.headers["Idempotency-Key"]).toBe(`de-store-session-${orderId}`);
  });

  const sessionObject = (overrides: Record<string, unknown> = {}) => {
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

  it("does not accept a payment with no PaymentIntent id", async () => {
    const result = await webhook({ id: "evt_no_pi", type: "checkout.session.async_payment_succeeded", data: { object: sessionObject({ payment_intent: null }) } });
    expect(result.status).toBe(200);
    expect((await repo.getOrder(orderId))?.status).toBe("awaiting_payment");
    expect((await repo.getOrder(orderId))?.notes).toContain("payment_intent_missing");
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

  it("marks the order paid once, then hands it to the Hub with the PaymentIntent and the order-scope acknowledgements", async () => {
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
    expect(sent.totals.taxCents).toBe(Math.round(subtotal * TAX_RATE));
    expect(sent.selection).toEqual({ path: "standalone", kit: null });
    expect(sent.acknowledgements.map((a: any) => [a.agreementKey, a.scope]).sort()).toEqual([
      ["store-return-and-refund", "order"],
      ["store-terms-of-sale", "order"],
    ]);
    expect(sent.lineItems.every((l: any) => l.fulfillment === "none")).toBe(true);
    expect((await outbox.get(orderId))?.status).toBe("delivered");
  });

  it("will not release a Stripe order to the Hub with no recorded acceptances or no PaymentIntent", async () => {
    const make = async (number: string) =>
      repo.createOrder(
        {
          orderNumber: number,
          userId: null,
          clientId: null,
          lineItems: [{ sku: service.sku, name: service.name, quantity: 1, unitPrice: 1, total: 1, pricingType: "one_time" }],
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
    const noAck = { ...(await make("ORD-NOACK")), status: "paid", paidAt: new Date() } as any;
    expect(
      (await handOffPaidOrder(noAck, { repo: outbox, enabled: true, loadContext: async () => ({ acknowledgements: [], hubAccountId: null, orderAcceptances: [], paymentReference: "pi_x1" }) })).state,
    ).toBe("failed");

    const noPi = { ...(await make("ORD-NOPI")), status: "paid", paidAt: new Date() } as any;
    const acks = orderAcceptancesAsAcknowledgements(
      accept((a) => a.appliesTo === "every_order").map((a, i) => ({ id: `a${i}`, agreementKey: a.key, agreementVersion: a.version, acceptedAt: new Date() })),
    );
    for (const reference of [null, "cs_test_session", "pi_"]) {
      const result = await handOffPaidOrder({ ...noPi, id: `${noPi.id}-${reference}` }, {
        repo: outbox,
        enabled: true,
        loadContext: async () => ({ acknowledgements: [], hubAccountId: null, orderAcceptances: acks, paymentReference: reference }),
      });
      expect(result.state, String(reference)).toBe("failed");
    }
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

describe("hardware orders: Hub shipping quote before payment", () => {
  const cart = [
    { productId: firewall.id, sku: firewall.sku, quantity: 1 },
    { productId: laptop.id, sku: laptop.sku, quantity: 2 },
  ];
  const goods = HUB_FIREWALL_CENTS + HUB_LAPTOP_CENTS * 2;
  const subtotal = goods + 1500 + 31;
  let hwOrderId = "";

  it("asks for a delivery address first", async () => {
    shippingMode = "ok";
    const quote = await post("/api/store/checkout/stripe/quote", { lineItems: cart, billing });
    expect(quote.status).toBe(422);
    expect(quote.body.code).toBe("SHIP_TO_REQUIRED");
  });

  it("quotes shipping and each state fee as its own line, sending screenInches for the laptop", async () => {
    shippingRequests.length = 0;
    stripeCalls.length = 0;
    const quote = await post("/api/store/checkout/stripe/quote", { lineItems: cart, billing, shipTo: shipToColorado });
    expect(quote.status).toBe(200);
    expect(quote.body.requiresShipping).toBe(true);
    expect(quote.body.shipping).toMatchObject({ shippingCents: 1500, feeCents: 31, payable: true });
    expect(quote.body.shipping.fees).toMatchObject([{ kind: "co_retail_delivery_fee", label: "Retail delivery fees", region: "CO", status: "charged", amountCents: 31 }]);
    expect(quote.body.subtotalCents).toBe(subtotal);
    expect(quote.body.taxCents).toBe(Math.round(subtotal * TAX_RATE));
    expect(quote.body.agreements.map((a: any) => a.key).sort()).toEqual([
      "store-limited-warranty",
      "store-preinstalled-software",
      "store-return-and-refund",
      "store-terms-of-sale",
    ]);

    const sent = shippingRequests[0];
    expect(sent.shipTo).toMatchObject({ state: "CO", postalCode: "80202" });
    expect(sent.lines.find((l) => l.sku === LAPTOP_SKU)).toMatchObject({ deviceClass: "laptop", screenInches: 14, quantity: 2, unitAmountCents: HUB_LAPTOP_CENTS });
    expect(sent.lines.find((l) => l.sku === FIREWALL_SKU)).not.toHaveProperty("screenInches");
    // Tax is worked out on the delivery address, with shipping under its own code and the fee under the fee code.
    const calc = stripeCalls.find((c) => c.path === "/v1/tax/calculations")!;
    expect(calc.body).toContain("shipping_cost[amount]=1500");
    expect(calc.body).toContain("shipping_cost[tax_code]=txcd_92010001");
    expect(calc.body).toContain("customer_details[address_source]=shipping");
    expect(calc.body).toContain("customer_details[address][state]=CO");
    expect(calc.body).toContain("tax_code]=txcd_00000000");
  });

  it("refuses Hawaii with the approved blocked-state notice and charges nothing", async () => {
    shippingMode = "blocked";
    const before = repo.orders.size;
    const quote = await post("/api/store/checkout/stripe/quote", { lineItems: cart, billing, shipTo: { ...shipToColorado, state: "HI" } });
    expect(quote.status).toBe(409);
    expect(quote.body).toMatchObject({ code: "STATE_NOT_SERVED", error: STORE_STATE_NOT_SERVED_MESSAGE, blockedRegions: ["HI"] });
    const placed = await post("/api/store/checkout/stripe", {
      lineItems: cart, billing, shipTo: { ...shipToColorado, state: "HI" }, paymentMethod: "card", acceptances: accept(),
    });
    expect(placed.status).toBe(409);
    expect(placed.body.code).toBe("STATE_NOT_SERVED");
    expect(repo.orders.size).toBe(before);
  });

  it("does not charge when the Hub quote is not payable or cannot be had", async () => {
    const before = repo.orders.size;
    stripeCalls.length = 0;
    shippingMode = "hold";
    const held = await post("/api/store/checkout/stripe", { lineItems: cart, billing, shipTo: shipToColorado, paymentMethod: "card", acceptances: accept() });
    expect(held.status).toBe(409);
    expect(held.body).toMatchObject({ code: "SHIPPING_NOT_PAYABLE", quoteRequired: true });
    expect(held.body.reasons).toEqual(["Shipping rates are not set up yet."]);
    expect(held.body.shipping.payable).toBe(false);

    shippingMode = "down";
    const down = await post("/api/store/checkout/stripe", { lineItems: cart, billing, shipTo: shipToColorado, paymentMethod: "card", acceptances: accept() });
    expect(down.status).toBe(503);
    expect(down.body.code).toBe("SHIPPING_QUOTE_UNAVAILABLE");

    expect(repo.orders.size).toBe(before);
    expect(stripeCalls.some((c) => c.path === "/v1/checkout/sessions" || c.path === "/v1/tax/calculations")).toBe(false);
    shippingMode = "ok";
  });

  it("will not take hardware without the warranty and preinstalled-software documents", async () => {
    const refused = await post("/api/store/checkout/stripe", {
      lineItems: cart, billing, shipTo: shipToColorado, paymentMethod: "card", acceptances: accept((a) => a.appliesTo === "every_order"),
    });
    expect(refused.status).toBe(400);
    expect(refused.body.code).toBe("AGREEMENTS_REQUIRED");
    expect(refused.body.keys.sort()).toEqual(["store-limited-warranty", "store-preinstalled-software"]);
  });

  it("is quote-only when shipping has no tax code set", async () => {
    const result = await post("/api/store/checkout/stripe/quote", { lineItems: cart, billing, shipTo: shipToColorado });
    expect(result.status).toBe(200);
    const previous = env.STRIPE_SHIPPING_TAX_CODE;
    env.STRIPE_SHIPPING_TAX_CODE = "";
    try {
      const refused = await post("/api/store/checkout/stripe/quote", { lineItems: cart, billing, shipTo: shipToColorado });
      expect(refused.status).toBe(409);
      expect(refused.body).toMatchObject({ code: "NOT_PAYABLE_ONLINE", quoteRequired: true });
    } finally {
      env.STRIPE_SHIPPING_TAX_CODE = previous;
      deps.env = env;
    }
  });

  it("places the order with shipping and the fee as separate Stripe lines, on the delivery address", async () => {
    stripeCalls.length = 0;
    const placed = await post("/api/store/checkout/stripe", {
      lineItems: cart, billing, shipTo: shipToColorado, paymentMethod: "card", acceptances: accept(), subtotal: subtotal / 100,
    });
    expect(placed.status).toBe(200);
    hwOrderId = placed.body.orderId;

    const order = (await repo.getOrder(hwOrderId))!;
    expect(order.subtotal).toBe((subtotal / 100).toFixed(2));
    const lines = order.lineItems as any[];
    expect(lines.map((l) => l.sku)).toEqual([FIREWALL_SKU, LAPTOP_SKU, "SHIPPING", "fee:co_retail_delivery_fee"]);
    expect(lines.every((l) => l.fulfillment === "ship")).toBe(true);
    expect((await repo.getPayment(hwOrderId))?.shipToAddress).toMatchObject({ line1: "1 Main St", state: "CO", postalCode: "80202" });
    expect((await repo.listAcceptances(hwOrderId)).map((a) => a.agreementKey).sort()).toEqual([
      "store-limited-warranty", "store-preinstalled-software", "store-return-and-refund", "store-terms-of-sale",
    ]);

    const customer = stripeCalls.find((c) => c.path === "/v1/customers")!;
    expect(customer.body).toContain("shipping[address][state]=CO");
    const session = stripeCalls.find((c) => c.path === "/v1/checkout/sessions")!;
    expect(session.body).toContain("shipping_options[0][shipping_rate_data][fixed_amount][amount]=1500");
    expect(session.body).toContain("shipping_options[0][shipping_rate_data][display_name]=Ground");
    expect(session.body).toContain("shipping_options[0][shipping_rate_data][tax_code]=txcd_92010001");
    expect(session.body).toContain("product_data][name]=Retail delivery fees");
    expect(session.body).toContain("line_items[2][price_data][unit_amount]=31");
    expect(session.body).toContain(`line_items[0][price_data][product_data][tax_code]=${HARDWARE_TAX_CODE}`);
  });

  it("marks the hardware order paid, then the Hub gets a shipping order with every document acknowledged", async () => {
    const tax = Math.round(subtotal * TAX_RATE);
    const result = await webhook({
      id: "evt_hw_paid",
      type: "checkout.session.completed",
      data: {
        object: {
          id: "cs_test_e2e",
          client_reference_id: hwOrderId,
          currency: "usd",
          amount_subtotal: goods + 31,
          amount_total: subtotal + tax,
          total_details: { amount_tax: tax, amount_shipping: 1500 },
          payment_intent: "pi_test_hw",
          payment_status: "paid",
          metadata: { orderId: hwOrderId },
        },
      },
    });
    expect(result.status).toBe(200);
    expect((await repo.getOrder(hwOrderId))?.status).toBe("paid");

    const delivered = await processPaidOrderOutbox({
      repo: outbox,
      enabled: true,
      clientDeps: { fetchImpl: fakeHub, resolveOrigin: async () => "https://hub.test", resolveSecret: () => HUB_SECRET },
    });
    expect(delivered.delivered).toBeGreaterThanOrEqual(1);
    const sent = hubReceived.find((h) => h.body.order.id === hwOrderId)!;
    expect(sent.verified).toBe(true);
    expect(sent.body.order.payment).toEqual({ processor: "stripe", reference: "pi_test_hw" });
    expect(sent.body.shipTo).toMatchObject({ line1: "1 Main St", state: "CO", postalCode: "80202", country: "US" });
    expect(sent.body.lineItems.every((l: any) => l.fulfillment === "ship")).toBe(true);
    expect(sent.body.lineItems.reduce((s: number, l: any) => s + l.lineTotalCents, 0)).toBe(sent.body.totals.subtotalCents);
    expect(sent.body.totals).toEqual({ subtotalCents: subtotal, taxCents: tax, totalCents: subtotal + tax });
    expect(sent.body.acknowledgements.map((a: any) => [a.agreementKey, a.scope]).sort()).toEqual([
      ["store-limited-warranty", "order"],
      ["store-preinstalled-software", "order"],
      ["store-return-and-refund", "order"],
      ["store-terms-of-sale", "order"],
    ]);
  });

  it("will not release a shipping order that lacks a hardware document or a delivery address", async () => {
    const order = { ...((await repo.getOrder(hwOrderId))!), id: "hw-incomplete", orderNumber: "ORD-HW-INCOMPLETE" } as any;
    const every = (await repo.listAcceptances(hwOrderId)).filter((a) => a.agreementKey !== "store-limited-warranty");
    const noWarranty = await handOffPaidOrder(order, {
      repo: outbox, enabled: true,
      loadContext: async () => ({ acknowledgements: [], hubAccountId: null, orderAcceptances: orderAcceptancesAsAcknowledgements(every), paymentReference: "pi_hw2", shipTo: shipToColorado }),
    });
    expect(noWarranty.state).toBe("failed");
    const all = await repo.listAcceptances(hwOrderId);
    const noAddress = await handOffPaidOrder({ ...order, id: "hw-no-address", orderNumber: "ORD-HW-NOADDR" }, {
      repo: outbox, enabled: true,
      loadContext: async () => ({ acknowledgements: [], hubAccountId: null, orderAcceptances: orderAcceptancesAsAcknowledgements(all), paymentReference: "pi_hw3", shipTo: null }),
    });
    expect(noAddress.state).toBe("failed");
  });
});

describe("store checkout tax source and California fees", () => {
  const resetTaxSource = () => {
    delete env.STORE_TAX_SOURCE;
    env.STRIPE_SHIPPING_TAX_CODE = "txcd_92010001";
    env.STRIPE_FEE_TAX_CODE = "txcd_00000000";
    taxQuoteMode = "ok";
  };
  afterEach(resetTaxSource);

  it("quotes tax from the Hub when STORE_TAX_SOURCE is hub, and does not enable Stripe Tax on the session", async () => {
    env.STORE_TAX_SOURCE = "hub";
    stripeCalls.length = 0;
    const quoted = await post("/api/store/checkout/stripe/quote", {
      lineItems: [{ productId: service.id, sku: service.sku, quantity: 1 }],
      billing,
    });
    expect(quoted.status).toBe(200);
    expect(quoted.body.taxCents).toBe(700);
    expect(quoted.body.totalCents).toBe(HUB_SERVICE_CENTS + 700);

    const started = await post("/api/store/checkout/stripe", {
      lineItems: [{ productId: service.id, sku: service.sku, quantity: 1 }],
      billing,
      paymentMethod: "card",
      acceptances: accept(),
    });
    expect(started.status).toBe(200);
    const session = stripeCalls.find((c) => c.path === "/v1/checkout/sessions")!;
    expect(session.body).toContain("automatic_tax[enabled]=false");
    expect(session.body).toContain("Sales tax");
    expect(session.body).toContain("[unit_amount]=700");
    expect(session.body).toContain("[taxSource]=hub");
    resetTaxSource();
  });

  it("still sells hardware on the Hub tax path when Stripe shipping tax codes are unset", async () => {
    env.STORE_TAX_SOURCE = "hub";
    delete env.STRIPE_SHIPPING_TAX_CODE;
    delete env.STRIPE_FEE_TAX_CODE;
    const quoted = await post("/api/store/checkout/stripe/quote", {
      lineItems: [{ productId: firewall.id, sku: firewall.sku, quantity: 1 }],
      billing,
      shipTo: shipToColorado,
      shippingMethod: "ground",
    });
    expect(quoted.status).toBe(200);
    expect(quoted.body.taxCents).toBe(700);
    expect(quoted.body.shipping.fees[0].kind).toBe("co_retail_delivery_fee");
    resetTaxSource();
  });

  it("refuses a California delivery address because CA is on the store blocklist", async () => {
    const quoted = await post("/api/store/checkout/stripe/quote", {
      lineItems: [{ productId: firewall.id, sku: firewall.sku, quantity: 1 }],
      billing,
      shipTo: { line1: "1 Market St", city: "San Francisco", state: "CA", postalCode: "94105", country: "US" },
      shippingMethod: "ground",
    });
    expect(quoted.status).toBe(409);
    expect(quoted.body).toMatchObject({ code: "STATE_NOT_SERVED", blockedRegions: ["CA"] });
    expect(quoted.body.error).toBe("We don't sell or ship to California, New York, Massachusetts, or Hawaii.");
  });

  it("stays off when the checkout flag is on but the CA/NY/MA/HI blocklist is empty or off", async () => {
    const off = express();
    off.use(express.json());
    registerStoreStripeCheckout(
      off,
      { auth: (_q, _s, n) => n(), requireBuyer: (_q, _s, n) => n() },
      { ...deps, env: { ...env, DE_STORE_STATE_BLOCKLIST_ENABLED: "off", DE_STORE_STATE_BLOCKLIST: "" } },
    );
    const srv = await new Promise<Server>((resolve) => {
      const s = off.listen(0, "127.0.0.1", () => resolve(s));
    });
    const url = `http://127.0.0.1:${(srv.address() as AddressInfo).port}`;
    const config = await fetch(`${url}/api/store/checkout/stripe/config`).then((r) => r.json());
    expect(config.enabled).toBe(false);
    const quote = await fetch(`${url}/api/store/checkout/stripe/quote`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ lineItems: [{ productId: service.id, sku: service.sku, quantity: 1 }], billing }),
    });
    expect(quote.status).toBe(404);
    expect((await quote.json()).code).toBe("STORE_STATE_BLOCKLIST_REQUIRED");
    await new Promise<void>((resolve) => srv.close(() => resolve()));
  });


  it("puts a held Hub tax quote up for review, charges nothing, and never opens a Stripe session", async () => {
    env.STORE_TAX_SOURCE = "hub";
    taxQuoteMode = "hold";
    stripeCalls.length = 0;
    const before = repo.orders.size;
    const quoted = await post("/api/store/checkout/stripe/quote", {
      lineItems: [{ productId: service.id, sku: service.sku, quantity: 1 }],
      billing,
    });
    expect(quoted.status).toBe(409);
    expect(quoted.body).toMatchObject({
      code: "TAX_QUOTE_ON_HOLD",
      error: TAX_QUOTE_ON_HOLD_COPY,
      quoteRequired: true,
      holds: ["tax_code_pending:AZ:hardware"],
    });
    const started = await post("/api/store/checkout/stripe", {
      lineItems: [{ productId: service.id, sku: service.sku, quantity: 1 }],
      billing,
      paymentMethod: "card",
      acceptances: accept(),
    });
    expect(started.status).toBe(409);
    expect(started.body.code).toBe("TAX_QUOTE_ON_HOLD");
    expect(repo.orders.size).toBe(before);
    expect(stripeCalls.some((c) => c.path === "/v1/checkout/sessions")).toBe(false);
    taxQuoteMode = "ok";
    resetTaxSource();
  });

  it("marks a Hub-tax order paid when Stripe reports the quoted total, even if amount_tax is zero", async () => {
    env.STORE_TAX_SOURCE = "hub";
    const started = await post("/api/store/checkout/stripe", {
      lineItems: [{ productId: service.id, sku: service.sku, quantity: 1 }],
      billing,
      paymentMethod: "card",
      acceptances: accept(),
    });
    expect(started.status).toBe(200);
    const id = started.body.orderId as string;
    const subtotal = HUB_SERVICE_CENTS;
    const event = {
      id: "evt_hub_tax_paid",
      type: "checkout.session.completed",
      data: {
        object: {
          id: "cs_test_e2e",
          object: "checkout.session",
          client_reference_id: id,
          currency: "usd",
          amount_subtotal: subtotal + 700,
          amount_total: subtotal + 700,
          total_details: { amount_tax: 0, amount_shipping: 0 },
          payment_intent: "pi_hub_tax_e2e",
          payment_status: "paid",
          metadata: { orderId: id, taxSource: "hub" },
        },
      },
    };
    expect((await webhook(event)).status).toBe(200);
    const order = await repo.getOrder(id);
    expect(order?.status).toBe("paid");
    expect(Number(order?.tax)).toBe(7);
    resetTaxSource();
  });
});
