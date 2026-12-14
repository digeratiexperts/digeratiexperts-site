import { beforeEach, describe, expect, it } from "vitest";
import type { StripeClient } from "./stripeApi";
import { quoteStripeTax, resetStripeTaxRegistrationCache } from "./stripeTax";

const address = { line1: "1 Test St", city: "Chandler", state: "AZ", postalCode: "85225" };
const lines = [{ reference: "SKU-1", amountCents: 10_000, quantity: 1, taxCode: "txcd_20060017" }];

function fakeClient(handlers: { registrations?: unknown; calculation?: (params: any) => unknown; fail?: boolean }): StripeClient & { calls: any[] } {
  const calls: any[] = [];
  return {
    calls,
    async request(method: string, path: string, params?: any) {
      calls.push({ method, path, params });
      if (handlers.fail) throw new Error("network");
      if (path === "/v1/tax/registrations") return handlers.registrations ?? { data: [{ country: "US", status: "active" }] };
      if (path === "/v1/tax/calculations") return handlers.calculation?.(params);
      throw new Error(`unexpected ${path}`);
    },
  } as any;
}

describe("quoteStripeTax", () => {
  beforeEach(() => resetStripeTaxRegistrationCache());

  it("returns Stripe's tax for the address and line tax codes", async () => {
    const client = fakeClient({ calculation: () => ({ id: "taxcalc_1", tax_amount_exclusive: 860, amount_total: 10_860, tax_breakdown: [] }) });
    const quote = await quoteStripeTax(client, { lines, address, addressSource: "billing" });
    expect(quote).toMatchObject({ ok: true, calculationId: "taxcalc_1", subtotalCents: 10_000, taxCents: 860, totalCents: 10_860 });
    const calc = client.calls.find((c) => c.path === "/v1/tax/calculations");
    expect(calc.params.line_items[0]).toMatchObject({ amount: 10_000, tax_code: "txcd_20060017", tax_behavior: "exclusive" });
    expect(calc.params.customer_details.address).toMatchObject({ state: "AZ", postal_code: "85225", country: "US" });
  });

  it("refuses when the account has no active US registration (a zero would be wrong everywhere)", async () => {
    const client = fakeClient({ registrations: { data: [] }, calculation: () => ({}) });
    expect(await quoteStripeTax(client, { lines, address, addressSource: "billing" })).toMatchObject({ ok: false, code: "TAX_RATE_UNAVAILABLE" });
  });

  it("fails closed on totals that do not add up, implausible rates, or errors", async () => {
    const bad = fakeClient({ calculation: () => ({ id: "taxcalc_2", tax_amount_exclusive: 100, amount_total: 99_999 }) });
    expect((await quoteStripeTax(bad, { lines, address, addressSource: "billing" })).ok).toBe(false);
    resetStripeTaxRegistrationCache();
    const high = fakeClient({ calculation: () => ({ id: "taxcalc_3", tax_amount_exclusive: 3000, amount_total: 13_000 }) });
    expect((await quoteStripeTax(high, { lines, address, addressSource: "billing" })).ok).toBe(false);
    resetStripeTaxRegistrationCache();
    expect((await quoteStripeTax(fakeClient({ fail: true }), { lines, address, addressSource: "billing" })).ok).toBe(false);
  });
});
