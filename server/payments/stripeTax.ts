import type { StripeClient } from "./stripeApi";

/**
 * Sales tax through Stripe Tax, fail-closed.
 *
 * Stripe Tax works out every US jurisdiction from the address and each line's
 * product tax code. It only collects where DE has an active registration in
 * Stripe; anywhere else it answers zero, which is correct for a state where DE
 * is not registered. If the account has no active US registration at all, a
 * zero answer would be wrong everywhere, so the quote is refused instead.
 *
 * Any error answers TAX_RATE_UNAVAILABLE and checkout does not take payment.
 */

export const STRIPE_TAX_UNAVAILABLE = "TAX_RATE_UNAVAILABLE" as const;

export interface StripeTaxLine {
  reference: string;
  amountCents: number;
  quantity: number;
  taxCode: string;
}

export interface StripeTaxAddress {
  line1: string;
  line2?: string | null;
  city: string;
  state: string;
  postalCode: string;
}

export type StripeTaxQuote =
  | {
      ok: true;
      calculationId: string;
      subtotalCents: number;
      taxCents: number;
      totalCents: number;
      /** Jurisdictions and reasons, for the order note. Never shown as a rate table. */
      breakdown: Array<{ jurisdiction: string; taxCents: number; reason: string | null }>;
    }
  | { ok: false; code: typeof STRIPE_TAX_UNAVAILABLE; error: string };

const REGISTRATION_TTL_MS = 10 * 60 * 1000;
let registrationCache: { at: number; active: boolean } | null = null;

export function resetStripeTaxRegistrationCache(): void {
  registrationCache = null;
}

async function hasActiveUsRegistration(client: StripeClient, now: number): Promise<boolean> {
  if (registrationCache && now - registrationCache.at < REGISTRATION_TTL_MS) return registrationCache.active;
  const list = await client.request<{ data?: Array<{ country?: string; status?: string }> }>(
    "GET",
    "/v1/tax/registrations",
    { status: "active", limit: 100 },
  );
  const active = Array.isArray(list.data) && list.data.some((r) => r.country === "US" && r.status === "active");
  registrationCache = { at: now, active };
  return active;
}

function unavailable(error: string): StripeTaxQuote {
  return { ok: false, code: STRIPE_TAX_UNAVAILABLE, error };
}

export async function quoteStripeTax(
  client: StripeClient,
  input: {
    lines: StripeTaxLine[];
    /** Shipping, taxed under its own product tax code. */
    shipping?: { amountCents: number; taxCode: string } | null;
    address: StripeTaxAddress;
    addressSource: "billing" | "shipping";
  },
  options: { now?: () => number } = {},
): Promise<StripeTaxQuote> {
  if (input.lines.length === 0) return unavailable("Sales tax needs at least one item.");
  try {
    if (!(await hasActiveUsRegistration(client, (options.now ?? Date.now)()))) {
      return unavailable("Sales tax is not set up yet, so online payment is paused. Request a quote instead.");
    }
    const calc = await client.request<any>("POST", "/v1/tax/calculations", {
      currency: "usd",
      line_items: input.lines.map((line) => ({
        amount: line.amountCents,
        quantity: line.quantity,
        reference: line.reference,
        tax_code: line.taxCode,
        tax_behavior: "exclusive",
      })),
      customer_details: {
        address: {
          line1: input.address.line1,
          line2: input.address.line2 || undefined,
          city: input.address.city,
          state: input.address.state,
          postal_code: input.address.postalCode,
          country: "US",
        },
        address_source: input.addressSource,
      },
      ...(input.shipping
        ? { shipping_cost: { amount: input.shipping.amountCents, tax_code: input.shipping.taxCode, tax_behavior: "exclusive" } }
        : {}),
      expand: ["line_items"],
    });

    const subtotalCents = input.lines.reduce((sum, line) => sum + line.amountCents, 0) + (input.shipping?.amountCents ?? 0);
    const taxCents = Number(calc?.tax_amount_exclusive);
    const totalCents = Number(calc?.amount_total);
    if (
      typeof calc?.id !== "string" ||
      !Number.isSafeInteger(taxCents) ||
      taxCents < 0 ||
      !Number.isSafeInteger(totalCents) ||
      totalCents !== subtotalCents + taxCents
    ) {
      return unavailable("Sales tax could not be confirmed for this cart.");
    }
    // A combined rate above 20% is not a US sales tax result; treat it as an error.
    if (subtotalCents > 0 && taxCents / subtotalCents > 0.2) {
      return unavailable("Sales tax could not be confirmed for this cart.");
    }

    const breakdown = Array.isArray(calc.tax_breakdown)
      ? calc.tax_breakdown.map((row: any) => ({
          jurisdiction: [row?.tax_rate_details?.state, row?.tax_rate_details?.tax_type].filter(Boolean).join(" ") || "US",
          taxCents: Number(row?.amount) || 0,
          reason: typeof row?.taxability_reason === "string" ? row.taxability_reason : null,
        }))
      : [];
    return { ok: true, calculationId: calc.id, subtotalCents, taxCents, totalCents, breakdown };
  } catch (error) {
    console.warn("[stripe-tax] calculation failed:", error instanceof Error ? error.message : String(error));
    return unavailable("Sales tax could not be calculated right now, so payment was not taken. Try again shortly.");
  }
}
