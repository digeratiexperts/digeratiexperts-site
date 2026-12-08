import { logger } from "../logger";

/**
 * Internal alerts for the paid-order hand-off. They go to the server log with a
 * fixed event name (and to the staff health map through the outbox counts),
 * never to a Zoho product and never to the buyer.
 */

export type PaidOrderAlertKind =
  | "handoff_held"
  | "handoff_payload_invalid"
  | "handoff_stuck"
  | "handoff_failed"
  | "handoff_held_reminder"
  | "handoff_review_required"
  | "fulfillment_error";

export interface PaidOrderAlert {
  kind: PaidOrderAlertKind;
  orderId?: string;
  orderNumber?: string;
  detail?: string;
  count?: number;
}

export type PaidOrderAlertSink = (alert: PaidOrderAlert) => void;

const logSink: PaidOrderAlertSink = (alert) => {
  logger.error(
    `Paid order needs attention (${alert.kind}): ${alert.detail ?? "see outbox"}`,
    undefined,
    { event: "paid_order_handoff.alert", ...alert },
  );
};

let sink: PaidOrderAlertSink = logSink;

export function raisePaidOrderAlert(alert: PaidOrderAlert): void {
  try {
    sink(alert);
  } catch (error) {
    logger.error("Paid order alert sink failed", error);
  }
}

/** Test seam; pass null to restore the log sink. */
export function setPaidOrderAlertSink(next: PaidOrderAlertSink | null): void {
  sink = next ?? logSink;
}