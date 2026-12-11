import { isViteStoreHubAvailabilityEnabled, useHubAvailability } from "@/lib/storeHubAvailability";

/**
 * Buyer-facing stock or lead-time line from the Hub feed. Renders nothing when
 * the flag is off, the feed has no row, or there is no honest copy to show.
 */
export function HubAvailabilityStatus({
  siteSku,
  className = "mt-2 text-sm text-white/70",
  testId,
}: {
  siteSku: string;
  className?: string;
  testId?: string;
}) {
  if (!isViteStoreHubAvailabilityEnabled()) return null;
  return <HubAvailabilityStatusLive siteSku={siteSku} className={className} testId={testId} />;
}

function HubAvailabilityStatusLive({
  siteSku,
  className,
  testId,
}: {
  siteSku: string;
  className?: string;
  testId?: string;
}) {
  const { forSku, isLoading } = useHubAvailability();
  if (isLoading) return null;
  const label = forSku(siteSku)?.buyerLabel;
  if (!label) return null;
  return (
    <p className={className} data-testid={testId ?? `availability-${siteSku}`}>
      {label}
    </p>
  );
}
