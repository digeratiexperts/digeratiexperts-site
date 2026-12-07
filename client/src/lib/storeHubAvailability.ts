import { useQuery } from "@tanstack/react-query";
import {
  availabilityForSiteSku,
  buyerAvailabilityCopy,
  quoteOnlyFallbackItem,
  type HubAvailabilityItem,
  type HubBuyerAvailabilityState,
} from "@shared/storeHubAvailability";
import type { HubOrderFulfillment } from "@shared/storeHubFulfillment";
import { parseHubOrderFulfillment, buyerFulfillmentCopy } from "@shared/storeHubFulfillment";
import { parsePublicAvailability, toPublicAvailabilityJson } from "@shared/storeHubAvailability";

const FLAG_ON = new Set(["1", "true", "yes", "on"]);
const NO_STORE: RequestCache = "no-store";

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
    staleTime: 0,
    gcTime: 0,
    queryFn: async () => {
      const res = await fetch("/api/store/availability", { credentials: "include", cache: NO_STORE });
      // A 404 here is the site flag off, or an unexpected miss: show quote_only
      // per SKU rather than an error page. The Hub feed's own 404 arrives as 200
      // with feedStatus "unavailable".
      if (res.status === 404 || !res.ok) {
        return { source: "none" as const, feedStatus: "unavailable" as const, items: [] as PublicAvailabilityRow[] };
      }
      const body = (await res.json()) as { source?: unknown; feedStatus?: unknown; items?: unknown };
      const parsed = parsePublicAvailability({
        version: 1,
        source: body.source === "hub" ? "hub" : undefined,
        items: body.items,
      });
      if (!parsed || body.source !== "hub") {
        return {
          source: "none" as const,
          feedStatus: body.feedStatus === "unavailable" ? ("unavailable" as const) : ("missing" as const),
          items: [] as PublicAvailabilityRow[],
        };
      }
      return {
        source: "hub" as const,
        feedStatus: "ok" as const,
        items: [...parsed.items.values()].map((item) => ({
          ...item,
          buyerLabel: buyerAvailabilityCopy(item),
        })),
      };
    },
  });

  function forSku(siteSku: string): PublicAvailabilityRow | null {
    if (!enabled || !query.data) return null;
    if (query.data.source !== "hub") {
      const fallback = toPublicAvailabilityJson(quoteOnlyFallbackItem(siteSku));
      return fallback;
    }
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
    staleTime: 0,
    gcTime: 0,
    queryFn: async () => {
      const ct = confirmationToken ? `?ct=${encodeURIComponent(confirmationToken)}` : "";
      const res = await fetch(`/api/store/orders/${encodeURIComponent(orderId!)}/fulfillment${ct}`, {
        credentials: "include",
        cache: NO_STORE,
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
