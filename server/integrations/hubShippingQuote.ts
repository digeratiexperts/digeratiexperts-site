import { randomUUID } from "node:crypto";
import { buildSignedHeaders, outboundSecret } from "./deSyncAuth";
import { hubOrigin } from "./techSalesClient";
import type { HubBatteryDesign, HubDeviceClass, HubTaxCategory } from "@shared/storeHubCatalog";
import { HUB_SUPPLIED_TAX_CATEGORIES } from "@shared/storeHubCatalog";
import { blockedStoreRegions, buyerStateNotServedMessage } from "@shared/storeStateBlocklist";

/**
 * The Hub's shipping quote for an order with hardware
 * (POST /api/integrations/v1/website/shipping-quote, website HMAC).
 *
 * The Hub returns the shipping charge and each state fee as its own line
 * (Colorado retail delivery fee, Minnesota road improvement fee, California
 * electronic waste fee). The site shows them as returned and never computes
 * one itself. A quote that is not payable is never charged.
 */

export const SHIPPING_QUOTE_PATH = "/api/integrations/v1/website/shipping-quote";

export interface ShippingAddress {
  line1: string;
  line2?: string | null;
  city: string;
  state: string;
  postalCode: string;
}

export interface ShippingQuoteInput {
  shipTo: ShippingAddress;
  billTo?: ShippingAddress | null;
  shippingMethod?: string | null;
  lines: Array<{
    lineId: string;
    sku: string;
    description: string;
    quantity: number;
    unitAmountCents: number;
    deviceClass: string;
    screenInches?: number;
    batteryDesign?: HubBatteryDesign | string;
    taxCategory?: HubTaxCategory | string;
  }>;
}

export interface HubShippingMethod {
  key: string;
  label: string;
  amountCents: number;
  transitDays?: string;
}

export interface HubFeeLine {
  lineId: string;
  kind: string;
  region: string;
  label: string;
  status: string;
  amountCents: number;
  quantity: number;
}

export interface HubShippingQuote {
  quoteId: string;
  expiresAt: string;
  methods: HubShippingMethod[];
  selected: HubShippingMethod | null;
  fees: HubFeeLine[];
  shippingCents: number;
  feeCents: number;
  totalCents: number;
  payable: boolean;
  holds: string[];
}

export type ShippingQuoteResult =
  | { ok: true; quote: HubShippingQuote }
  | {
      ok: false;
      status: number;
      /** STATE_NOT_SERVED, SHIPPING_QUOTE_UNAVAILABLE or SHIPPING_QUOTE_INVALID. */
      code: string;
      /** Approved notice for CA/NY/MA/HI; the Hub's wording otherwise. */
      message: string;
      blockedRegions?: string[];
    };

const UNAVAILABLE: Extract<ShippingQuoteResult, { ok: false }> = {
  ok: false,
  status: 503,
  code: "SHIPPING_QUOTE_UNAVAILABLE",
  message: "Shipping and fees cannot be quoted right now, so nothing was charged. Request a quote instead.",
};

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

const int = (v: unknown): number | null => (typeof v === "number" && Number.isSafeInteger(v) && v >= 0 ? v : null);

function method(raw: any): HubShippingMethod | null {
  const amount = int(raw?.amountCents);
  if (!raw || typeof raw.key !== "string" || typeof raw.label !== "string" || amount === null) return null;
  return { key: raw.key, label: raw.label, amountCents: amount, ...(typeof raw.transitDays === "string" ? { transitDays: raw.transitDays } : {}) };
}

