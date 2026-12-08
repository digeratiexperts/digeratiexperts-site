import { createHash } from "crypto";
import { desc, eq } from "drizzle-orm";
import { portalAgreementSignatures, type StoreOrder } from "@shared/schema";
import { db } from "../db";
import { logger } from "../logger";
import { raisePaidOrderAlert } from "./hubPaidOrderAlerts";
import { buildPaidOrderPayload, type PaidOrderAcknowledgement, type PaidOrderSource } from "./hubPaidOrderPayload";
import { paidOrderOutboxRepo, type PaidOrderOutboxRepo, type PaidOrderOutboxStatus } from "./hubPaidOrderOutbox";

/**
 * The only thing the paid-order path does with an order after payment: write it
 * to the durable outbox for the Hub. Nothing here talks to Zoho.
 *
 * HUB_PAID_ORDER_HANDOFF is off by default. While it is off the order is still
 * written to the outbox, as "held", and an internal alert is raised; turning the
 * flag on releases the held orders to the Hub. Joseph's approval of the money
 * path is what turns it on.
 */

export function isHubPaidOrderHandoffEnabled(env: NodeJS.ProcessEnv = process.env): boolean {
  const raw = (env.HUB_PAID_ORDER_HANDOFF || "").trim().toLowerCase();
  return raw === "1" || raw === "true" || raw === "on";
}

export interface PaidOrderContext {
  acknowledgements: PaidOrderAcknowledgement[];
  hubAccountId: string | null;
}

async function loadContext(order: PaidOrderSource): Promise<PaidOrderContext> {
  const clientId = order.clientId;
  if (!clientId) return { acknowledgements: [], hubAccountId: null };

  const acknowledgements =
    db
      ? await db
          .select({
            id: portalAgreementSignatures.id,
            agreementKey: portalAgreementSignatures.agreementKey,
            agreementVersion: portalAgreementSignatures.agreementVersion,
            scope: portalAgreementSignatures.scope,
            signedAt: portalAgreementSignatures.signedAt,
            documentSha256: portalAgreementSignatures.documentSha256,
          })
          .from(portalAgreementSignatures)
          .where(eq(portalAgreementSignatures.clientId, clientId))
          .orderBy(desc(portalAgreementSignatures.signedAt))
      : [];

  const { getClient } = await import("../portalAuthStore");
  return { acknowledgements, hubAccountId: getClient(clientId)?.hubAccountId || null };
}

export interface HandoffDeps {
  repo?: PaidOrderOutboxRepo;
  enabled?: boolean;
  loadContext?: (order: PaidOrderSource) => Promise<PaidOrderContext>;
  now?: () => Date;
}

export interface HandoffResult {
  state: PaidOrderOutboxStatus;
  /** True when the order was already in the outbox. */
  duplicate: boolean;
}

/**
 * Queue a paid order for the Hub. Throws when the outbox cannot be written, so
 * the caller leaves the order unfulfilled and the reconciler tries again. A
 * payload that cannot be built is recorded as a failed hand-off with an alert,
 * not thrown: retrying cannot fix it.
 */
export async function handOffPaidOrder(order: StoreOrder, deps: HandoffDeps = {}): Promise<HandoffResult> {
  const repo = deps.repo ?? paidOrderOutboxRepo();
  const enabled = deps.enabled ?? isHubPaidOrderHandoffEnabled();
  const now = (deps.now ?? (() => new Date()))();

  const existing = await repo.get(order.id);
  if (existing) return { state: existing.status, duplicate: true };

  const context = await (deps.loadContext ?? loadContext)(order);

  let body: string | null = null;
  let buildError: string | null = null;
  try {
    const payload = buildPaidOrderPayload({
      order,
      hubAccountId: context.hubAccountId,
      acknowledgements: context.acknowledgements,
      now,
    });
    body = JSON.stringify(payload);
  } catch (error) {
    buildError = `payload_invalid: ${error instanceof Error ? error.message.slice(0, 500) : String(error)}`;
  }

  const status: PaidOrderOutboxStatus = buildError ? "failed" : enabled ? "pending" : "held";
  const { row, inserted } = await repo.insertIfAbsent({
    orderId: order.id,
    orderNumber: order.orderNumber,
    status,
    body,
    bodySha256: body ? createHash("sha256").update(body, "utf8").digest("hex") : null,
    lastError: buildError,
    now,
  });
  if (!inserted) return { state: row.status, duplicate: true };

  if (buildError) {
    raisePaidOrderAlert({
      kind: "handoff_payload_invalid",
      orderId: order.id,
      orderNumber: order.orderNumber,
      detail: buildError,
    });
  } else if (!enabled) {
    raisePaidOrderAlert({
      kind: "handoff_held",
      orderId: order.id,
      orderNumber: order.orderNumber,
      detail: "HUB_PAID_ORDER_HANDOFF is off; the order is queued and not fulfilled",
    });
  } else {
    logger.info("paid order queued for the Hub", { orderId: order.id, orderNumber: order.orderNumber });
  }
  return { state: row.status, duplicate: false };
}