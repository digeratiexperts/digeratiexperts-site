import { describe, expect, it, vi } from "vitest";
import { createStripeClient, encodeStripeForm, StripeApiError, stripeConfig } from "./stripeApi";

const TEST_ENV = { STRIPE_SECRET_KEY: "sk_test_abc", STRIPE_WEBHOOK_SECRET: "whsec_abc" } as NodeJS.ProcessEnv;

describe("stripeConfig", () => {
  it("accepts test keys only", () => {
    expect(stripeConfig(TEST_ENV)).toMatchObject({ ok: true, mode: "test" });
    expect(stripeConfig({ ...TEST_ENV, STRIPE_SECRET_KEY: "sk_live_abc" })).toEqual({ ok: false, reason: "live_key_refused" });
    expect(stripeConfig({ ...TEST_ENV, STRIPE_SECRET_KEY: "rk_live_abc" })).toEqual({ ok: false, reason: "live_key_refused" });
    expect(stripeConfig({})).toEqual({ ok: false, reason: "not_configured" });
    expect(stripeConfig({ STRIPE_SECRET_KEY: "sk_test_abc" })).toEqual({ ok: false, reason: "webhook_secret_missing" });
  });
});

describe("encodeStripeForm", () => {
  it("flattens nested objects and arrays the way Stripe reads them", () => {
    const encoded = encodeStripeForm({
      mode: "payment",
      line_items: [{ quantity: 2, price_data: { unit_amount: 500, product_data: { name: "A & B" } } }],
      payment_method_types: ["us_bank_account"],
      skipped: undefined,
    });
    expect(decodeURIComponent(encoded)).toBe(
      "mode=payment&line_items[0][quantity]=2&line_items[0][price_data][unit_amount]=500&line_items[0][price_data][product_data][name]=A & B&payment_method_types[0]=us_bank_account",
    );
  });
});

describe("createStripeClient", () => {
  it("sends the key as a bearer token with the pinned version and idempotency key", async () => {
    const fetchImpl = vi.fn(async () => new Response(JSON.stringify({ id: "cus_1" }), { status: 200 }));
    const client = createStripeClient({ env: TEST_ENV, fetchImpl: fetchImpl as unknown as typeof fetch });
    await expect(client.request("POST", "/v1/customers", { email: "a@example.com" }, { idempotencyKey: "k1" })).resolves.toEqual({ id: "cus_1" });
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://api.stripe.com/v1/customers");
    const headers = init.headers as Record<string, string>;
    expect(headers.Authorization).toBe("Bearer sk_test_abc");
    expect(headers["Idempotency-Key"]).toBe("k1");
    expect(headers["Stripe-Version"]).toMatch(/\d{4}-\d{2}-\d{2}/);
  });

  it("refuses to call Stripe with a live key", async () => {
    const fetchImpl = vi.fn();
    const client = createStripeClient({ env: { ...TEST_ENV, STRIPE_SECRET_KEY: "sk_live_x" }, fetchImpl: fetchImpl as unknown as typeof fetch });
    await expect(client.request("GET", "/v1/balance")).rejects.toBeInstanceOf(StripeApiError);
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("surfaces Stripe errors without the key", async () => {
    const fetchImpl = vi.fn(async () => new Response(JSON.stringify({ error: { message: "No such customer", code: "resource_missing" } }), { status: 404 }));
    const client = createStripeClient({ env: TEST_ENV, fetchImpl: fetchImpl as unknown as typeof fetch });
    const error = await client.request("GET", "/v1/customers/x").catch((e) => e);
    expect(error).toBeInstanceOf(StripeApiError);
    expect(error.message).not.toContain("sk_test_abc");
    expect(error.status).toBe(404);
  });
});
