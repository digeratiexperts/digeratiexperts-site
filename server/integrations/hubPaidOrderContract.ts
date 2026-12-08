import { createHmac, timingSafeEqual } from "crypto";
import { z } from "zod";

/**
 * Paid store order -> Hub hand-off (de.site.paid-order/v1).
 *
 * The site POSTs one signed request per paid order. The Hub upserts on the
 * order number plus the order status, so a repeat of the same request, or a
 * later status for the same order, never creates a second order.
 * Spec and example: docs/PAID-ORDER-HUB-HANDOFF.md.
 *
 * Nothing here is card data. The payment reference is the processor's opaque
 * payment id.
 */
export const HUB_PAID_ORDER_CONTRACT = "de.site.paid-order/v1";
export const HUB_PAID_ORDER_PATH = "/api/integrations/site/orders/paid";
/** Same scoped secret as every other website -> Hub request. */
export const HUB_PAID_ORDER_SECRET_ENV = "WEBSITE_TO_HUB_SECRET";
export const HUB_PAID_ORDER_REPLAY_WINDOW_MS = 5 * 60 * 1000;

export const HUB_PAID_ORDER_HEADERS = {
  timestamp: "X-DE-Timestamp",
  signature: "X-DE-Signature",
  idempotencyKey: "Idempotency-Key",
} as const;

const text = (max: number) => z.string().min(1).max(max);
const nullableText = (max: number) => z.string().min(1).max(max).nullable();
const cents = z.number().int().min(0).max(100_000_000);
const instant = z.string().datetime({ offset: true });

export const hubPaidOrderAddressSchema = z
  .object({
    name: nullableText(120),
    company: nullableText(200),
    line1: text(200),
    line2: nullableText(200),
    city: text(100),
    state: z.string().regex(/^[A-Z]{2}$/),
    postalCode: z.string().regex(/^\d{5}(-\d{4})?$/),
    country: z.literal("US"),
    phone: nullableText(40),
  })
  .strict();

export const hubPaidOrderLineSchema = z
  .object({
    sku: text(80),
    name: text(200),
    quantity: z.number().int().min(1).max(100_000),
    unitPriceCents: cents,
    lineTotalCents: cents,
    /** The store's own pricing type (one_time, monthly, yearly, per_user, ...). */
    pricingType: text(40),
    billing: z.enum(["one_time", "recurring"]),
    interval: z.enum(["month", "year"]).nullable(),
    fulfillment: z.enum(["none", "ship", "drop_ship"]),
  })
  .strict();

export const hubPaidOrderAcknowledgementSchema = z
  .object({
    id: text(80),
    agreementKey: text(120),
    agreementVersion: text(40),
    scope: text(80),
    signedAt: instant,
    documentSha256: z
      .string()
      .regex(/^[a-f0-9]{64}$/)
      .nullable(),
  })
  .strict();

export const hubPaidOrderSchema = z
  .object({
    contract: z.literal(HUB_PAID_ORDER_CONTRACT),
    /** When the site queued this request. Fixed at queue time, so retries are byte-identical. */
    queuedAt: instant,
    order: z
      .object({
        id: text(80),
        number: text(80),
        status: z.literal("paid"),
        createdAt: instant,
        paidAt: instant,
        currency: z.literal("USD"),
        payment: z
          .object({
            processor: z.string().regex(/^[a-z0-9_]{2,40}$/),
            // An opaque processor id; a bare 13-19 digit number is refused so a card number can never ride here.
            reference: z
              .string()
              .regex(/^(?!\d{13,19}$)[A-Za-z0-9_.:-]{1,120}$/)
              .nullable(),
          })
          .strict(),
      })
      .strict(),
    lineItems: z.array(hubPaidOrderLineSchema).min(1).max(200),
    totals: z
      .object({
        subtotalCents: cents,
        taxCents: cents,
        totalCents: cents,
      })
      .strict(),
    company: z
      .object({
        name: nullableText(200),
        portalClientId: nullableText(80),
        /** The Hub account id (digits) when the site knows it; null for a first-time buyer. */
        hubAccountId: z
          .string()
          .regex(/^[0-9]{1,12}$/)
          .nullable(),
      })
      .strict(),
    contact: z
      .object({
        name: nullableText(120),
        email: z.string().email().max(254),
      })
      .strict(),
    billTo: hubPaidOrderAddressSchema.nullable(),
    /** Required when any line is ship or drop_ship. */
    shipTo: hubPaidOrderAddressSchema.nullable(),
    selection: z
      .object({
        path: nullableText(80),
        kit: nullableText(80),
      })
      .strict(),
    acknowledgements: z.array(hubPaidOrderAcknowledgementSchema).max(50),
  })
  .strict()
  .superRefine((value, ctx) => {
    const needsShipTo = value.lineItems.some((line) => line.fulfillment !== "none");
    if (needsShipTo && !value.shipTo) {
      ctx.addIssue({ code: "custom", path: ["shipTo"], message: "shipTo is required when a line ships" });
    }
  });

