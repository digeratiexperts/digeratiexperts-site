/**
 * The store's view of a Hub order fulfillment record
 * (GET /api/integrations/v1/orders/:orderId/fulfillment, version 1).
 *
 * The Hub is the one source for where an order stands after payment. The site
 * shows the state, the buyer-safe message, and any tracking the Hub already
 * published. It does not invent a shipment or name a distributor.
 *
 * States the Hub sends today: accepted, sourcing, processing, shipped, delayed
 * (with a neutral buyerMessage), fulfilled. awaiting_payment and cancelled are
 * accepted if they appear later; the Hub does not send them yet. An unknown
 * state falls back to processing so the site never claims shipped, delivered
 * or cancelled on its own. estimatedDeliveryDate is optional and not sent yet.
 */

export type HubFulfillmentState =
  | "awaiting_payment"
  | "accepted"
  | "sourcing"
  | "processing"
  | "shipped"
  | "delayed"
  | "fulfilled"
  | "cancelled";

/** States the Hub publishes on this contract today. */
export const HUB_FULFILLMENT_STATES_SENT = [
  "accepted",
  "sourcing",
  "processing",
  "shipped",
  "delayed",
  "fulfilled",
] as const satisfies readonly HubFulfillmentState[];

const STATES = new Set<string>([
  "awaiting_payment",
  "accepted",
  "sourcing",
  "processing",
  "shipped",
  "delayed",
  "fulfilled",
  "cancelled",
]);

/** Safe display state when the Hub sends a value this parser does not know. */
export const HUB_FULFILLMENT_UNKNOWN_FALLBACK: HubFulfillmentState = "processing";

export const HUB_FULFILLMENT_LABELS: Record<HubFulfillmentState, string> = {
  awaiting_payment: "Waiting for payment",
  accepted: "Order accepted",
  sourcing: "We're getting this ready",
  processing: "Processing",
  shipped: "Shipped",
  delayed: "There's a delay",
  fulfilled: "Delivered",
  cancelled: "Cancelled",
};

export interface HubFulfillmentShipment {
  carrier: string;
  trackingNumber: string;
  /** ISO-8601 timestamp when the Hub sent a usable one; otherwise null. */
  shippedAt: string | null;
}

export interface HubOrderFulfillment {
  version: 1;
  orderId: string;
  state: HubFulfillmentState;
  updatedAt: string | null;
  buyerMessage: string | null;
  shipments: HubFulfillmentShipment[];
  /** Optional; the Hub does not send this yet. */
  estimatedDeliveryDate: string | null;
}

function text(value: unknown, max = 200): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > max) return null;
  return trimmed;
}

/** Accept a Hub ISO timestamp; drop values that are not a usable date-time or date. */
function isoTimestamp(value: unknown, max = 40): string | null {
  const raw = text(value, max);
  if (!raw) return null;
  if (!/^\d{4}-\d{2}-\d{2}(?:[T ].+)?$/.test(raw)) return null;
  const ms = Date.parse(raw);
  if (!Number.isFinite(ms)) return null;
  return raw;
}

function shipmentsOf(raw: unknown): HubFulfillmentShipment[] {
  if (!Array.isArray(raw)) return [];
  const out: HubFulfillmentShipment[] = [];
  for (const row of raw) {
    if (!row || typeof row !== "object") continue;
    const s = row as Record<string, unknown>;
    const carrier = text(s.carrier, 80);
    const trackingNumber = text(s.trackingNumber, 80);
    if (!carrier || !trackingNumber) continue;
    out.push({
      carrier,
      trackingNumber,
      shippedAt: isoTimestamp(s.shippedAt, 40),
    });
  }
  return out;
}

/**
 * A version 1 fulfillment record, or null when the Hub has not published one
 * we can trust. Supplier and cost fields are ignored. An unknown state is
 * kept as a valid record with a safe processing fallback.
 */
export function parseHubOrderFulfillment(raw: unknown): HubOrderFulfillment | null {
  if (!raw || typeof raw !== "object") return null;
  const body = raw as Record<string, unknown>;
  if (body.version !== 1) return null;
  if (body.source !== undefined && body.source !== "hub") return null;
  const orderId = text(body.orderId, 120);
  if (!orderId) return null;
  const rawState = typeof body.state === "string" ? body.state : "";
  const state: HubFulfillmentState = STATES.has(rawState)
    ? (rawState as HubFulfillmentState)
    : HUB_FULFILLMENT_UNKNOWN_FALLBACK;
  return {
    version: 1,
    orderId,
    state,
    updatedAt: isoTimestamp(body.updatedAt, 40) ?? text(body.updatedAt, 40),
    buyerMessage: text(body.buyerMessage, 280),
    shipments: shipmentsOf(body.shipments),
    estimatedDeliveryDate: text(body.estimatedDeliveryDate, 40),
  };
}

export function buyerFulfillmentCopy(record: HubOrderFulfillment | null | undefined): string | null {
  if (!record) return null;
  return HUB_FULFILLMENT_LABELS[record.state] ?? null;
}

/** Buyer-safe JSON: no supplier, cost or internal routing fields. */
export function toPublicFulfillmentJson(record: HubOrderFulfillment): {
  orderId: string;
  state: HubFulfillmentState;
  label: string;
  updatedAt: string | null;
  buyerMessage: string | null;
  shipments: HubFulfillmentShipment[];
  estimatedDeliveryDate: string | null;
} {
  return {
    orderId: record.orderId,
    state: record.state,
    label: HUB_FULFILLMENT_LABELS[record.state],
    updatedAt: record.updatedAt,
    buyerMessage: record.buyerMessage,
    shipments: record.shipments,
    estimatedDeliveryDate: record.estimatedDeliveryDate,
  };
}
