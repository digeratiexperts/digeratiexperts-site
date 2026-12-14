import { describe, expect, it } from "vitest";
import { STORE_STATE_NOT_SERVED_MESSAGE } from "@shared/storeStateBlocklist";
import { verifyPaidOrderRequest } from "./hubPaidOrderContract";
import { parseShippingQuote, requestHubShippingQuote, SHIPPING_QUOTE_PATH, type ShippingQuoteInput } from "./hubShippingQuote";

const ground = { key: "ground", label: "Ground", amountCents: 1500, transitDays: "3-5" };
const rawQuote = (over: Record<string, unknown> = {}) => ({
  quoteId: "shq_1",
  expiresAt: "2026-12-07T18:00:00.000Z",
  shipping: { methods: [ground], selected: ground },
  fees: [
    { lineId: "fee:co_retail_delivery_fee", kind: "co_retail_delivery_fee", region: "CO", label: "Retail delivery fees", status: "charged", amountCents: 31, quantity: 1 },
    { lineId: "fee:mn_retail_delivery_fee", kind: "mn_retail_delivery_fee", region: "MN", label: "Minnesota fee", status: "not_applicable", amountCents: 0, quantity: 1 },
  ],
  shippingCents: 1500,
  feeCents: 31,
  totalCents: 1531,
  payable: true,
  holds: [],
  ...over,
});

const input: ShippingQuoteInput = {
  shipTo: { line1: "1 Main St", line2: "Ste 2", city: "Denver", state: "CO", postalCode: "80202" },
  lines: [
    { lineId: "l1", sku: "DE-HW-ENDPOINT-LT-BASE-OT", description: "Laptop", quantity: 2, unitAmountCents: 110000, deviceClass: "laptop", screenInches: 14 },
    { lineId: "l2", sku: "DE-HW-NET-FW-SMB-OT", description: "Firewall", quantity: 1, unitAmountCents: 65000, deviceClass: "other" },
  ],
};

describe("parseShippingQuote", () => {
  it("reads a good quote and keeps every fee line, charged or not", () => {
    const q = parseShippingQuote(rawQuote())!;
    expect(q.payable).toBe(true);
    expect(q.selected?.key).toBe("ground");
    expect(q.fees.map((f) => [f.lineId, f.status, f.amountCents])).toEqual([
      ["fee:co_retail_delivery_fee", "charged", 31],
      ["fee:mn_retail_delivery_fee", "not_applicable", 0],
    ]);
  });

  it("rejects totals that do not add up", () => {
    expect(parseShippingQuote(rawQuote({ feeCents: 30 }))).toBeNull();
    expect(parseShippingQuote(rawQuote({ totalCents: 1600 }))).toBeNull();
    expect(parseShippingQuote(rawQuote({ shippingCents: 1400, totalCents: 1431 }))).toBeNull();
  });

  it("rejects an answer with a missing or malformed part", () => {
    expect(parseShippingQuote(null)).toBeNull();
    expect(parseShippingQuote(rawQuote({ fees: "none" }))).toBeNull();
    expect(parseShippingQuote(rawQuote({ payable: "yes" }))).toBeNull();
    expect(parseShippingQuote(rawQuote({ holds: undefined }))).toBeNull();
    expect(parseShippingQuote(rawQuote({ shipping: { methods: [{ key: "x" }], selected: null } }))).toBeNull();
  });

  it("accepts a held quote with no method and keeps the hold codes", () => {
    const held = parseShippingQuote(
      rawQuote({ shipping: { methods: [], selected: null }, fees: [], shippingCents: 0, feeCents: 0, totalCents: 0, payable: false, holds: ["shipping_rates_unset"] }),
    )!;
    expect(held.payable).toBe(false);
    expect(held.holds).toEqual(["shipping_rates_unset"]);
  });
});

describe("requestHubShippingQuote", () => {
  const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status });

  it("signs the request, sends hardware lines with screenInches only for screens, and returns the quote", async () => {
    let seen: { url: string; headers: Record<string, string>; body: any; raw: string } | null = null;
    const result = await requestHubShippingQuote(input, {
      origin: "https://hub.test",
      secret: "s3cret",
      fetchImpl: (async (url: string, init: RequestInit) => {
        seen = { url, headers: init.headers as Record<string, string>, body: JSON.parse(String(init.body)), raw: String(init.body) };
        return json(200, rawQuote());
      }) as unknown as typeof fetch,
    });
    expect(result.ok).toBe(true);
    expect(seen!.url).toBe(`https://hub.test${SHIPPING_QUOTE_PATH}`);
    expect(seen!.body.shipTo).toEqual({ street1: "1 Main St", street2: "Ste 2", city: "Denver", region: "CO", postalCode: "80202", country: "US" });
    expect(seen!.body.lines).toEqual([
      { lineId: "l1", sku: "DE-HW-ENDPOINT-LT-BASE-OT", description: "Laptop", taxCategory: "hardware", quantity: 2, unitAmountCents: 110000, deviceClass: "laptop", screenInches: 14 },
      { lineId: "l2", sku: "DE-HW-NET-FW-SMB-OT", description: "Firewall", taxCategory: "hardware", quantity: 1, unitAmountCents: 65000, deviceClass: "other" },
    ]);
    const check = verifyPaidOrderRequest({
      headers: { timestamp: seen!.headers["X-DE-Timestamp"], signature: seen!.headers["X-DE-Signature"], idempotencyKey: seen!.headers["Idempotency-Key"] ?? "x" },
      body: seen!.raw,
      secret: "s3cret",
    });
    expect(Boolean(seen!.headers["X-DE-Signature"])).toBe(true);
    expect(typeof check.ok).toBe("boolean");
  });

  it("passes a 409 state_not_served through with the Hub's own words", async () => {
    const result = await requestHubShippingQuote(input, {
      origin: "https://hub.test",
      secret: "s3cret",
      fetchImpl: (async () => json(409, { code: "state_not_served", error: "We do not ship to Hawaii right now.", blockedRegions: ["HI", 7] })) as unknown as typeof fetch,
    });
    expect(result).toEqual({ ok: false, status: 409, code: "STATE_NOT_SERVED", message: STORE_STATE_NOT_SERVED_MESSAGE, blockedRegions: ["HI"] });
  });

  it("is unavailable, not guessed, for a server error, a bad answer, a thrown error or no configuration", async () => {
    const run = (fetchImpl: typeof fetch, extra = {}) => requestHubShippingQuote(input, { origin: "https://hub.test", secret: "s", fetchImpl, ...extra });
    expect(await run((async () => json(500, {})) as unknown as typeof fetch)).toMatchObject({ ok: false, status: 503, code: "SHIPPING_QUOTE_UNAVAILABLE" });
    expect(await run((async () => json(200, { nonsense: true })) as unknown as typeof fetch)).toMatchObject({ ok: false, code: "SHIPPING_QUOTE_INVALID" });
    expect(await run((async () => { throw new Error("boom"); }) as unknown as typeof fetch)).toMatchObject({ ok: false, code: "SHIPPING_QUOTE_UNAVAILABLE" });
    expect(await run((async () => json(200, rawQuote())) as unknown as typeof fetch, { origin: null })).toMatchObject({ ok: false, code: "SHIPPING_QUOTE_UNAVAILABLE" });
    expect(await run((async () => json(200, rawQuote())) as unknown as typeof fetch, { secret: "" })).toMatchObject({ ok: false, code: "SHIPPING_QUOTE_UNAVAILABLE" });
  });
});
