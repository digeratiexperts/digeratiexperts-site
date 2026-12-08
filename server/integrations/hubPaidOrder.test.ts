import { readFileSync } from "node:fs";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { StoreOrder } from "@shared/schema";
import {
  HUB_PAID_ORDER_PATH,
  HUB_PAID_ORDER_REPLAY_WINDOW_MS,
  buildPaidOrderHeaders,
  hubPaidOrderJsonSchema,
  hubPaidOrderSchema,
  hubPaidOrderUpsertKey,
  signPaidOrderRequest,
  verifyPaidOrderRequest,
} from "./hubPaidOrderContract";
import { acknowledgementsInForce, buildPaidOrderPayload, toCents } from "./hubPaidOrderPayload";
import { createMemoryPaidOrderOutboxRepo, paidOrderBackoffMs, PAID_ORDER_MAX_ATTEMPTS } from "./hubPaidOrderOutbox";
import { raisePaidOrderAlert, setPaidOrderAlertSink, type PaidOrderAlert } from "./hubPaidOrderAlerts";
import { handOffPaidOrder, isHubPaidOrderHandoffEnabled } from "./hubPaidOrderHandoff";
import { deliverPaidOrder, readPaidOrderSuccess } from "./hubPaidOrderClient";
import { processPaidOrderOutbox, resetPaidOrderReminder } from "./hubPaidOrderWorker";

const ROOT = path.resolve(__dirname, "../..");
const SECRET = "test-only-secret";
const NOW = new Date("2026-01-15T17:05:12.000Z");

const example = JSON.parse(readFileSync(path.join(ROOT, "docs/hub-paid-order/paid-order.example.json"), "utf8"));

const order = {
  id: "order-1",
  orderNumber: "ORD-TEST-0001",
  userId: "user-1",
  clientId: "client-1",
  status: "paid",
  paymentMethod: "zoho",
  lineItems: [
    { productId: "p1", sku: "SKU-ONE", name: "One", quantity: 2, unitPrice: 10.5, pricingType: "one_time", total: 21 },
    { productId: "p2", sku: "SKU-TWO", name: "Two", quantity: 1, unitPrice: "15.00", pricingType: "monthly", total: "15.00" },
  ],
  subtotal: "36.00",
  tax: "2.88",
  total: "38.88",
  billingEmail: "buyer@example.com",
  billingName: "Test Buyer",
  billingCompany: "Example Co",
  billingAddress: { line1: "100 Example Way", city: "Exampleville", state: "AZ", postalCode: "85001" },
  zohoPaymentId: "pay_TEST1",
  zohoPaymentSessionId: "session-1",
  notes: null,
  paidAt: new Date("2026-01-15T17:00:00Z"),
  createdAt: new Date("2026-01-15T16:55:00Z"),
  updatedAt: new Date("2026-01-15T17:00:00Z"),
} as unknown as StoreOrder;

