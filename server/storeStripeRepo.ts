import { and, eq, inArray } from "drizzle-orm";
import {
  storeOrderAcceptances,
  storeOrderPayments,
  storeOrders,
  stripeWebhookEvents,
  type StoreOrder,
} from "@shared/schema";

/**
 * Storage for the Stripe store checkout (migrations/0030).
 *
 * Orders stay in store_orders. What is specific to the processor lives beside
 * them in store_order_payments, so the order table itself does not change.
 * Acceptances are append-only evidence of what the buyer agreed to.
 */

export interface StoreOrderPaymentRow {
  orderId: string;
  processor: string;
  sessionId: string | null;
  paymentId: string | null;
  taxCalculationId: string | null;
  shipToAddress: unknown;
  selection: { path: string | null; kit: string | null } | null;
}

export interface StoreOrderAcceptanceRow {
  id: string;
  orderId: string;
  agreementKey: string;
  agreementVersion: string;
  acceptedAt: Date;
  userId: string | null;
  ipAddress: string | null;
  userAgent: string | null;
}

export type NewStoreOrder = {
  orderNumber: string;
  userId: string | null;
  clientId: string | null;
  lineItems: unknown[];
  subtotal: string;
  tax: string;
  total: string;
  billingEmail: string;
  billingName: string;
  billingCompany: string | null;
  billingAddress: Record<string, string>;
  notes: string | null;
};

export interface StripeCheckoutRepo {
  createOrder(values: NewStoreOrder, payment: Omit<StoreOrderPaymentRow, "orderId" | "sessionId" | "paymentId">): Promise<StoreOrder>;
  getOrder(id: string): Promise<StoreOrder | null>;
  getPayment(orderId: string): Promise<StoreOrderPaymentRow | null>;
  setSession(orderId: string, sessionId: string): Promise<void>;
  /** awaiting_payment/pending -> paid, once. False when another delivery already did it. */
  markPaid(orderId: string, input: { paymentId: string | null; taxCents: number; totalCents: number; note: string | null; now: Date }): Promise<boolean>;
  /** Moves an unpaid order to another status; false when the order was no longer unpaid. */
  markUnpaid(orderId: string, status: "pending" | "cancelled", note: string, now: Date): Promise<boolean>;
  appendNote(orderId: string, note: string, now: Date): Promise<void>;
  recordAcceptances(rows: Array<Omit<StoreOrderAcceptanceRow, "id">>): Promise<void>;
  listAcceptances(orderId: string): Promise<StoreOrderAcceptanceRow[]>;
  hasEvent(eventId: string): Promise<boolean>;
  recordEvent(eventId: string, type: string, now: Date): Promise<void>;
}

const UNPAID = ["awaiting_payment", "pending"] as const;

function joinNote(existing: string | null | undefined, note: string | null): string | null {
  const parts = [existing?.trim() || "", note?.trim() || ""].filter(Boolean);
  return parts.length ? parts.join(" | ") : null;
}

function centsToMoney(cents: number): string {
  return (cents / 100).toFixed(2);
}

export function createDbStripeCheckoutRepo(db: any): StripeCheckoutRepo {
  const getOrder = async (id: string): Promise<StoreOrder | null> => {
    const [order] = await db.select().from(storeOrders).where(eq(storeOrders.id, id)).limit(1);
    return (order as StoreOrder) || null;
  };
  return {
    async createOrder(values, payment) {
      return db.transaction(async (tx: any) => {
        const [order] = await tx
          .insert(storeOrders)
          .values({ ...values, status: "awaiting_payment", paymentMethod: "stripe" })
          .returning();
        await tx.insert(storeOrderPayments).values({
          orderId: order.id,
          processor: payment.processor,
          taxCalculationId: payment.taxCalculationId,
          shipToAddress: payment.shipToAddress ?? null,
          selection: payment.selection ?? null,
        });
        return order as StoreOrder;
      });
    },
    getOrder,
    async getPayment(orderId) {
      const [row] = await db.select().from(storeOrderPayments).where(eq(storeOrderPayments.orderId, orderId)).limit(1);
      return row ? (row as StoreOrderPaymentRow) : null;
    },
    async setSession(orderId, sessionId) {
      await db
        .update(storeOrderPayments)
        .set({ sessionId, updatedAt: new Date() })
        .where(eq(storeOrderPayments.orderId, orderId));
    },
    async markPaid(orderId, input) {
      const order = await getOrder(orderId);
      if (!order) return false;
      const [row] = await db
        .update(storeOrders)
        .set({
          status: "paid",
          tax: centsToMoney(input.taxCents),
          total: centsToMoney(input.totalCents),
          paidAt: input.now,
          updatedAt: input.now,
          notes: joinNote(order.notes, input.note),
        })
        .where(and(eq(storeOrders.id, orderId), inArray(storeOrders.status, [...UNPAID])))
        .returning({ id: storeOrders.id });
      if (!row) return false;
      await db
        .update(storeOrderPayments)
        .set({ paymentId: input.paymentId, updatedAt: input.now })
        .where(eq(storeOrderPayments.orderId, orderId));
      return true;
    },
    async markUnpaid(orderId, status, note, now) {
      const order = await getOrder(orderId);
      if (!order) return false;
      const [row] = await db
        .update(storeOrders)
        .set({ status, updatedAt: now, notes: joinNote(order.notes, note) })
        .where(and(eq(storeOrders.id, orderId), inArray(storeOrders.status, [...UNPAID])))
        .returning({ id: storeOrders.id });
      return Boolean(row);
    },
    async appendNote(orderId, note, now) {
      const order = await getOrder(orderId);
      if (!order) return;
      await db.update(storeOrders).set({ notes: joinNote(order.notes, note), updatedAt: now }).where(eq(storeOrders.id, orderId));
    },
    async recordAcceptances(rows) {
      if (rows.length === 0) return;
      await db.insert(storeOrderAcceptances).values(rows).onConflictDoNothing();
    },
    async listAcceptances(orderId) {
      return (await db.select().from(storeOrderAcceptances).where(eq(storeOrderAcceptances.orderId, orderId))) as StoreOrderAcceptanceRow[];
    },
    async hasEvent(eventId) {
      const [row] = await db.select({ id: stripeWebhookEvents.eventId }).from(stripeWebhookEvents).where(eq(stripeWebhookEvents.eventId, eventId)).limit(1);
      return Boolean(row);
    },
    async recordEvent(eventId, type, now) {
      await db.insert(stripeWebhookEvents).values({ eventId, type, receivedAt: now }).onConflictDoNothing();
    },
  };
}

