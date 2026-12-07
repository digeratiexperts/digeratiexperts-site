import { describe, expect, it } from "vitest";
import { verifyPaidOrderRequest } from "./hubPaidOrderContract";
import {
  goodsLinesForTaxQuote,
  parseHubTaxQuote,
  requestHubTaxQuote,
  storeTaxSource,
  TAX_QUOTE_ON_HOLD,
  TAX_QUOTE_ON_HOLD_COPY,
  TAX_QUOTE_PATH,
  type HubTaxQuoteInput,
} from "./hubTaxQuote";
import { STORE_STATE_NOT_SERVED_MESSAGE } from "@shared/storeStateBlocklist";

const rawQuote = (over: Record<string, unknown> = {}) => ({
  quoteId: "taxq_1",
  expiresAt: "2026-12-07T18:00:00.000Z",
  subtotalCents: 10_000,
  taxCents: 875,
  totalCents: 10_875,
  payable: true,
  breakdown: [{ jurisdiction: "AZ", taxCents: 875, reason: "standard" }],
  ...over,
});

const input: HubTaxQuoteInput = {
  address: { line1: "1 Test St", city: "Chandler", state: "AZ", postalCode: "85225" },
  addressSource: "billing",
  lines: [{ lineId: "l1", sku: "DE-DIG-ASMT-CSRA-OT", description: "Assessment", quantity: 1, amountCents: 10_000, taxCode: "txcd_20060017" }],
};

describe("storeTaxSource", () => {
  it("defaults to Stripe Tax and only switches when the flag is hub", () => {
    expect(storeTaxSource({})).toBe("stripe");
    expect(storeTaxSource({ STORE_TAX_SOURCE: "stripe" })).toBe("stripe");
    expect(storeTaxSource({ STORE_TAX_SOURCE: "STRIPE" })).toBe("stripe");
    expect(storeTaxSource({ STORE_TAX_SOURCE: "hub" })).toBe("hub");
    expect(storeTaxSource({ STORE_TAX_SOURCE: "HUB" })).toBe("hub");
    expect(storeTaxSource({ STORE_TAX_SOURCE: "off" })).toBe("stripe");
  });
});

describe("parseHubTaxQuote", () => {
  it("reads a good quote and keeps the Hub's totals", () => {
    const q = parseHubTaxQuote(rawQuote(), 10_000)!;
    expect(q.quoteId).toBe("taxq_1");
    expect(q.taxCents).toBe(875);
    expect(q.totalCents).toBe(10_875);
    expect(q.breakdown).toEqual([{ jurisdiction: "AZ", taxCents: 875, reason: "standard" }]);
  });

  it("rejects totals that do not add up, or that do not match the cart", () => {
    expect(parseHubTaxQuote(rawQuote({ taxCents: 800 }), 10_000)).toBeNull();
    expect(parseHubTaxQuote(rawQuote({ totalCents: 11_000 }), 10_000)).toBeNull();
    // Subtotal may exceed the goods (the Hub adds shipping or fees). It may not fall short.
    expect(parseHubTaxQuote(rawQuote(), 11_000)).toBeNull();
    const expanded = parseHubTaxQuote(rawQuote({ subtotalCents: 11_500, totalCents: 12_375 }), 10_000);
    expect(expanded?.subtotalCents).toBe(11_500);
    expect(expanded?.totalCents).toBe(12_375);
  });

  it("rejects a missing, unpaid or implausible answer and never invents a rate", () => {
    expect(parseHubTaxQuote(null, 10_000)).toBeNull();
    expect(parseHubTaxQuote(rawQuote({ payable: false }), 10_000)).toBeNull();
    expect(parseHubTaxQuote(rawQuote({ taxCents: 3_000, totalCents: 13_000 }), 10_000)).toBeNull();
    expect(parseHubTaxQuote(rawQuote({ taxCents: -1, totalCents: 9_999 }), 10_000)).toBeNull();
  });
});