describe("paid-order contract", () => {
  it("accepts the documented example and matches the generated JSON Schema file", () => {
    expect(hubPaidOrderSchema.safeParse(example).success).toBe(true);
    const onDisk = JSON.parse(readFileSync(path.join(ROOT, "docs/hub-paid-order/paid-order.schema.json"), "utf8"));
    expect(onDisk).toEqual(JSON.parse(JSON.stringify(hubPaidOrderJsonSchema())));
  });

  it("refuses a card number as the payment reference", () => {
    const bad = structuredClone(example);
    bad.order.payment.reference = "4242424242424242";
    expect(hubPaidOrderSchema.safeParse(bad).success).toBe(false);
  });

  it("requires a ship-to address when a line ships", () => {
    const bad = structuredClone(example);
    bad.shipTo = null;
    expect(hubPaidOrderSchema.safeParse(bad).success).toBe(false);
    const digital = structuredClone(example);
    digital.shipTo = null;
    digital.lineItems[2].fulfillment = "none";
    expect(hubPaidOrderSchema.safeParse(digital).success).toBe(true);
  });

  it("rejects unknown keys so card or internal fields cannot ride along", () => {
    const bad = structuredClone(example);
    bad.order.cardNumber = "4242424242424242";
    expect(hubPaidOrderSchema.safeParse(bad).success).toBe(false);
  });

  it("keys the Hub upsert on order number plus status", () => {
    expect(hubPaidOrderUpsertKey(example.order)).toBe("ORD-EXAMPLE-0001:paid");
  });

  describe("signing", () => {
    const body = JSON.stringify(example);
    const headers = buildPaidOrderHeaders({ orderId: example.order.id, body, secret: SECRET, now: NOW });
    const parts = {
      timestamp: headers["X-DE-Timestamp"],
      signature: headers["X-DE-Signature"],
      idempotencyKey: headers["Idempotency-Key"],
    };

    it("signs timestamp + '.' + body with HMAC-SHA256 as lowercase hex", () => {
      expect(parts.timestamp).toBe(NOW.toISOString());
      expect(parts.signature).toMatch(/^[a-f0-9]{64}$/);
      expect(parts.signature).toBe(signPaidOrderRequest({ timestamp: parts.timestamp, body, secret: SECRET }));
      expect(parts.idempotencyKey).toBe(example.order.id);
    });

    it("verifies a good request", () => {
      expect(verifyPaidOrderRequest({ headers: parts, body, secret: SECRET, now: NOW })).toEqual({ ok: true });
    });

    it("enforces the five-minute replay window in both directions", () => {
      const edge = HUB_PAID_ORDER_REPLAY_WINDOW_MS;
      expect(verifyPaidOrderRequest({ headers: parts, body, secret: SECRET, now: new Date(NOW.getTime() + edge) }).ok).toBe(true);
      expect(verifyPaidOrderRequest({ headers: parts, body, secret: SECRET, now: new Date(NOW.getTime() + edge + 1) })).toEqual({
        ok: false,
        reason: "stale_timestamp",
      });
      expect(verifyPaidOrderRequest({ headers: parts, body, secret: SECRET, now: new Date(NOW.getTime() - edge - 1) })).toEqual({
        ok: false,
        reason: "stale_timestamp",
      });
    });

    it("rejects a changed body, a wrong secret and missing headers", () => {
      expect(verifyPaidOrderRequest({ headers: parts, body: body + " ", secret: SECRET, now: NOW })).toEqual({ ok: false, reason: "bad_signature" });
      expect(verifyPaidOrderRequest({ headers: parts, body, secret: "other", now: NOW })).toEqual({ ok: false, reason: "bad_signature" });
      expect(verifyPaidOrderRequest({ headers: { ...parts, signature: undefined }, body, secret: SECRET, now: NOW })).toEqual({
        ok: false,
        reason: "missing_headers",
      });
    });

    it("rejects an Idempotency-Key that is not the signed order id", () => {
      expect(
        verifyPaidOrderRequest({ headers: { ...parts, idempotencyKey: "someone-elses-order" }, body, secret: SECRET, now: NOW }),
      ).toEqual({ ok: false, reason: "idempotency_mismatch" });
    });
  });
});

