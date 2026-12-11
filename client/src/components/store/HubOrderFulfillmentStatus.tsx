import { isViteStoreHubAvailabilityEnabled, useHubOrderFulfillment } from "@/lib/storeHubAvailability";

/**
 * Buyer-facing fulfillment block on the order status page. Hidden when the
 * flag is off or the Hub has not published a record.
 */
export function HubOrderFulfillmentStatus({
  orderId,
  confirmationToken,
}: {
  orderId?: string;
  confirmationToken?: string | null;
}) {
  if (!isViteStoreHubAvailabilityEnabled() || !orderId) return null;
  return <HubOrderFulfillmentStatusLive orderId={orderId} confirmationToken={confirmationToken} />;
}

function HubOrderFulfillmentStatusLive({
  orderId,
  confirmationToken,
}: {
  orderId: string;
  confirmationToken?: string | null;
}) {
  const { data, isLoading } = useHubOrderFulfillment(orderId, confirmationToken);
  if (isLoading || data?.source !== "hub" || !data.fulfillment || !data.label) return null;
  const record = data.fulfillment;
  return (
    <div className="mb-6 rounded-xl border border-white/10 bg-white/5 p-5" data-testid="hub-fulfillment-status">
      <p className="text-sm text-white/60 mb-1">Fulfillment</p>
      <p className="text-lg font-medium text-white">{data.label}</p>
      {record.buyerMessage ? <p className="mt-2 text-sm text-white/70">{record.buyerMessage}</p> : null}
      {record.estimatedDeliveryDate ? (
        <p className="mt-2 text-sm text-white/70">Estimated delivery: {record.estimatedDeliveryDate}</p>
      ) : null}
      {record.shipments.map((shipment) => (
        <p key={shipment.trackingNumber} className="mt-2 text-sm text-white/80">
          {shipment.carrier}: <span className="font-mono">{shipment.trackingNumber}</span>
        </p>
      ))}
    </div>
  );
}