/** Checks the Hub's answer; anything unexpected is treated as no quote. */
export function parseShippingQuote(raw: any): HubShippingQuote | null {
  if (!raw || typeof raw !== "object") return null;
  const methods = Array.isArray(raw.shipping?.methods) ? raw.shipping.methods.map(method) : [];
  if (methods.some((m: unknown) => m === null)) return null;
  const selected = raw.shipping?.selected == null ? null : method(raw.shipping.selected);
  if (raw.shipping?.selected != null && !selected) return null;
  if (!Array.isArray(raw.fees)) return null;
  const fees: HubFeeLine[] = [];
  for (const f of raw.fees) {
    const amount = int(f?.amountCents);
    if (!f || typeof f.lineId !== "string" || typeof f.label !== "string" || typeof f.status !== "string" || amount === null) return null;
    fees.push({
      lineId: f.lineId,
      kind: String(f.kind ?? ""),
      region: String(f.region ?? ""),
      label: f.label,
      status: f.status,
      amountCents: amount,
      quantity: int(f.quantity) ?? 1,
    });
  }
  const shippingCents = int(raw.shippingCents);
  const feeCents = int(raw.feeCents);
  const totalCents = int(raw.totalCents);
  if (shippingCents === null || feeCents === null || totalCents === null || typeof raw.payable !== "boolean" || !Array.isArray(raw.holds)) return null;
  // The charged lines must add up to the totals the Hub states, and to what the selected method costs.
  const charged = fees.reduce((sum, f) => sum + (f.status === "charged" ? f.amountCents : 0), 0);
  if (charged !== feeCents || shippingCents + feeCents !== totalCents || shippingCents !== (selected?.amountCents ?? 0)) return null;
  return {
    quoteId: String(raw.quoteId ?? ""),
    expiresAt: String(raw.expiresAt ?? ""),
    methods: methods as HubShippingMethod[],
    selected,
    fees,
    shippingCents,
    feeCents,
    totalCents,
    payable: raw.payable,
    holds: raw.holds.filter((h: unknown): h is string => typeof h === "string"),
  };
}

export async function requestHubShippingQuote(
  input: ShippingQuoteInput,
  options: { fetchImpl?: typeof fetch; origin?: string | null; secret?: string; timeoutMs?: number } = {},
): Promise<ShippingQuoteResult> {
  const origin = options.origin === undefined ? hubOrigin() : options.origin;
  const secret = options.secret ?? (origin ? outboundSecret("website_to_hub", SHIPPING_QUOTE_PATH) : "");
  if (!origin || !secret) return UNAVAILABLE;

  const body = JSON.stringify({
    shipTo: hubAddress(input.shipTo),
    ...(input.billTo ? { billTo: hubAddress(input.billTo) } : {}),
    ...(input.shippingMethod ? { shippingMethod: input.shippingMethod } : {}),
    lines: input.lines
      .filter((l) => !l.taxCategory || !HUB_SUPPLIED_TAX_CATEGORIES.has(l.taxCategory as any))
      .map((l) => ({
      lineId: l.lineId,
      sku: l.sku,
      description: l.description,
      taxCategory: l.taxCategory || "hardware",
      quantity: l.quantity,
      unitAmountCents: l.unitAmountCents,
      deviceClass: l.deviceClass,
      ...(l.screenInches !== undefined ? { screenInches: l.screenInches } : {}),
      ...(l.batteryDesign ? { batteryDesign: l.batteryDesign } : {}),
    })),
  });
  const headers = buildSignedHeaders({
    method: "POST",
    path: SHIPPING_QUOTE_PATH,
    eventId: randomUUID(),
    source: "website",
    body,
    secret,
  });
  try {
    const res = await (options.fetchImpl ?? fetch)(`${origin}${SHIPPING_QUOTE_PATH}`, {
      method: "POST",
      headers: { ...headers, Accept: "application/json" },
      body,
      signal: AbortSignal.timeout(options.timeoutMs ?? 8000),
    });
    const json: any = await res.json().catch(() => null);
    if (res.status === 409 && json?.code === "state_not_served") {
      const blockedRegions = blockedStoreRegions(json.blockedRegions);
      return {
        ok: false,
        status: 409,
        code: "STATE_NOT_SERVED",
        message: buyerStateNotServedMessage({
          blockedRegions,
          blockedItemTypes: json.blockedItemTypes,
          hubError: typeof json.error === "string" ? json.error : null,
        }),
        blockedRegions: blockedRegions.length ? blockedRegions : undefined,
      };
    }
    if (!res.ok) return UNAVAILABLE;
    const quote = parseShippingQuote(json);
    return quote ? { ok: true, quote } : { ...UNAVAILABLE, code: "SHIPPING_QUOTE_INVALID" };
  } catch (error) {
    console.warn("[shipping-quote] request failed:", error instanceof Error ? error.message : String(error));
    return UNAVAILABLE;
  }
}