describe("paid-order payload", () => {
  it("converts the order to cents, marks recurring lines and never carries card data", () => {
    const payload = buildPaidOrderPayload({ order, hubAccountId: "77", now: NOW });
    expect(payload.order).toMatchObject({ id: "order-1", number: "ORD-TEST-0001", status: "paid", payment: { processor: "zoho_payments", reference: "pay_TEST1" } });
    expect(payload.totals).toEqual({ subtotalCents: 3600, taxCents: 288, totalCents: 3888 });
    expect(payload.lineItems[0]).toMatchObject({ unitPriceCents: 1050, lineTotalCents: 2100, billing: "one_time", interval: null });
    expect(payload.lineItems[1]).toMatchObject({ unitPriceCents: 1500, billing: "recurring", interval: "month" });
    expect(payload.company).toEqual({ name: "Example Co", portalClientId: "client-1", hubAccountId: "77" });
    expect(payload.billTo).toMatchObject({ line1: "100 Example Way", state: "AZ", country: "US" });
    expect(payload.shipTo).toBeNull();
    expect(JSON.stringify(payload)).not.toMatch(/session-1/);
  });

  it("refuses an order that cannot satisfy the contract", () => {
    expect(() => buildPaidOrderPayload({ order: { ...order, billingEmail: null } as StoreOrder })).toThrow();
  });

  it("keeps the newest acknowledgement per agreement that was signed by payment time", () => {
    const rows = [
      { id: "a1", agreementKey: "msa", agreementVersion: "1", scope: "company", signedAt: "2026-01-01T00:00:00Z", documentSha256: null },
      { id: "a2", agreementKey: "msa", agreementVersion: "2", scope: "company", signedAt: "2026-01-10T00:00:00Z", documentSha256: null },
      { id: "a3", agreementKey: "msa", agreementVersion: "3", scope: "company", signedAt: "2026-02-01T00:00:00Z", documentSha256: null },
    ];
    expect(acknowledgementsInForce(rows, "2026-01-15T17:00:00Z").map((r) => r.id)).toEqual(["a2"]);
  });

  it("rounds money to whole cents", () => {
    expect(toCents("19.99")).toBe(1999);
    expect(toCents(0.1 + 0.2)).toBe(30);
    expect(toCents("not a number")).toBe(0);
  });
});

describe("paid-order hand-off", () => {
  let alerts: PaidOrderAlert[];
  beforeEach(() => {
    alerts = [];
    setPaidOrderAlertSink((alert) => alerts.push(alert));
  });
  afterEach(() => setPaidOrderAlertSink(null));

  const context = async () => ({ acknowledgements: [], hubAccountId: null });

  it("is off unless HUB_PAID_ORDER_HANDOFF says on", () => {
    expect(isHubPaidOrderHandoffEnabled({} as NodeJS.ProcessEnv)).toBe(false);
    expect(isHubPaidOrderHandoffEnabled({ HUB_PAID_ORDER_HANDOFF: "off" } as unknown as NodeJS.ProcessEnv)).toBe(false);
    expect(isHubPaidOrderHandoffEnabled({ HUB_PAID_ORDER_HANDOFF: "on" } as unknown as NodeJS.ProcessEnv)).toBe(true);
  });

  it("with the flag off, keeps the order in the outbox as held and raises an alert", async () => {
    const repo = createMemoryPaidOrderOutboxRepo();
    const result = await handOffPaidOrder(order, { repo, enabled: false, loadContext: context, now: () => NOW });
    expect(result).toEqual({ state: "held", duplicate: false });
    const row = repo.rows.get("order-1")!;
    expect(row.status).toBe("held");
    expect(JSON.parse(row.body!).order.number).toBe("ORD-TEST-0001");
    expect(alerts).toEqual([expect.objectContaining({ kind: "handoff_held", orderId: "order-1" })]);
  });

  it("with the flag on, queues the order as pending without an alert", async () => {
    const repo = createMemoryPaidOrderOutboxRepo();
    const result = await handOffPaidOrder(order, { repo, enabled: true, loadContext: context, now: () => NOW });
    expect(result.state).toBe("pending");
    expect(alerts).toEqual([]);
  });

  it("queues an order once: a second hand-off finds the row and changes nothing", async () => {
    const repo = createMemoryPaidOrderOutboxRepo();
    await handOffPaidOrder(order, { repo, enabled: true, loadContext: context, now: () => NOW });
    const again = await handOffPaidOrder(order, { repo, enabled: false, loadContext: context, now: () => new Date(NOW.getTime() + 1000) });
    expect(again).toEqual({ state: "pending", duplicate: true });
    expect(repo.rows.size).toBe(1);
    expect(alerts).toEqual([]);
  });

  it("records an order that cannot be built as failed and alerts, instead of dropping it or throwing", async () => {
    const repo = createMemoryPaidOrderOutboxRepo();
    const result = await handOffPaidOrder({ ...order, billingEmail: null } as StoreOrder, {
      repo,
      enabled: true,
      loadContext: context,
      now: () => NOW,
    });
    expect(result.state).toBe("failed");
    expect(repo.rows.get("order-1")!.lastError).toMatch(/^payload_invalid/);
    expect(alerts).toEqual([expect.objectContaining({ kind: "handoff_payload_invalid", orderId: "order-1" })]);
  });

  it("throws when the outbox cannot be written so the order is retried", async () => {
    const repo = createMemoryPaidOrderOutboxRepo();
    repo.insertIfAbsent = async () => {
      throw new Error("database down");
    };
    await expect(handOffPaidOrder(order, { repo, enabled: true, loadContext: context })).rejects.toThrow("database down");
  });
});

