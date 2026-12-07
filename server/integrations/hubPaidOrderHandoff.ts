import { createHash } from "crypto";
import { desc, eq } from "drizzle-orm";
import { portalAgreementSignatures, type StoreOrder } from "@shared/schema";
import { db } from "../db";
import { logger } from "../logger";
import { raisePaidOrderAlert } from "./hubPaidOrderAlerts";
import { STORE_ORDER_AGREEMENTS } from "@shared/storeOrderAgreements";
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
  /** What the buyer accepted at checkout for this order (store_order_acceptances). */
  orderAcceptances?: PaidOrderAcknowledgement[];
  paymentReference?: string | null;
  shipTo?: unknown;
  selection?: { path: string | null; kit: string | null } | null;
}

/** Checkout acceptances as acknowledgements with scope "order". */
export function orderAcceptancesAsAcknowledgements(
  rows: Array<{ id: string; agreementKey: string; agreementVersion: string; acceptedAt: Date | string }>,
): PaidOrderAcknowledgement[] {
  return rows.map((row) => ({
    id: row.id,
    agreementKey: row.agreementKey,
    agreementVersion: row.agreementVersion,
    scope: "order",
    signedAt: row.acceptedAt,
    documentSha256: null,
  }));
}

async function loadOrderLevel(order: PaidOrderSource): Promise<Pick<PaidOrderContext, "orderAcceptances" | "paymentReference" | "shipTo" | "selection">> {
  if (!db) return {};
  const { createDbStripeCheckoutRepo } = await import("../storeStripeRepo");
  const repo = createDbStripeCheckoutRepo(db);
  const [payment, acceptances] = await Promise.all([repo.getPayment(order.id), repo.listAcceptances(order.id)]);
  return {
    orderAcceptances: orderAcceptancesAsAcknowledgements(acceptances),
    paymentReference: payment?.paymentId ?? null,
    shipTo: payment?.shipToAddress ?? null,
    selection: payment?.selection ?? null,
  };
}

async function loadContext(order: PaidOrderSource): Promise<PaidOrderContext> {
  const orderLevel = await loadOrderLevel(order);
  const clientId = order.clientId;
  if (!clientId) return { acknowledgements: [], hubAccountId: null, ...orderLevel };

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
  return { acknowledgements, hubAccountId: getClient(clientId)?.hubAccountId || null, ...orderLevel };
}

const PAYMENT_INTENT = /^pi_[A-Za-z0-9_]+$/;

/**
 * What the Hub needs from a Stripe store order, checked before it is sent so a
 * gap is a failed hand-off with an alert here, not a review flag there: the
 * PaymentIntent id (a refund finds its order by it), an order-scope
 * acknowledgement for every store document the order needs (the warranty and
 * preinstalled-software documents too when anything ships), and a ship-to
 * address when anything ships.
 */
export function assertStripeOrderReady(
  order: Pick<StoreOrder, "lineItems">,
  context: Pick<PaidOrderContext, "orderAcceptances" | "paymentReference" | "shipTo">,
): void {
  if (!PAYMENT_INTENT.test(context.paymentReference ?? "")) {
    throw new Error("payment_reference_invalid: the Stripe PaymentIntent id (pi_...) is not recorded for this order");
  }
  const accepted = new Set((context.orderAcceptances ?? []).filter((a) => a.scope === "order").map((a) => a.agreementKey));
  if (accepted.size === 0) {
    throw new Error("acknowledgements_missing: no checkout acceptances are recorded for this order");
  }
  const lines = Array.isArray(order.lineItems) ? (order.lineItems as Array<{ fulfillment?: unknown }>) : [];
  const ships = lines.some((l) => l?.fulfillment === "ship" || l?.fulfillment === "drop_ship");
  const missing = STORE_ORDER_AGREEMENTS.filter((a) => a.appliesTo === "every_order" || (a.appliesTo === "hardware" && ships))
    .map((a) => a.key)
    .filter((key) => !accepted.has(key));
  if (missing.length > 0) {
    throw new Error(`acknowledgements_missing: no acceptance is recorded for ${missing.join(", ")}`);
  }
  if (ships && !context.shipTo) {
    throw new Error("ship_to_missing: this order ships and has no delivery address");
  }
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
    // A store checkout order is released only with the buyer's acceptances on record.
    if (order.paymentMethod === "stripe") assertStripeOrderReady(order, context);
    const payload = buildPaidOrderPayload({
      order,
      hubAccountId: context.hubAccountId,
      acknowledgements: [...(context.orderAcceptances ?? []), ...context.acknowledgements],
      paymentReference: context.paymentReference ?? null,
      shipTo: context.shipTo,
      selection: context.selection ?? null,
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