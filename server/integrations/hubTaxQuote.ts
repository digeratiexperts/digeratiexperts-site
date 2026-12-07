import { randomUUID } from "node:crypto";
import { buildSignedHeaders, outboundSecret } from "./deSyncAuth";
import { hubOrigin } from "./techSalesClient";
import type { ShippingAddress } from "./hubShippingQuote";

/**
 * The Hub's sales tax quote (POST /api/integrations/v1/website/tax-quote,
 * website HMAC).
 *
 * This is the free path: the Hub applies its SST taxability matrix and state
 * DOR guidance. The site never computes a rate or invents a tax code. A
 * missing, malformed or implausible answer is treated as no quote, and
 * checkout does not take payment.
 *
 * Off until STORE_TAX_SOURCE=hub. The default remains Stripe Tax.
 */

export const TAX_QUOTE_PATH = "/api/integrations/v1/website/tax-quote";
export const HUB_TAX_UNAVAILABLE = "TAX_RATE_UNAVAILABLE" as const;

export type StoreTaxSource = "stripe" | "hub";

/** Stripe Tax stays the default. `hub` is the Hub tax quote, when that service is on. */
export function storeTaxSource(env: NodeJS.ProcessEnv | Record<string, string | undefined> = process.env): StoreTaxSource {
  return (env.STORE_TAX_SOURCE || "").trim().toLowerCase() === "hub" ? "hub" : "stripe";
}

export interface HubTaxQuoteLine {
  lineId: string;
  sku: string;
  description: string;
  quantity: number;
  amountCents: number;
  /** Hub or catalog taxability hint, when one was published. Never invented here. */
  taxCode?: string | null;
}

export interface HubTaxQuoteInput {
  address: ShippingAddress;
  addressSource: "billing" | "shipping";
  lines: HubTaxQuoteLine[];
  shippingCents?: number;
}

export interface HubTaxBreakdown {
  jurisdiction: string;
  taxCents: number;
  reason: string | null;
}

export interface HubTaxQuote {
  quoteId: string;
  expiresAt: string;
  subtotalCents: number;
  taxCents: number;
  totalCents: number;
  payable: boolean;
  breakdown: HubTaxBreakdown[];
}

export type TaxQuoteResult =
  | { ok: true; quote: HubTaxQuote }
  | { ok: false; status: number; code: typeof HUB_TAX_UNAVAILABLE; message: string };

const UNAVAILABLE: Extract<TaxQuoteResult, { ok: false }> = {
  ok: false,
  status: 503,
  code: HUB_TAX_UNAVAILABLE,
  message: "Sales tax could not be calculated right now, so payment was not taken. Try again shortly.",
};

const int = (v: unknown): number | null => (typeof v === "number" && Number.isSafeInteger(v) && v >= 0 ? v : null);

function hubAddress(a: ShippingAddress) {
  return {
    street1: a.line1,
    ...(a.line2 ? { street2: a.line2 } : {}),
    city: a.city,
    region: a.state,
    postalCode: a.postalCode,
    country: "US",
  };
}

/** Checks the Hub's answer; anything unexpected is treated as no quote. */
export function parseHubTaxQuote(raw: unknown, expectedSubtotalCents: number): HubTaxQuote | null {
  if (!raw || typeof raw !== "object") return null;
  const body = raw as Record<string, unknown>;
  const subtotalCents = int(body.subtotalCents);
  const taxCents = int(body.taxCents);
  const totalCents = int(body.totalCents);
  if (subtotalCents === null || taxCents === null || totalCents === null) return null;
  if (subtotalCents !== expectedSubtotalCents || totalCents !== subtotalCents + taxCents) return null;
  // A combined rate above 20% is not a US sales tax result; treat it as an error.
  if (subtotalCents > 0 && taxCents / subtotalCents > 0.2) return null;
  if (body.payable === false) return null;
  const breakdown: HubTaxBreakdown[] = [];
  if (body.breakdown !== undefined) {
    if (!Array.isArray(body.breakdown)) return null;
    for (const row of body.breakdown) {
      if (!row || typeof row !== "object") return null;
      const r = row as Record<string, unknown>;
      const amount = int(r.taxCents);
      if (amount === null) return null;
      breakdown.push({
        jurisdiction: typeof r.jurisdiction === "string" && r.jurisdiction.trim() ? r.jurisdiction : "US",
        taxCents: amount,
        reason: typeof r.reason === "string" ? r.reason : null,
      });
    }
  }
  return {
    quoteId: typeof body.quoteId === "string" && body.quoteId.trim() ? body.quoteId.trim() : "",
    expiresAt: typeof body.expiresAt === "string" ? body.expiresAt : "",
    subtotalCents,
    taxCents,
    totalCents,
    payable: true,
    breakdown,
  };
}

export async function requestHubTaxQuote(
  input: HubTaxQuoteInput,
  options: { fetchImpl?: typeof fetch; origin?: string | null; secret?: string; timeoutMs?: number } = {},
): Promise<TaxQuoteResult> {
  const expectedSubtotal = input.lines.reduce((sum, line) => sum + line.amountCents, 0) + (input.shippingCents ?? 0);
  if (input.lines.length === 0) {
    return { ok: false, status: 503, code: HUB_TAX_UNAVAILABLE, message: "Sales tax needs at least one item." };
  }
  const origin = options.origin === undefined ? hubOrigin() : options.origin;
  const secret = options.secret ?? (origin ? outboundSecret("website_to_hub", TAX_QUOTE_PATH) : "");
  if (!origin || !secret) return UNAVAILABLE;

  const body = JSON.stringify({
    addressSource: input.addressSource,
    address: hubAddress(input.address),
    lines: input.lines.map((line) => ({
      lineId: line.lineId,
      sku: line.sku,
      description: line.description,
      quantity: line.quantity,
      amountCents: line.amountCents,
      ...(line.taxCode ? { taxCode: line.taxCode } : {}),
    })),
    ...(input.shippingCents ? { shippingCents: input.shippingCents } : {}),
  });
  const headers = buildSignedHeaders({
    method: "POST",
    path: TAX_QUOTE_PATH,
    eventId: randomUUID(),
    source: "website",
    body,
    secret,
  });
  try {
    const res = await (options.fetchImpl ?? fetch)(`${origin}${TAX_QUOTE_PATH}`, {
      method: "POST",
      headers: { ...headers, Accept: "application/json" },
      body,
      signal: AbortSignal.timeout(options.timeoutMs ?? 8000),
    });
    const json: unknown = await res.json().catch(() => null);
    if (!res.ok) return UNAVAILABLE;
    const quote = parseHubTaxQuote(json, expectedSubtotal);
    return quote ? { ok: true, quote } : UNAVAILABLE;
  } catch (error) {
    console.warn("[tax-quote] request failed:", error instanceof Error ? error.message : String(error));
    return UNAVAILABLE;
  }
}