describe("paid-order client", () => {
  const row = { orderId: example.order.id as string, body: JSON.stringify(example) };
  const base = {
    resolveOrigin: async () => "https://hub.example.test",
    resolveSecret: () => SECRET,
    now: () => NOW,
  };
  const reply = (status: number, body: unknown = {}, headers: Record<string, string> = {}) =>
    vi.fn(async () => new Response(JSON.stringify(body), { status, headers })) as unknown as typeof fetch;

  it("posts the stored body, signed, to the proposed path", async () => {
    const fetchImpl = reply(201, { ok: true, duplicate: false });
    const outcome = await deliverPaidOrder(row, { ...base, fetchImpl });
    expect(outcome).toMatchObject({ kind: "delivered", httpStatus: 201, duplicate: false });
    const [url, init] = (fetchImpl as unknown as ReturnType<typeof vi.fn>).mock.calls[0] as [string, RequestInit];
    expect(url).toBe(`https://hub.example.test${HUB_PAID_ORDER_PATH}`);
    expect(init.body).toBe(row.body);
    const headers = init.headers as Record<string, string>;
    expect(
      verifyPaidOrderRequest({
        headers: { timestamp: headers["X-DE-Timestamp"], signature: headers["X-DE-Signature"], idempotencyKey: headers["Idempotency-Key"] },
        body: String(init.body),
        secret: SECRET,
        now: NOW,
      }),
    ).toEqual({ ok: true });
  });

  it("treats 200 as an already-applied duplicate and reads hubOrderId and reviewRequired", async () => {
    const outcome = await deliverPaidOrder(row, {
      ...base,
      fetchImpl: reply(200, { ok: true, duplicate: true, hubOrderId: "ord_9", status: "received", reviewRequired: false }),
    });
    expect(outcome).toMatchObject({ kind: "delivered", duplicate: true, hubOrderId: "ord_9", reviewRequired: false, status: "received" });
  });

  it("treats 201 as created and surfaces a review flag", async () => {
    const outcome = await deliverPaidOrder(row, {
      ...base,
      fetchImpl: reply(201, { ok: true, duplicate: false, hubOrderId: "ord_12", status: "needs_review", reviewRequired: true }),
    });
    expect(outcome).toMatchObject({ kind: "delivered", duplicate: false, hubOrderId: "ord_12", reviewRequired: true, status: "needs_review" });
  });

  it("reads only reviewRequired === true and ignores a missing hubOrderId", () => {
    expect(readPaidOrderSuccess({ ok: true, reviewRequired: true })).toEqual({ hubOrderId: null, reviewRequired: true, status: null });
    expect(readPaidOrderSuccess({ reviewRequired: "yes", hubOrderId: "ord_1" })).toEqual({
      hubOrderId: "ord_1",
      reviewRequired: false,
      status: null,
    });
    expect(readPaidOrderSuccess(null)).toEqual({ hubOrderId: null, reviewRequired: false, status: null });
  });

  it.each([
    [400, "invalid_body"],
    [400, "idempotency_mismatch"],
    [409, "order_number_conflict"],
    [409, "order_id_conflict"],
    [413, "too_large"],
    [422, "unknown_fields"],
    [422, "ship_to_required"],
  ])("treats %i %s as permanent", async (status, code) => {
    expect(await deliverPaidOrder(row, { ...base, fetchImpl: reply(status, { ok: false, code }) })).toMatchObject({
      kind: "permanent",
      httpStatus: status,
    });
  });

  it.each([401, 403, 404, 405, 408, 500, 502, 503])("retries %i", async (status) => {
    expect(await deliverPaidOrder(row, { ...base, fetchImpl: reply(status) })).toMatchObject({ kind: "retry", httpStatus: status });
  });

  it("honors Retry-After on 429, capped at an hour", async () => {
    expect(await deliverPaidOrder(row, { ...base, fetchImpl: reply(429, {}, { "retry-after": "90" }) })).toMatchObject({ kind: "retry", retryAfterMs: 90_000 });
    expect(await deliverPaidOrder(row, { ...base, fetchImpl: reply(429, {}, { "retry-after": "999999" }) })).toMatchObject({ retryAfterMs: 3_600_000 });
  });

  it("honors Retry-After 900 on 503 while Hub intake is off", async () => {
    expect(
      await deliverPaidOrder(row, {
        ...base,
        fetchImpl: reply(503, { ok: false, code: "intake_disabled" }, { "retry-after": "900" }),
      }),
    ).toMatchObject({ kind: "retry", httpStatus: 503, retryAfterMs: 900_000 });
  });

  it("retries a network failure and a missing secret or destination, sending nothing", async () => {
    const boom = vi.fn(async () => {
      throw new Error("socket hang up");
    }) as unknown as typeof fetch;
    expect(await deliverPaidOrder(row, { ...base, fetchImpl: boom })).toMatchObject({ kind: "retry", httpStatus: null });

    const never = vi.fn() as unknown as typeof fetch;
    expect(await deliverPaidOrder(row, { ...base, resolveSecret: () => "", fetchImpl: never })).toMatchObject({ kind: "retry" });
    expect(await deliverPaidOrder(row, { ...base, resolveOrigin: async () => null, fetchImpl: never })).toMatchObject({ kind: "retry" });
    expect(never).not.toHaveBeenCalled();
  });

  it("will not send an order whose body was never stored", async () => {
    expect(await deliverPaidOrder({ orderId: "x", body: null }, base)).toMatchObject({ kind: "permanent" });
  });
});

