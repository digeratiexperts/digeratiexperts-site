import { randomUUID } from "node:crypto";
import { buildSignedHeaders, outboundSecret } from "./deSyncAuth";
import { hubOrigin } from "./techSalesClient";
import type { ShippingAddress } from "./hubShippingQuote";
import {
  HUB_SUPPLIED_TAX_CATEGORIES,
  type HubBatteryDesign,
  type HubDeviceClass,
  type HubTaxCategory,
} from "@shared/storeHubCatalog";
import {
  STORE_STATE_NOT_SERVED_MESSAGE,
  blockedStoreRegions,
  buyerStateNotServedMessage,
} from "@shared/storeStateBlocklist";

/**
 * The Hub's sales tax quote (POST /api/integrations/v1/website/tax-quote,
 * website HMAC).
 *
 * The site sends goods and services only. It never sends shipping,
 * delivery_fee, ewaste_fee, covered_electronic_device_fee or battery_fee
 * lines — the Hub adds those and the site renders what comes back. Labor
 * lines use labor_remote or labor_onsite when the location is known.
 *
 * Off until STORE_TAX_SOURCE=hub. The default remains Stripe Tax. A missing,
 * malformed, held or implausible answer is treated as no quote, and checkout
 * does not take payment.
 */

export const TAX_QUOTE_PATH = "/api/integrations/v1/website/tax-quote";
export const HUB_TAX_UNAVAILABLE = "TAX_RATE_UNAVAILABLE" as const;
export const TAX_QUOTE_ON_HOLD = "TAX_QUOTE_ON_HOLD" as const;

export const TAX_QUOTE_ON_HOLD_COPY =
  "This order needs a review before payment can be taken. Nothing was charged. Request a quote and Digerati Experts will follow up.";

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
  taxCategory?: HubTaxCategory;
  deviceClass?: HubDeviceClass;
  screenInches?: number;
  batteryDesign?: HubBatteryDesign;
}

export interface HubTaxQuoteInput {
  address: ShippingAddress;
  addressSource: "billing" | "shipping";
  lines: HubTaxQuoteLine[];
}

export interface HubTaxBreakdown {
  jurisdiction: string;
  taxCents: number;
  reason: string | null;
}

export interface HubTaxFeeLine {
  lineId: string;
  taxCategory?: string;
  feeKind?: string;
  taxableAmountCents?: number;
  taxCents: number;
  feeCents: number;
}

export interface HubTaxQuote {
  quoteId: string;
  expiresAt: string;
  subtotalCents: number;
  taxCents: number;
  feeCents: number;
  totalCents: number;
  payable: boolean;
  breakdown: HubTaxBreakdown[];
  fees: HubTaxFeeLine[];
}

export type TaxQuoteResult =
  | { ok: true; quote: HubTaxQuote }
  | { ok: false; status: number; code: typeof HUB_TAX_UNAVAILABLE; message: string }
  | { ok: false; status: 409; code: typeof TAX_QUOTE_ON_HOLD; message: string; holds: string[] }
  | { ok: false; status: 409; code: "STATE_NOT_SERVED"; message: string; blockedRegions?: string[] };

