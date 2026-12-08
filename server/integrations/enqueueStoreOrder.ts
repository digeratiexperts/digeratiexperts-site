import { buildCommercialSnapshot } from "./commercialSnapshot";
import { enqueueWebsiteCommand } from "./enqueueWebsiteCommand";

type StoreOrderLine = {
  productId: string;
  sku: string;
  name: string;
  quantity: number;
  unitPrice: number;
  pricingType: string;
  total: number;
};

const sent = new Set<string>();

/**
 * One `store.order_created` per order and status. A card order used to queue
 * the event when it was created and again when it was paid, and a repeated
 * webhook could queue the paid one again. Now:
 *   - the same order and status is queued once per process, and
 *   - once the paid-order hand-off is on, the paid transition is not queued as
 *     `store.order_created` at all: the paid-order outbox is the paid signal,
 *     and sending both made the Hub see the same sale twice.
 * With the hand-off off (today), the paid event still goes, because the Hub
 * treats it as the fulfilment trigger.
 */
export function shouldEnqueueStoreOrderEvent(
  order: { id: string; status: string },
  env: NodeJS.ProcessEnv = process.env,
): boolean {
  const key = `${order.id}|${order.status}`;
  if (sent.has(key)) return false;
  const handoff = ["1", "true", "on"].includes((env.HUB_PAID_ORDER_HANDOFF || "").trim().toLowerCase());
  if (handoff && order.status === "paid") return false;
  sent.add(key);
  return true;
}

export function resetStoreOrderEventMemory(): void {
  sent.clear();
}

export async function enqueueStoreOrderCreated(order: {
  id: string;
  orderNumber: string;
  status: string;
  clientId?: string | null;
  billingEmail?: string | null;
  billingName?: string | null;
  billingCompany?: string | null;
  lineItems: StoreOrderLine[];
}): Promise<void> {
  if (!order.orderNumber || !Array.isArray(order.lineItems) || order.lineItems.length === 0) return;
  if (!shouldEnqueueStoreOrderEvent(order)) return;
  let hubAccountId: string | null = null;
  if (order.clientId) {
    const { getClient } = await import("../portalAuthStore");
    hubAccountId = getClient(order.clientId)?.hubAccountId || null;
  }
  await enqueueWebsiteCommand(
    {
      id: order.id,
      name: order.billingName || "",
      email: order.billingEmail || "",
      company: order.billingCompany || "",
      source: "store_order",
      canonicalAccountId: hubAccountId,
      portalClientId: order.clientId || null,
      commercial: buildCommercialSnapshot({
        reference: order.orderNumber,
        status: order.status,
        portalClientId: order.clientId || null,
        company: order.billingCompany,
        email: order.billingEmail,
        lineItems: order.lineItems,
      }),
    },
    "store.order_created",
  );
}
