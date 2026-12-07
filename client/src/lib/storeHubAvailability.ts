import { useQuery } from "@tanstack/react-query";
import {
  availabilityForSiteSku,
  buyerAvailabilityCopy,
  type HubAvailabilityItem,
  type HubBuyerAvailabilityState,
} from "@shared/storeHubAvailability";
import type { HubOrderFulfillment } from "@shared/storeHubFulfillment";
import { parseHubOrderFulfillment, buyerFulfillmentCopy } from "@shared/storeHubFulfillment";
import { parsePublicAvailability } from "@shared/storeHubAvailability";

const FLAG_ON = new Set(["1", "true", "yes", "on"]);

/** Build-time flag. Off unless VITE_STORE_HUB_AVAILABILITY is an explicit on-switch. */
export function isViteStoreHubAvailabilityEnabled(
  env: { VITE_STORE_HUB_AVAILABILITY?: string } = import.meta.env as { VITE_STORE_HUB_AVAILABILITY?: string },
): boolean {
  const raw = String(env?.VITE_STORE_HUB_AVAILABILITY ?? "").trim().toLowerCase();
  return FLAG_ON.has(raw);
}

export type PublicAvailabilityRow = {
  code: string;
  siteSkus: string[];
  payableOnline: boolean;
  buyerState: HubBuyerAvailabilityState;
  shipsInDays: number | null;
  buyerLabel: string | null;
};

export function availabilityItemFromPublicRow(row: PublicAvailabilityRow): HubAvailabilityItem {
  return {
    code: row.code,
    siteSkus: row.siteSkus,
    payableOnline: row.payableOnline,
    buyerState: row.buyerState,
    shipsInDays: row.shipsInDays,
  };
}

export function useHubAvailability() {
  const enabled = isViteStoreHubAvailabilityEnabled();
  const query = useQuery({
    queryKey: ["/api/store/availability"],
    enabled,
    staleTime: 60_000,
    queryFn: async () => {
      const res = await fetch("/api/store/availability", { credentials: "include" });
      if (res.status === 404) return { source: "none" as const, items: [] as PublicAvailabilityRow[] };
      if (!res.ok) return { source: "none" as const, items: [] as PublicAvailabilityRow[] };
      const body = (await res.json()) as { source?: unknown; items?: unknown };
      const parsed = parsePublicAvailability({
        version: 1,
        source: body.source === "hub" ? "hub" : undefined,
        items: body.items,
      });
      if (!parsed || body.source !== "hub") return { source: "none" as const, items: [] as PublicAvailabilityRow[] };
      return {
        source: "hub" as const,
        items: [...parsed.items.values()].map((item) => ({
          ...item,
          buyerLabel: buyerAvailabilityCopy(item),
        })),
      };
    },
  });

  function forSku(siteSku: string): PublicAvailabilityRow | null {
    if (!enabled || !query.data || query.data.source !== "hub") return null;
    const parsed = parsePublicAvailability({
      version: 1,
      source: "hub",
      items: query.data.items,
    });
    const item = availabilityForSiteSku(parsed, siteSku);
    return item ? { ...item, buyerLabel: buyerAvailabilityCopy(item) } : null;
  }

  return { enabled, ...query, forSku };
}

export function useHubOrderFulfillment(orderId: string | undefined, confirmationToken?: string | null) {
  const enabled = isViteStoreHubAvailabilityEnabled();
  return useQuery({
    queryKey: ["/api/store/orders", orderId, confirmationToken, "fulfillment"],
    enabled: Boolean(enabled && orderId),
    staleTime: 30_000,
    queryFn: async () => {
      const ct = confirmationToken ? `?ct=${encodeURIComponent(confirmationToken)}` : "";
      const res = await fetch(`/api/store/orders/${encodeURIComponent(orderId!)}/fulfillment${ct}`, {
        credentials: "include",
      });
      if (!res.ok) return { source: "none" as const, fulfillment: null as HubOrderFulfillment | null, label: null as string | null };
      const body = (await res.json()) as { source?: unknown; fulfillment?: unknown };
      if (body.source !== "hub") return { source: "none" as const, fulfillment: null, label: null };
      const fulfillment = parseHubOrderFulfillment({ version: 1, source: "hub", ...(body.fulfillment as object) });
      return {
        source: "hub" as const,
        fulfillment,
        label: buyerFulfillmentCopy(fulfillment),
      };
    },
  });
}
