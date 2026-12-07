import type { StoreProduct } from "./schema";

/**
 * Which Stripe Tax product tax code applies to each store line.
 *
 * Stripe Tax decides taxability and rates for every US jurisdiction (state,
 * county, city and special district) from the product tax code and the
 * customer's address. Nothing in this repository holds a rate.
 *
 * No code is hard-wired here either: a wrong code means wrong tax. Codes come
 * from the Hub catalog (a per-SKU `taxCode`) or, until the Hub carries them,
 * from STRIPE_TAX_CODES_JSON, an object of store category -> code that DE's
 * tax adviser has confirmed. A line with no code is not sold online; the cart
 * goes to a quote instead. docs/STORE-STRIPE-CHECKOUT.md lists the proposed
 * codes for review.
 *
 * Communications services (hosted voice and UCaaS seats) carry telecom taxes
 * and regulatory fees (911, universal service and similar) that Stripe Tax
 * does not calculate, so they are never sold through this path.
 */

export type StoreCategory = StoreProduct["category"];

export const STRIPE_TAX_CODE_PATTERN = /^txcd_\d{8}$/;

/** Categories that are never charged through Stripe Tax. */
export const COMMUNICATIONS_TAX_CATEGORIES: ReadonlySet<string> = new Set<string>(["ucaas_subscriptions"]);

export function parseStripeTaxCodes(raw: string | undefined | null): Record<string, string> {
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    const out: Record<string, string> = {};
    for (const [category, code] of Object.entries(parsed)) {
      if (typeof code === "string" && STRIPE_TAX_CODE_PATTERN.test(code)) out[category] = code;
    }
    return out;
  } catch {
    return {};
  }
}

export type TaxCodeDecision =
  | { ok: true; taxCode: string; source: "hub_catalog" | "configured_category" }
  | { ok: false; reason: "communications_tax" | "no_tax_code" };

export function resolveStripeTaxCode(
  line: { sku: string; category: string },
  sources: { hubTaxCodes?: Record<string, string>; categoryCodes?: Record<string, string> },
): TaxCodeDecision {
  if (COMMUNICATIONS_TAX_CATEGORIES.has(line.category)) return { ok: false, reason: "communications_tax" };
  const fromHub = sources.hubTaxCodes?.[line.sku];
  if (fromHub && STRIPE_TAX_CODE_PATTERN.test(fromHub)) return { ok: true, taxCode: fromHub, source: "hub_catalog" };
  const fromCategory = sources.categoryCodes?.[line.category];
  if (fromCategory && STRIPE_TAX_CODE_PATTERN.test(fromCategory)) {
    return { ok: true, taxCode: fromCategory, source: "configured_category" };
  }
  return { ok: false, reason: "no_tax_code" };
}