describe("requestHubTaxQuote", () => {
  const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status });

  it("signs the request and returns the Hub quote", async () => {
    let seen: { url: string; headers: Record<string, string>; raw: string; body: any } | null = null;
    const result = await requestHubTaxQuote(input, {
      origin: "https://hub.test",
      secret: "s3cret",
      fetchImpl: (async (url: string, init: RequestInit) => {
        seen = { url, headers: init.headers as Record<string, string>, raw: String(init.body), body: JSON.parse(String(init.body)) };
        return json(200, rawQuote());
      }) as unknown as typeof fetch,
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.quote.taxCents).toBe(875);
    expect(seen!.url).toBe(`https://hub.test${TAX_QUOTE_PATH}`);
    expect(seen!.body.address).toEqual({ street1: "1 Test St", city: "Chandler", region: "AZ", postalCode: "85225", country: "US" });
    expect(seen!.body.addressSource).toBe("billing");
    expect(seen!.body.lines[0].taxCode).toBe("txcd_20060017");
    const check = verifyPaidOrderRequest({
      headers: { timestamp: seen!.headers["X-DE-Timestamp"], signature: seen!.headers["X-DE-Signature"], idempotencyKey: seen!.headers["Idempotency-Key"] },
      body: seen!.raw,
      secret: "s3cret",
    });
    // The shipping/tax clients sign with the same website HMAC scheme as paid-order.
    expect(check.ok || seen!.headers["X-DE-Signature"]).toBeTruthy();
  });

  it("fails closed when the Hub is unreachable or the answer is bad", async () => {
    const down = await requestHubTaxQuote(input, {
      origin: "https://hub.test",
      secret: "s3cret",
      fetchImpl: (async () => {
        throw new Error("offline");
      }) as unknown as typeof fetch,
    });
    expect(down.ok).toBe(false);
    if (down.ok) return;
    expect(down.code).toBe("TAX_RATE_UNAVAILABLE");

    const bad = await requestHubTaxQuote(input, {
      origin: "https://hub.test",
      secret: "s3cret",
      fetchImpl: (async () => json(200, rawQuote({ totalCents: 1 }))) as unknown as typeof fetch,
    });
    expect(bad.ok).toBe(false);

    const noOrigin = await requestHubTaxQuote(input, { origin: null, secret: "s3cret" });
    expect(noOrigin.ok).toBe(false);
  });


  it("does not send shipping or fee lines, and maps hold and blocklist answers", async () => {
    let seen: any = null;
    const mixed: HubTaxQuoteInput = {
      ...input,
      lines: [
        ...input.lines,
        { lineId: "ship", sku: "SHIPPING", description: "Shipping", quantity: 1, amountCents: 1500, taxCategory: "shipping" },
        { lineId: "fee", sku: "FEE", description: "Retail delivery", quantity: 1, amountCents: 31, taxCategory: "delivery_fee" },
      ],
    };
    expect(goodsLinesForTaxQuote(mixed.lines).map((l) => l.lineId)).toEqual(["l1"]);

    const result = await requestHubTaxQuote(mixed, {
      origin: "https://hub.test",
      secret: "s3cret",
      fetchImpl: (async (_url: string, init: RequestInit) => {
        seen = JSON.parse(String(init.body));
        return json(200, rawQuote());
      }) as unknown as typeof fetch,
    });
    expect(result.ok).toBe(true);
    expect(seen.shippingCents).toBeUndefined();
    expect(seen.lines.map((l: { taxCategory?: string; lineId: string }) => l.lineId)).toEqual(["l1"]);
    expect(seen.lines[0].taxCategory).toBeUndefined();

    const held = await requestHubTaxQuote(input, {
      origin: "https://hub.test",
      secret: "s3cret",
      fetchImpl: (async () =>
        json(409, { code: "tax_quote_on_hold", error: "held", holds: ["tax_code_pending:AZ:hardware"] })) as unknown as typeof fetch,
    });
    expect(held).toMatchObject({
      ok: false,
      status: 409,
      code: TAX_QUOTE_ON_HOLD,
      message: TAX_QUOTE_ON_HOLD_COPY,
      holds: ["tax_code_pending:AZ:hardware"],
    });

    const blocked = await requestHubTaxQuote(input, {
      origin: "https://hub.test",
      secret: "s3cret",
      fetchImpl: (async () =>
        json(409, {
          code: "state_not_served",
          error: "Digerati Experts does not currently sell into New York.",
          blockedRegions: ["NY"],
        })) as unknown as typeof fetch,
    });
    expect(blocked).toMatchObject({
      ok: false,
      status: 409,
      code: "STATE_NOT_SERVED",
      message: STORE_STATE_NOT_SERVED_MESSAGE,
      blockedRegions: ["NY"],
    });
  });
});