export type HubPaidOrder = z.infer<typeof hubPaidOrderSchema>;

/** JSON Schema for the request body, generated from the validator above so the two cannot drift. */
export function hubPaidOrderJsonSchema(): Record<string, unknown> {
  const generated = z.toJSONSchema(hubPaidOrderSchema, { target: "draft-2020-12" }) as Record<string, unknown>;
  return {
    ...generated,
    $id: "https://digeratiexperts.com/schemas/hub-paid-order.v1.json",
    title: "Paid store order (de.site.paid-order/v1)",
    if: {
      properties: {
        lineItems: {
          contains: { properties: { fulfillment: { enum: ["ship", "drop_ship"] } }, required: ["fulfillment"] },
        },
      },
      required: ["lineItems"],
    },
    then: { required: ["shipTo"], properties: { shipTo: { type: "object" } } },
  };
}

/** The upsert key the Hub uses: order number plus status. */
export function hubPaidOrderUpsertKey(order: Pick<HubPaidOrder["order"], "number" | "status">): string {
  return `${order.number}:${order.status}`;
}

/** hex(HMAC-SHA256(secret, timestamp + "." + body)). The body is the exact bytes sent. */
export function signPaidOrderRequest(input: { timestamp: string; body: string; secret: string }): string {
  return createHmac("sha256", input.secret).update(`${input.timestamp}.${input.body}`, "utf8").digest("hex");
}

export function buildPaidOrderHeaders(input: {
  orderId: string;
  body: string;
  secret: string;
  now?: Date;
}): Record<string, string> {
  const timestamp = (input.now ?? new Date()).toISOString();
  return {
    "Content-Type": "application/json",
    Accept: "application/json",
    [HUB_PAID_ORDER_HEADERS.timestamp]: timestamp,
    [HUB_PAID_ORDER_HEADERS.signature]: signPaidOrderRequest({ timestamp, body: input.body, secret: input.secret }),
    [HUB_PAID_ORDER_HEADERS.idempotencyKey]: input.orderId,
  };
}

export type PaidOrderVerification =
  | { ok: true }
  | { ok: false; reason: "missing_headers" | "stale_timestamp" | "bad_signature" | "idempotency_mismatch" };

/**
 * Reference check for the receiving side: headers present, timestamp inside the
 * replay window, signature valid in constant time, and the Idempotency-Key equal
 * to the order id inside the signed body.
 */
export function verifyPaidOrderRequest(input: {
  headers: { timestamp?: string; signature?: string; idempotencyKey?: string };
  body: string;
  secret: string;
  now?: Date;
}): PaidOrderVerification {
  const { timestamp, signature, idempotencyKey } = input.headers;
  if (!timestamp || !signature || !idempotencyKey) return { ok: false, reason: "missing_headers" };

  const sentAt = Date.parse(timestamp);
  const nowMs = (input.now ?? new Date()).getTime();
  if (!Number.isFinite(sentAt) || Math.abs(nowMs - sentAt) > HUB_PAID_ORDER_REPLAY_WINDOW_MS) {
    return { ok: false, reason: "stale_timestamp" };
  }

  const expected = Buffer.from(signPaidOrderRequest({ timestamp, body: input.body, secret: input.secret }));
  const given = Buffer.from(signature);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) {
    return { ok: false, reason: "bad_signature" };
  }

  let orderId: unknown;
  try {
    orderId = (JSON.parse(input.body) as { order?: { id?: unknown } })?.order?.id;
  } catch {
    return { ok: false, reason: "idempotency_mismatch" };
  }
  if (orderId !== idempotencyKey) return { ok: false, reason: "idempotency_mismatch" };
  return { ok: true };
}