import { and, asc, eq, lt, lte, sql } from "drizzle-orm";
import { paidOrderHubOutbox } from "@shared/schema";
import { db } from "../db";

/**
 * Durable queue of paid store orders waiting to reach the Hub (migrations/0028).
 *
 * One row per order, keyed by the order id. The body is the exact JSON that is
 * signed and sent, so every retry carries the same request.
 */

export type PaidOrderOutboxStatus = "held" | "pending" | "delivering" | "delivered" | "failed";

export interface PaidOrderOutboxRow {
  orderId: string;
  orderNumber: string;
  status: PaidOrderOutboxStatus;
  body: string | null;
  bodySha256: string | null;
  attemptCount: number;
  nextAttemptAt: Date;
  lastError: string | null;
  lastHttpStatus: number | null;
  hubOrderId: string | null;
  hubResponse: unknown;
  lockedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  deliveredAt: Date | null;
}

export interface PaidOrderOutboxSummary {
  held: number;
  pending: number;
  delivering: number;
  failed: number;
  delivered: number;
  oldestUnsentAt: string | null;
}

export interface PaidOrderOutboxRepo {
  insertIfAbsent(input: {
    orderId: string;
    orderNumber: string;
    status: PaidOrderOutboxStatus;
    body: string | null;
    bodySha256: string | null;
    lastError?: string | null;
    now: Date;
  }): Promise<{ row: PaidOrderOutboxRow; inserted: boolean }>;
  get(orderId: string): Promise<PaidOrderOutboxRow | null>;
  /** Held rows become pending once the hand-off is switched on. */
  releaseHeld(now: Date): Promise<number>;
  /** Rows claimed by a worker that never finished go back to pending. */
  recoverStaleLocks(cutoff: Date): Promise<number>;
  claimDue(now: Date, limit: number): Promise<PaidOrderOutboxRow[]>;
  markDelivered(orderId: string, result: { httpStatus: number; response: unknown; hubOrderId?: string | null; now: Date }): Promise<void>;
  /** Counts the attempt. retryAt null means no more attempts: the row becomes failed. */
  markAttemptFailed(
    orderId: string,
    result: { error: string; httpStatus: number | null; retryAt: Date | null; now: Date },
  ): Promise<PaidOrderOutboxRow | null>;
  summary(): Promise<PaidOrderOutboxSummary>;
}

export const PAID_ORDER_MAX_ATTEMPTS = 20;
export const PAID_ORDER_LOCK_LEASE_MS = 10 * 60 * 1000;

const BACKOFF_MS = [30_000, 120_000, 300_000, 900_000, 3_600_000, 14_400_000, 43_200_000];

/** Delay before attempt number attemptCount + 1, with up to 10% jitter. */
export function paidOrderBackoffMs(attemptCount: number, random: () => number = Math.random): number {
  const base = BACKOFF_MS[Math.min(Math.max(attemptCount - 1, 0), BACKOFF_MS.length - 1)];
  return Math.round(base * (1 + 0.1 * random()));
}

function emptySummary(): PaidOrderOutboxSummary {
  return { held: 0, pending: 0, delivering: 0, failed: 0, delivered: 0, oldestUnsentAt: null };
}

export function createMemoryPaidOrderOutboxRepo(): PaidOrderOutboxRepo & { rows: Map<string, PaidOrderOutboxRow> } {
  const rows = new Map<string, PaidOrderOutboxRow>();
  const copy = (row: PaidOrderOutboxRow) => ({ ...row });
  return {
    rows,
    async insertIfAbsent(input) {
      const existing = rows.get(input.orderId);
      if (existing) return { row: copy(existing), inserted: false };
      const row: PaidOrderOutboxRow = {
        orderId: input.orderId,
        orderNumber: input.orderNumber,
        status: input.status,
        body: input.body,
        bodySha256: input.bodySha256,
        attemptCount: 0,
        nextAttemptAt: input.now,
        lastError: input.lastError ?? null,
        lastHttpStatus: null,
        hubOrderId: null,
        hubResponse: null,
        lockedAt: null,
        createdAt: input.now,
        updatedAt: input.now,
        deliveredAt: null,
      };
      rows.set(row.orderId, row);
      return { row: copy(row), inserted: true };
    },
    async get(orderId) {
      const row = rows.get(orderId);
      return row ? copy(row) : null;
    },
    async releaseHeld(now) {
      let released = 0;
      for (const row of rows.values()) {
        if (row.status !== "held" || !row.body) continue;
        row.status = "pending";
        row.nextAttemptAt = now;
        row.updatedAt = now;
        released += 1;
      }
      return released;
    },
    async recoverStaleLocks(cutoff) {
      let recovered = 0;
      for (const row of rows.values()) {
        if (row.status === "delivering" && row.lockedAt && row.lockedAt < cutoff) {
          row.status = "pending";
          row.lockedAt = null;
          recovered += 1;
        }
      }
      return recovered;
    },
    async claimDue(now, limit) {
      const due = Array.from(rows.values())
        .filter((row) => row.status === "pending" && row.nextAttemptAt <= now)
        .sort((a, b) => a.nextAttemptAt.getTime() - b.nextAttemptAt.getTime())
        .slice(0, limit);
      for (const row of due) {
        row.status = "delivering";
        row.lockedAt = now;
        row.updatedAt = now;
      }
      return due.map(copy);
    },
    async markDelivered(orderId, result) {
      const row = rows.get(orderId);
      if (!row) return;
      row.status = "delivered";
      row.lockedAt = null;
      row.lastError = null;
      row.lastHttpStatus = result.httpStatus;
      row.hubOrderId = result.hubOrderId ?? row.hubOrderId;
      row.hubResponse = result.response;
      row.deliveredAt = result.now;
      row.updatedAt = result.now;
    },
    async markAttemptFailed(orderId, result) {
      const row = rows.get(orderId);
      if (!row) return null;
      row.attemptCount += 1;
      row.lastError = result.error;
      row.lastHttpStatus = result.httpStatus;
      row.lockedAt = null;
      row.updatedAt = result.now;
      if (result.retryAt) {
        row.status = "pending";
        row.nextAttemptAt = result.retryAt;
      } else {
        row.status = "failed";
      }
      return copy(row);
    },
    async summary() {
      const summary = emptySummary();
      let oldest: Date | null = null;
      for (const row of rows.values()) {
        summary[row.status] += 1;
        if (row.status !== "delivered" && (!oldest || row.createdAt < oldest)) oldest = row.createdAt;
      }
      summary.oldestUnsentAt = oldest ? oldest.toISOString() : null;
      return summary;
    },
  };
}