const UNAVAILABLE: Extract<TaxQuoteResult, { ok: false; code: typeof HUB_TAX_UNAVAILABLE }> = {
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

export function goodsLinesForTaxQuote(lines: HubTaxQuoteLine[]): HubTaxQuoteLine[] {
  return lines.filter((line) => !line.taxCategory || !HUB_SUPPLIED_TAX_CATEGORIES.has(line.taxCategory));
}

/** Checks the Hub's answer; anything unexpected is treated as no quote. */
export function parseHubTaxQuote(raw: unknown, expectedGoodsCents: number): HubTaxQuote | null {
  if (!raw || typeof raw !== "object") return null;
  const body = raw as Record<string, unknown>;
  const subtotalCents = int(body.subtotalCents);
  const taxCents = int(body.taxCents);
  const totalCents = int(body.totalCents);
  const feeCents = body.feeCents === undefined ? 0 : int(body.feeCents);
  if (subtotalCents === null || taxCents === null || totalCents === null || feeCents === null) return null;
  if (totalCents !== subtotalCents + taxCents + feeCents) return null;
  // Goods-only quotes match the cart; the Hub may also fold in shipping it added.
  if (subtotalCents < expectedGoodsCents) return null;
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
  const fees: HubTaxFeeLine[] = [];
  if (body.fees !== undefined) {
    if (!Array.isArray(body.fees)) return null;
    for (const row of body.fees) {
      if (!row || typeof row !== "object") return null;
      const r = row as Record<string, unknown>;
      const feeAmount = int(r.feeCents);
      const taxAmount = r.taxCents === undefined ? 0 : int(r.taxCents);
      if (feeAmount === null || taxAmount === null || typeof r.lineId !== "string") return null;
      fees.push({
        lineId: r.lineId,
        taxCategory: typeof r.taxCategory === "string" ? r.taxCategory : undefined,
        feeKind: typeof r.feeKind === "string" ? r.feeKind : undefined,
        taxableAmountCents: int(r.taxableAmountCents) ?? undefined,
        taxCents: taxAmount,
        feeCents: feeAmount,
      });
    }
  }
  return {
    quoteId: typeof body.quoteId === "string" && body.quoteId.trim() ? body.quoteId.trim() : "",
    expiresAt: typeof body.expiresAt === "string" ? body.expiresAt : "",
    subtotalCents,
    taxCents,
    feeCents,
    totalCents,
    payable: true,
    breakdown,
    fees,
  };
}

function holdCodes(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter((h): h is string => typeof h === "string" && h.trim().length > 0);
}

export async function requestHubTaxQuote(
  input: HubTaxQuoteInput,
  options: { fetchImpl?: typeof fetch; origin?: string | null; secret?: string; timeoutMs?: number } = {},
): Promise<TaxQuoteResult> {
  const lines = goodsLinesForTaxQuote(input.lines);
  const expectedGoods = lines.reduce((sum, line) => sum + line.amountCents, 0);
  if (lines.length === 0) {
    return { ok: false, status: 503, code: HUB_TAX_UNAVAILABLE, message: "Sales tax needs at least one item." };
  }
  const origin = options.origin === undefined ? hubOrigin() : options.origin;
  const secret = options.secret ?? (origin ? outboundSecret("website_to_hub", TAX_QUOTE_PATH) : "");
  if (!origin || !secret) return UNAVAILABLE;

  const body = JSON.stringify({
    addressSource: input.addressSource,
    address: hubAddress(input.address),
    lines: lines.map((line) => ({
      lineId: line.lineId,
      sku: line.sku,
      description: line.description,
      quantity: line.quantity,
      amountCents: line.amountCents,
      unitAmountCents: line.quantity > 0 ? Math.round(line.amountCents / line.quantity) : line.amountCents,
      ...(line.taxCode ? { taxCode: line.taxCode } : {}),
      ...(line.taxCategory ? { taxCategory: line.taxCategory } : {}),
      ...(line.deviceClass ? { deviceClass: line.deviceClass } : {}),
      ...(line.screenInches !== undefined ? { screenInches: line.screenInches } : {}),
      ...(line.batteryDesign ? { batteryDesign: line.batteryDesign } : {}),
    })),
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
    const payload = json && typeof json === "object" ? (json as Record<string, unknown>) : {};
    if (res.status === 409 && payload.code === "tax_quote_on_hold") {
      return {
        ok: false,
        status: 409,
        code: TAX_QUOTE_ON_HOLD,
        message: TAX_QUOTE_ON_HOLD_COPY,
        holds: holdCodes(payload.holds),
      };
    }
    if (res.status === 409 && payload.code === "state_not_served") {
      const blockedRegions = blockedStoreRegions(payload.blockedRegions);
      return {
        ok: false,
        status: 409,
        code: "STATE_NOT_SERVED",
        message: buyerStateNotServedMessage({
          blockedRegions,
          blockedItemTypes: payload.blockedItemTypes,
          hubError: typeof payload.error === "string" ? payload.error : null,
        }),
        blockedRegions: blockedRegions.length ? blockedRegions : undefined,
      };
    }
    if (!res.ok) return UNAVAILABLE;
    const quote = parseHubTaxQuote(json, expectedGoods);
    return quote ? { ok: true, quote } : UNAVAILABLE;
  } catch (error) {
    console.warn("[tax-quote] request failed:", error instanceof Error ? error.message : String(error));
    return UNAVAILABLE;
  }
}

export { STORE_STATE_NOT_SERVED_MESSAGE };