describe("paid-order worker", () => {
  let alerts: PaidOrderAlert[];
  beforeEach(() => {
    alerts = [];
    resetPaidOrderReminder();
    setPaidOrderAlertSink((alert) => alerts.push(alert));
  });
  afterEach(() => setPaidOrderAlertSink(null));

  async function seed(status: "held" | "pending") {
    const repo = createMemoryPaidOrderOutboxRepo();
    await repo.insertIfAbsent({ orderId: "order-1", orderNumber: "ORD-TEST-0001", status, body: "{}", bodySha256: "x", now: NOW });
    return repo;
  }

  it("delivers a pending order, stores hubOrderId, and does not alert when review is not required", async () => {
    const repo = await seed("pending");
    const deliver = vi.fn(async () => ({
      kind: "delivered" as const,
      httpStatus: 201,
      duplicate: false,
      response: { ok: true, hubOrderId: "ord_42", status: "received", reviewRequired: false },
      hubOrderId: "ord_42",
      reviewRequired: false,
      status: "received",
    }));
    const result = await processPaidOrderOutbox({ repo, enabled: true, now: () => NOW, deliver });
    expect(result).toMatchObject({ delivered: 1, retried: 0, failed: 0 });
    expect(repo.rows.get("order-1")).toMatchObject({ status: "delivered", lastHttpStatus: 201, hubOrderId: "ord_42" });
    expect(alerts).toEqual([]);
  });

  it("alerts when the Hub says the delivered order needs review, including a 200 update", async () => {
    const repo = await seed("pending");
    const deliver = vi.fn(async () => ({
      kind: "delivered" as const,
      httpStatus: 200,
      duplicate: true,
      response: { ok: true, duplicate: true, hubOrderId: "ord_7", status: "needs_review", reviewRequired: true },
      hubOrderId: "ord_7",
      reviewRequired: true,
      status: "needs_review",
    }));
    await processPaidOrderOutbox({ repo, enabled: true, now: () => NOW, deliver });
    expect(repo.rows.get("order-1")).toMatchObject({ status: "delivered", hubOrderId: "ord_7" });
    expect(alerts).toEqual([
      expect.objectContaining({
        kind: "handoff_review_required",
        orderId: "order-1",
        detail: expect.stringMatching(/ord_7/),
      }),
    ]);
  });

  it("retries with backoff and keeps the order pending", async () => {
    const repo = await seed("pending");
    const deliver = async () => ({ kind: "retry" as const, httpStatus: 503, error: "Hub 503", retryAfterMs: null });
    const result = await processPaidOrderOutbox({ repo, enabled: true, now: () => NOW, deliver, random: () => 0 });
    expect(result).toMatchObject({ retried: 1 });
    const row = repo.rows.get("order-1")!;
    expect(row).toMatchObject({ status: "pending", attemptCount: 1, lastError: "Hub 503" });
    expect(row.nextAttemptAt.getTime()).toBe(NOW.getTime() + 30_000);
    // Not due again until the backoff has passed.
    const early = await processPaidOrderOutbox({ repo, enabled: true, now: () => new Date(NOW.getTime() + 10_000), deliver });
    expect(early).toMatchObject({ delivered: 0, retried: 0, failed: 0 });
  });

  it("alerts when an order has failed three times in a row, and keeps retrying", async () => {
    const repo = await seed("pending");
    const deliver = async () => ({ kind: "retry" as const, httpStatus: 500, error: "Hub 500", retryAfterMs: 0 });
    for (let i = 0; i < 3; i += 1) {
      await processPaidOrderOutbox({ repo, enabled: true, now: () => new Date(NOW.getTime() + i * 1000), deliver });
    }
    expect(alerts.filter((a) => a.kind === "handoff_stuck")).toHaveLength(1);
    expect(repo.rows.get("order-1")!.status).toBe("pending");
  });

  it("moves a permanent failure to failed and alerts, instead of retrying forever", async () => {
    const repo = await seed("pending");
    const deliver = async () => ({ kind: "permanent" as const, httpStatus: 400, error: "Hub 400: invalid_body" });
    const result = await processPaidOrderOutbox({ repo, enabled: true, now: () => NOW, deliver });
    expect(result).toMatchObject({ failed: 1 });
    expect(repo.rows.get("order-1")).toMatchObject({ status: "failed", attemptCount: 1 });
    expect(alerts).toEqual([expect.objectContaining({ kind: "handoff_failed", orderId: "order-1", detail: "Hub 400: invalid_body" })]);
  });

  it("fails and alerts once the attempts are used up", async () => {
    const repo = await seed("pending");
    repo.rows.get("order-1")!.attemptCount = PAID_ORDER_MAX_ATTEMPTS - 1;
    const deliver = async () => ({ kind: "retry" as const, httpStatus: 503, error: "Hub 503", retryAfterMs: null });
    await processPaidOrderOutbox({ repo, enabled: true, now: () => NOW, deliver });
    expect(repo.rows.get("order-1")!.status).toBe("failed");
    expect(alerts.map((a) => a.kind)).toEqual(["handoff_failed"]);
  });

  it("turns a delivery that throws into a retry", async () => {
    const repo = await seed("pending");
    const deliver = async () => {
      throw new Error("unexpected");
    };
    expect(await processPaidOrderOutbox({ repo, enabled: true, now: () => NOW, deliver })).toMatchObject({ retried: 1 });
    expect(repo.rows.get("order-1")!.status).toBe("pending");
  });

  it("with the flag off sends nothing, keeps held orders held, and reminds staff at most hourly", async () => {
    const repo = await seed("held");
    const deliver = vi.fn();
    await processPaidOrderOutbox({ repo, enabled: false, now: () => NOW, deliver });
    await processPaidOrderOutbox({ repo, enabled: false, now: () => new Date(NOW.getTime() + 60_000), deliver });
    expect(deliver).not.toHaveBeenCalled();
    expect(repo.rows.get("order-1")!.status).toBe("held");
    expect(alerts.filter((a) => a.kind === "handoff_held_reminder")).toHaveLength(1);
    await processPaidOrderOutbox({ repo, enabled: false, now: () => new Date(NOW.getTime() + 61 * 60_000), deliver });
    expect(alerts.filter((a) => a.kind === "handoff_held_reminder")).toHaveLength(2);
  });

  it("sends held orders once the flag is switched on", async () => {
    const repo = await seed("held");
    const deliver = vi.fn(async () => ({ kind: "delivered" as const, httpStatus: 201, duplicate: false, response: null }));
    const result = await processPaidOrderOutbox({ repo, enabled: true, now: () => NOW, deliver });
    expect(result).toMatchObject({ released: 1, delivered: 1 });
    expect(repo.rows.get("order-1")!.status).toBe("delivered");
  });

  it("recovers an order a crashed worker left in delivering", async () => {
    const repo = await seed("pending");
    const row = repo.rows.get("order-1")!;
    row.status = "delivering";
    row.lockedAt = new Date(NOW.getTime() - 11 * 60_000);
    const deliver = vi.fn(async () => ({
      kind: "delivered" as const,
      httpStatus: 201,
      duplicate: false,
      response: { ok: true, hubOrderId: "ord_1", reviewRequired: false },
      hubOrderId: "ord_1",
      reviewRequired: false,
      status: "received",
    }));
    expect(await processPaidOrderOutbox({ repo, enabled: true, now: () => NOW, deliver })).toMatchObject({ delivered: 1 });
  });

  it("backs off 30s, 2m, 5m, 15m, 1h, 4h, then 12h", () => {
    const delays = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => paidOrderBackoffMs(n, () => 0));
    expect(delays).toEqual([30_000, 120_000, 300_000, 900_000, 3_600_000, 14_400_000, 43_200_000, 43_200_000]);
  });
});

describe("the paid path no longer reaches Zoho Desk or Books", () => {
  it("has no Zoho Desk or Books import in order fulfillment or the hand-off modules", () => {
    for (const file of [
      "server/services/orderFulfillment.ts",
      "server/integrations/hubPaidOrderHandoff.ts",
      "server/integrations/hubPaidOrderWorker.ts",
      "server/integrations/hubPaidOrderClient.ts",
      "server/integrations/hubPaidOrderOutbox.ts",
    ]) {
      const source = readFileSync(path.join(ROOT, file), "utf8");
      expect(source, file).not.toMatch(/from\s+["'][^"']*zoho/i);
      expect(source, file).not.toMatch(/zohoDesk|zohoBooks|createTicket/);
    }
  });

  it("raises alerts to the log sink without throwing when no sink is set", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => undefined);
    expect(() => raisePaidOrderAlert({ kind: "handoff_held", orderId: "o", detail: "d" })).not.toThrow();
    expect(spy).toHaveBeenCalled();
    spy.mockRestore();
  });
});