type DbRow = typeof paidOrderHubOutbox.$inferSelect;

function fromDb(row: DbRow): PaidOrderOutboxRow {
  return { ...row, status: row.status as PaidOrderOutboxStatus };
}

export function createDbPaidOrderOutboxRepo(): PaidOrderOutboxRepo {
  const table = paidOrderHubOutbox;
  return {
    async insertIfAbsent(input) {
      const [inserted] = await db
        .insert(table)
        .values({
          orderId: input.orderId,
          orderNumber: input.orderNumber,
          status: input.status,
          body: input.body,
          bodySha256: input.bodySha256,
          lastError: input.lastError ?? null,
          nextAttemptAt: input.now,
          createdAt: input.now,
          updatedAt: input.now,
        })
        .onConflictDoNothing({ target: table.orderId })
        .returning();
      if (inserted) return { row: fromDb(inserted), inserted: true };
      const [existing] = await db.select().from(table).where(eq(table.orderId, input.orderId)).limit(1);
      if (!existing) throw new Error("paid order outbox row vanished after a conflict");
      return { row: fromDb(existing), inserted: false };
    },
    async get(orderId) {
      const [row] = await db.select().from(table).where(eq(table.orderId, orderId)).limit(1);
      return row ? fromDb(row) : null;
    },
    async releaseHeld(now) {
      const released = await db
        .update(table)
        .set({ status: "pending", nextAttemptAt: now, updatedAt: now })
        .where(and(eq(table.status, "held"), sql`${table.body} is not null`))
        .returning({ orderId: table.orderId });
      return released.length;
    },
    async recoverStaleLocks(cutoff) {
      const recovered = await db
        .update(table)
        .set({ status: "pending", lockedAt: null })
        .where(and(eq(table.status, "delivering"), lt(table.lockedAt, cutoff)))
        .returning({ orderId: table.orderId });
      return recovered.length;
    },
    async claimDue(now, limit) {
      const due = await db
        .select({ orderId: table.orderId })
        .from(table)
        .where(and(eq(table.status, "pending"), lte(table.nextAttemptAt, now)))
        .orderBy(asc(table.nextAttemptAt))
        .limit(limit);
      const claimed: PaidOrderOutboxRow[] = [];
      for (const { orderId } of due) {
        const [row] = await db
          .update(table)
          .set({ status: "delivering", lockedAt: now, updatedAt: now })
          .where(and(eq(table.orderId, orderId), eq(table.status, "pending")))
          .returning();
        if (row) claimed.push(fromDb(row));
      }
      return claimed;
    },
    async markDelivered(orderId, result) {
      await db
        .update(table)
        .set({
          status: "delivered",
          lockedAt: null,
          lastError: null,
          lastHttpStatus: result.httpStatus,
          hubResponse: result.response ?? null,
          deliveredAt: result.now,
          updatedAt: result.now,
          ...(result.hubOrderId ? { hubOrderId: result.hubOrderId } : {}),
        })
        .where(eq(table.orderId, orderId));
    },
    async markAttemptFailed(orderId, result) {
      const [row] = await db
        .update(table)
        .set({
          status: result.retryAt ? "pending" : "failed",
          attemptCount: sql`${table.attemptCount} + 1`,
          lastError: result.error,
          lastHttpStatus: result.httpStatus,
          lockedAt: null,
          updatedAt: result.now,
          ...(result.retryAt ? { nextAttemptAt: result.retryAt } : {}),
        })
        .where(eq(table.orderId, orderId))
        .returning();
      return row ? fromDb(row) : null;
    },
    async summary() {
      const counts = await db
        .select({ status: table.status, count: sql<number>`count(*)::int`, oldest: sql<Date | null>`min(${table.createdAt})` })
        .from(table)
        .groupBy(table.status);
      const summary = emptySummary();
      let oldest: Date | null = null;
      for (const entry of counts) {
        if (entry.status in summary) summary[entry.status as PaidOrderOutboxStatus] = Number(entry.count);
        if (entry.status !== "delivered" && entry.oldest) {
          const at = new Date(entry.oldest);
          if (!oldest || at < oldest) oldest = at;
        }
      }
      summary.oldestUnsentAt = oldest ? oldest.toISOString() : null;
      return summary;
    },
  };
}

let defaultRepo: PaidOrderOutboxRepo | null = null;

/** The database-backed queue; an in-memory one only when the process has no database (local development). */
export function paidOrderOutboxRepo(): PaidOrderOutboxRepo {
  if (!defaultRepo) {
    defaultRepo = process.env.DATABASE_URL && db ? createDbPaidOrderOutboxRepo() : createMemoryPaidOrderOutboxRepo();
  }
  return defaultRepo;
}

/** Test seam. */
export function setPaidOrderOutboxRepo(repo: PaidOrderOutboxRepo | null): void {
  defaultRepo = repo;
}