/** In-memory repo for tests and the dev server without a database. */
export function createMemoryStripeCheckoutRepo(): StripeCheckoutRepo & {
  orders: Map<string, StoreOrder>;
  payments: Map<string, StoreOrderPaymentRow>;
  acceptances: StoreOrderAcceptanceRow[];
  events: Set<string>;
} {
  const orders = new Map<string, StoreOrder>();
  const payments = new Map<string, StoreOrderPaymentRow>();
  const acceptances: StoreOrderAcceptanceRow[] = [];
  const events = new Set<string>();
  let seq = 0;
  return {
    orders,
    payments,
    acceptances,
    events,
    async createOrder(values, payment) {
      seq += 1;
      const now = new Date();
      const order = {
        id: `order-${seq}`,
        status: "awaiting_payment",
        paymentMethod: "stripe",
        zohoPaymentId: null,
        zohoPaymentSessionId: null,
        paidAt: null,
        createdAt: now,
        updatedAt: now,
        ...values,
      } as unknown as StoreOrder;
      orders.set(order.id, order);
      payments.set(order.id, { orderId: order.id, sessionId: null, paymentId: null, ...payment });
      return order;
    },
    async getOrder(id) {
      return orders.get(id) ?? null;
    },
    async getPayment(orderId) {
      return payments.get(orderId) ?? null;
    },
    async setSession(orderId, sessionId) {
      const row = payments.get(orderId);
      if (row) row.sessionId = sessionId;
    },
    async markPaid(orderId, input) {
      const order = orders.get(orderId);
      if (!order || !(UNPAID as readonly string[]).includes(order.status as string)) return false;
      orders.set(orderId, {
        ...order,
        status: "paid",
        tax: centsToMoney(input.taxCents),
        total: centsToMoney(input.totalCents),
        paidAt: input.now,
        updatedAt: input.now,
        notes: joinNote(order.notes, input.note),
      } as StoreOrder);
      const payment = payments.get(orderId);
      if (payment) payment.paymentId = input.paymentId;
      return true;
    },
    async markUnpaid(orderId, status, note, now) {
      const order = orders.get(orderId);
      if (!order || !(UNPAID as readonly string[]).includes(order.status as string)) return false;
      orders.set(orderId, { ...order, status, updatedAt: now, notes: joinNote(order.notes, note) } as StoreOrder);
      return true;
    },
    async appendNote(orderId, note, now) {
      const order = orders.get(orderId);
      if (order) orders.set(orderId, { ...order, notes: joinNote(order.notes, note), updatedAt: now } as StoreOrder);
    },
    async recordAcceptances(rows) {
      for (const row of rows) {
        if (acceptances.some((a) => a.orderId === row.orderId && a.agreementKey === row.agreementKey)) continue;
        acceptances.push({ ...row, id: `acc-${acceptances.length + 1}` });
      }
    },
    async listAcceptances(orderId) {
      return acceptances.filter((a) => a.orderId === orderId);
    },
    async hasEvent(eventId) {
      return events.has(eventId);
    },
    async recordEvent(eventId) {
      events.add(eventId);
    },
  };
}

let defaultRepo: StripeCheckoutRepo | null = null;

/** Database when connected, otherwise null (checkout then refuses: no durable storage). */
export async function stripeCheckoutRepo(): Promise<StripeCheckoutRepo | null> {
  if (defaultRepo) return defaultRepo;
  const dbModule = await import("./db");
  await dbModule.initPromise;
  if (!dbModule.dbReady || !dbModule.db) return null;
  defaultRepo = createDbStripeCheckoutRepo(dbModule.db);
  return defaultRepo;
}
