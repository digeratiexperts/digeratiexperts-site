import { logger } from "../logger";
import { raisePaidOrderAlert } from "./hubPaidOrderAlerts";
import { deliverPaidOrder, type PaidOrderClientDeps, type PaidOrderDelivery } from "./hubPaidOrderClient";
import { isHubPaidOrderHandoffEnabled } from "./hubPaidOrderHandoff";
import {
  PAID_ORDER_LOCK_LEASE_MS,
  PAID_ORDER_MAX_ATTEMPTS,
  paidOrderBackoffMs,
  paidOrderOutboxRepo,
  type PaidOrderOutboxRepo,
  type PaidOrderOutboxSummary,
} from "./hubPaidOrderOutbox";

const TICK_MS = 15_000;
const REMINDER_EVERY_MS = 60 * 60 * 1000;
/** A row that has failed this many times in a row is reported while it keeps retrying. */
const STUCK_AFTER_ATTEMPTS = 3;

export interface WorkerDeps {
  repo?: PaidOrderOutboxRepo;
  enabled?: boolean;
  now?: () => Date;
  deliver?: (row: { orderId: string; body: string | null }) => Promise<PaidOrderDelivery>;
  clientDeps?: PaidOrderClientDeps;
  random?: () => number;
  limit?: number;
}

export interface WorkerResult {
  released: number;
  delivered: number;
  retried: number;
  failed: number;
}

let lastReminderAt = 0;

/** Test seam. */
export function resetPaidOrderReminder(): void {
  lastReminderAt = 0;
}

export async function processPaidOrderOutbox(deps: WorkerDeps = {}): Promise<WorkerResult> {
  const repo = deps.repo ?? paidOrderOutboxRepo();
  const enabled = deps.enabled ?? isHubPaidOrderHandoffEnabled();
  const now = (deps.now ?? (() => new Date()))();
  const result: WorkerResult = { released: 0, delivered: 0, retried: 0, failed: 0 };

  if (!enabled) {
    // Nothing is sent. Remind staff about orders still waiting, at most once an hour.
    if (now.getTime() - lastReminderAt >= REMINDER_EVERY_MS) {
      const summary = await repo.summary();
      if (summary.held > 0 || summary.failed > 0) {
        lastReminderAt = now.getTime();
        raisePaidOrderAlert({
          kind: "handoff_held_reminder",
          count: summary.held + summary.failed,
          detail: `${summary.held} held, ${summary.failed} failed; HUB_PAID_ORDER_HANDOFF is off. Oldest waiting since ${summary.oldestUnsentAt}`,
        });
      }
    }
    return result;
  }

  result.released = await repo.releaseHeld(now);
  if (result.released > 0) logger.info("released held paid orders to the Hub queue", { released: result.released });
  const recovered = await repo.recoverStaleLocks(new Date(now.getTime() - PAID_ORDER_LOCK_LEASE_MS));
  if (recovered > 0) logger.warn("recovered stale paid-order delivery leases", { recovered });

  const deliver = deps.deliver ?? ((row) => deliverPaidOrder(row, deps.clientDeps));
  for (const row of await repo.claimDue(now, deps.limit ?? 10)) {
    const outcome = await deliver(row).catch(
      (error): PaidOrderDelivery => ({
        kind: "retry",
        httpStatus: null,
        error: error instanceof Error ? error.message : String(error),
        retryAfterMs: null,
      }),
    );

    if (outcome.kind === "delivered") {
      await repo.markDelivered(row.orderId, {
        httpStatus: outcome.httpStatus,
        response: outcome.response,
        hubOrderId: outcome.hubOrderId,
        now,
      });
      result.delivered += 1;
      if (outcome.reviewRequired) {
        raisePaidOrderAlert({
          kind: "handoff_review_required",
          orderId: row.orderId,
          orderNumber: row.orderNumber,
          detail: `Hub flagged the order for review (${outcome.status ?? "reviewRequired"}${outcome.hubOrderId ? `; ${outcome.hubOrderId}` : ""})`,
        });
      }
      continue;
    }

    const attempt = row.attemptCount + 1;
    const exhausted = attempt >= PAID_ORDER_MAX_ATTEMPTS;
    const terminal = outcome.kind === "permanent" || exhausted;
    const delay =
      outcome.kind === "retry" && outcome.retryAfterMs != null
        ? outcome.retryAfterMs
        : paidOrderBackoffMs(attempt, deps.random);
    await repo.markAttemptFailed(row.orderId, {
      error: outcome.error,
      httpStatus: outcome.httpStatus,
      retryAt: terminal ? null : new Date(now.getTime() + delay),
      now,
    });

    if (terminal) {
      result.failed += 1;
      raisePaidOrderAlert({
        kind: "handoff_failed",
        orderId: row.orderId,
        orderNumber: row.orderNumber,
        detail: outcome.error,
      });
    } else {
      result.retried += 1;
      logger.warn("paid-order hand-off failed; will retry", { orderId: row.orderId, attempt, error: outcome.error });
      if (attempt === STUCK_AFTER_ATTEMPTS) {
        raisePaidOrderAlert({
          kind: "handoff_stuck",
          orderId: row.orderId,
          orderNumber: row.orderNumber,
          detail: `${attempt} failed attempts: ${outcome.error}`,
        });
      }
    }
  }
  return result;
}

/** What staff see on the health map: queue counts and whether the hand-off is on. */
export async function paidOrderHandoffHealth(
  repo: PaidOrderOutboxRepo = paidOrderOutboxRepo(),
): Promise<(PaidOrderOutboxSummary & { enabled: boolean }) | null> {
  try {
    return { enabled: isHubPaidOrderHandoffEnabled(), ...(await repo.summary()) };
  } catch {
    return null;
  }
}

let timer: ReturnType<typeof setInterval> | null = null;
let running = false;

export function startPaidOrderWorker(): void {
  if (timer) return;
  const tick = () => {
    if (running) return;
    running = true;
    void processPaidOrderOutbox()
      .catch((error) => logger.error("paid-order worker tick failed", error))
      .finally(() => {
        running = false;
      });
  };
  tick();
  timer = setInterval(tick, TICK_MS);
  timer.unref?.();
  logger.info("paid-order hand-off worker started");
}

export function stopPaidOrderWorker(): void {
  if (timer) {
    clearInterval(timer);
    timer = null;
  }
}