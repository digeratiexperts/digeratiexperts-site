import {
  isStoreHubAvailabilityEnabled,
  parsePublicAvailability,
  parseStaffAvailability,
  type HubAvailabilityFeed,
  type HubAvailabilityItem,
  type HubStaffAvailabilityItem,
} from "@shared/storeHubAvailability";
import { parseHubOrderFulfillment, type HubOrderFulfillment } from "@shared/storeHubFulfillment";

/**
 * Live Hub availability and order fulfillment, used only while
 * STORE_HUB_AVAILABILITY is on.
 *
 * The Hub sends Cache-Control: no-store. The site does not keep an in-process
 * cache of the feed. If the Hub answers 404 (feed flag off) or cannot be
 * reached, the routes fall back to quote_only for a requested SKU rather than
 * an error page, and they never invent stock, a lead time or a payable flag.
 */

/** The Hub feed is not cached (Cache-Control: no-store). Kept as a no-op for existing tests. */
export function resetHubAvailabilityCache(): void {}

export type HubGetResult =
  | { ok: true; body: Record<string, unknown> }
  | { ok: false; unavailable: boolean };

export interface HubAvailabilitySources {
  fetchPublic: () => Promise<HubGetResult | Record<string, unknown> | null>;
  fetchStaff: () => Promise<HubGetResult | Record<string, unknown> | null>;
  fetchFulfillment: (orderId: string) => Promise<HubGetResult | Record<string, unknown> | null>;
  env?: NodeJS.ProcessEnv;
}

export type LoadedAvailability<T extends HubAvailabilityItem> = {
  feed: HubAvailabilityFeed<T> | null;
  /** True when the Hub answered 404 (DISTRIBUTOR_FEED_ENABLED is not on). */
  unavailable: boolean;
};

export function normalizeHubGetResult(value: HubGetResult | Record<string, unknown> | null): HubGetResult {
  if (value && typeof value === "object" && "ok" in value && typeof (value as HubGetResult).ok === "boolean") {
    return value as HubGetResult;
  }
  if (!value) return { ok: false, unavailable: false };
  return { ok: true, body: value as Record<string, unknown> };
}

export function defaultAvailabilitySources(): HubAvailabilitySources {
  return {
    async fetchPublic() {
      const { fetchPublicAvailability } = await import("./integrations/techSalesClient");
      return fetchPublicAvailability();
    },
    async fetchStaff() {
      const { fetchStaffAvailability } = await import("./integrations/techSalesClient");
      return fetchStaffAvailability();
    },
    async fetchFulfillment(orderId: string) {
      const { fetchOrderFulfillment } = await import("./integrations/techSalesClient");
      return fetchOrderFulfillment(orderId);
    },
  };
}

export async function loadPublicAvailability(
  sources: HubAvailabilitySources = defaultAvailabilitySources(),
): Promise<LoadedAvailability<HubAvailabilityItem>> {
  const env = sources.env ?? process.env;
  if (!isStoreHubAvailabilityEnabled(env)) return { feed: null, unavailable: false };
  try {
    const result = normalizeHubGetResult(await sources.fetchPublic());
    if (!result.ok) return { feed: null, unavailable: result.unavailable };
    return { feed: parsePublicAvailability({ source: "hub", ...result.body }), unavailable: false };
  } catch {
    return { feed: null, unavailable: false };
  }
}

export async function loadStaffAvailability(
  sources: HubAvailabilitySources = defaultAvailabilitySources(),
): Promise<LoadedAvailability<HubStaffAvailabilityItem>> {
  const env = sources.env ?? process.env;
  if (!isStoreHubAvailabilityEnabled(env)) return { feed: null, unavailable: false };
  try {
    const result = normalizeHubGetResult(await sources.fetchStaff());
    if (!result.ok) return { feed: null, unavailable: result.unavailable };
    return { feed: parseStaffAvailability({ source: "hub", ...result.body }), unavailable: false };
  } catch {
    return { feed: null, unavailable: false };
  }
}

export async function loadOrderFulfillment(
  orderId: string,
  sources: HubAvailabilitySources = defaultAvailabilitySources(),
): Promise<HubOrderFulfillment | null> {
  const env = sources.env ?? process.env;
  if (!isStoreHubAvailabilityEnabled(env)) return null;
  const id = orderId.trim();
  if (!id) return null;
  try {
    const result = normalizeHubGetResult(await sources.fetchFulfillment(id));
    if (!result.ok) return null;
    const parsed = parseHubOrderFulfillment({ source: "hub", ...result.body });
    if (parsed && parsed.orderId !== id && parsed.orderId) {
      // The Hub may echo its own id. Accept the record when we asked with the site id.
      return parsed;
    }
    return parsed;
  } catch {
    return null;
  }
}
