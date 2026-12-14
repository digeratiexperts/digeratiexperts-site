import type { StoreOrder } from "@shared/schema";
import { HUB_PAID_ORDER_CONTRACT, hubPaidOrderSchema, type HubPaidOrder } from "./hubPaidOrderContract";

/**
 * Builds the paid-order request body from a store order row. Throws when the
 * order cannot satisfy the contract (for example no buyer email); the caller
 * records that as a failed hand-off so a person fixes it, instead of sending a
 * partial order.
 */

type OrderLineInput = {
  sku?: unknown;
  name?: unknown;
  quantity?: unknown;
  unitPrice?: unknown;
  price?: unknown;
  pricingType?: unknown;
  total?: unknown;
  fulfillment?: unknown;
};

export type PaidOrderAcknowledgement = {
  id: string;
  agreementKey: string;
  agreementVersion: string;
  scope: string;
  signedAt: Date | string;
  documentSha256: string | null;
};

export type PaidOrderSelection = { path: string | null; kit: string | null };

export type PaidOrderSource = Pick<
  StoreOrder,
  | "id"
  | "orderNumber"
  | "paymentMethod"
  | "lineItems"
  | "subtotal"
  | "tax"
  | "total"
  | "billingEmail"
  | "billingName"
  | "billingCompany"
  | "billingAddress"
  | "clientId"
  | "zohoPaymentId"
  | "paidAt"
  | "createdAt"
>;

export function toCents(value: unknown): number {
  const n = typeof value === "number" ? value : Number.parseFloat(String(value ?? ""));
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) : 0;
}

function text(value: unknown): string | null {
  const s = typeof value === "string" ? value.trim() : "";
  return s ? s : null;
}

function iso(value: Date | string | null | undefined): string | null {
  if (!value) return null;
  const d = value instanceof Date ? value : new Date(value);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

const RECURRING_INTERVAL: Record<string, "month" | "year"> = { monthly: "month", yearly: "year" };

/** The store's payment method name to the processor slug the Hub sees. */
export function processorSlug(method: string | null | undefined): string {
  if (method === "zoho") return "zoho_payments";
  return text(method) ?? "unknown";
}

function addressFrom(raw: unknown, who: { name: string | null; company: string | null }) {
  if (!raw || typeof raw !== "object") return null;
  const a = raw as Record<string, unknown>;
  const line1 = text(a.line1);
  const city = text(a.city);
  const state = text(a.state);
  const postalCode = text(a.postalCode);
  if (!line1 || !city || !state || !postalCode) return null;
  return {
    name: who.name,
    company: who.company,
    line1,
    line2: text(a.line2),
    city,
    state,
    postalCode,
    country: "US" as const,
    phone: text(a.phone),
  };
}

/** Newest acknowledgement per agreement and scope that was signed by the time of payment. */
export function acknowledgementsInForce(
  rows: PaidOrderAcknowledgement[],
  paidAt: Date | string | null | undefined,
): PaidOrderAcknowledgement[] {
  const cutoff = paidAt ? new Date(paidAt).getTime() : Number.POSITIVE_INFINITY;
  const newest = new Map<string, PaidOrderAcknowledgement>();
  for (const row of rows) {
    const signed = new Date(row.signedAt).getTime();
    if (!Number.isFinite(signed) || signed > cutoff) continue;
    const key = `${row.agreementKey}|${row.scope}`;
    const prior = newest.get(key);
    if (!prior || signed > new Date(prior.signedAt).getTime()) newest.set(key, row);
  }
  return Array.from(newest.values());
}

export function buildPaidOrderPayload(input: {
  order: PaidOrderSource;
  hubAccountId?: string | null;
  acknowledgements?: PaidOrderAcknowledgement[];
  selection?: PaidOrderSelection | null;
  shipTo?: unknown;
  /** The processor's payment id when it is not stored on the order row (Stripe). */
  paymentReference?: string | null;
  now?: Date;
}): HubPaidOrder {
  const { order } = input;
  const rawLines = Array.isArray(order.lineItems) ? (order.lineItems as OrderLineInput[]) : [];
  const contactName = text(order.billingName);
  const company = text(order.billingCompany);

  const lineItems = rawLines.map((line) => {
    const quantity = Number(line.quantity ?? 1);
    const unitPriceCents = toCents(line.unitPrice ?? line.price);
    const pricingType = text(line.pricingType) ?? "one_time";
    const interval = RECURRING_INTERVAL[pricingType] ?? null;
    const fulfillment = line.fulfillment === "ship" || line.fulfillment === "drop_ship" ? line.fulfillment : "none";
    return {
      sku: text(line.sku) ?? "",
      name: text(line.name) ?? text(line.sku) ?? "",
      quantity,
      unitPriceCents,
      lineTotalCents: line.total == null ? Math.round(unitPriceCents * quantity) : toCents(line.total),
      pricingType,
      billing: interval ? ("recurring" as const) : ("one_time" as const),
      interval,
      fulfillment,
    };
  });

  const shipTo = addressFrom(input.shipTo, { name: contactName, company });
  const paidAt = iso(order.paidAt);

  return hubPaidOrderSchema.parse({
    contract: HUB_PAID_ORDER_CONTRACT,
    queuedAt: (input.now ?? new Date()).toISOString(),
    order: {
      id: order.id,
      number: order.orderNumber,
      status: "paid",
      createdAt: iso(order.createdAt),
      paidAt,
      currency: "USD",
      payment: {
        processor: processorSlug(order.paymentMethod),
        reference: text(input.paymentReference) ?? text(order.zohoPaymentId),
      },
    },
    lineItems,
    totals: {
      subtotalCents: toCents(order.subtotal),
      taxCents: toCents(order.tax),
      totalCents: toCents(order.total),
    },
    company: {
      name: company,
      portalClientId: text(order.clientId),
      hubAccountId: text(input.hubAccountId),
    },
    contact: { name: contactName, email: text(order.billingEmail) ?? "" },
    billTo: addressFrom(order.billingAddress, { name: contactName, company }),
    shipTo,
    selection: { path: input.selection?.path ?? null, kit: input.selection?.kit ?? null },
    acknowledgements: acknowledgementsInForce(input.acknowledgements ?? [], paidAt).map((ack) => ({
      id: ack.id,
      agreementKey: ack.agreementKey,
      agreementVersion: ack.agreementVersion,
      scope: ack.scope,
      signedAt: iso(ack.signedAt),
      documentSha256: ack.documentSha256 ?? null,
    })),
  });
}