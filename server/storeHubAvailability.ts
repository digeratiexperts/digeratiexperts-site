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
 * Availability is not served from a saved snapshot: a stale "in stock" line
 * would be dishonest. If the Hub cannot be reached, the site shows no stock
 * or lead-time claim.
 */

const FRESH_CACHE_MS = 60 * 1000;

export interface HubAvailabilitySources {
  fetchPublic: () => Promise<Record<string, unknown> | null>;
  fetchStaff: () => Promise<Record<string, unknown> | null>;
  fetchFulfillment: (orderId: string) => Promise<Record<string, unknown> | null>;
  now?: () => number;
  env?: NodeJS.ProcessEnv;
}

type CacheSlot<T> = { at: number; value: T } | null;

let publicCache: CacheSlot<HubAvailabilityFeed<HubAvailabilityItem>> = null;
let staffCache: CacheSlot<HubAvailabilityFeed<HubStaffAvailabilityItem>> = null;

export function resetHubAvailabilityCache(): void {
  publicCache = null;
  staffCache = null;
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
): Promise<HubAvailabilityFeed<HubAvailabilityItem> | null> {
  const env = sources.env ?? process.env;
  if (!isStoreHubAvailabilityEnabled(env)) return null;
  const now = (sources.now ?? Date.now)();
  if (publicCache && now - publicCache.at < FRESH_CACHE_MS) return publicCache.value;
  const live = await sources.fetchPublic().catch(() => null);
  const parsed = live ? parsePublicAvailability({ source: "hub", ...live }) : null;
  if (parsed) publicCache = { at: now, value: parsed };
  return parsed;
}

export async function loadStaffAvailability(
  sources: HubAvailabilitySources = defaultAvailabilitySources(),
): Promise<HubAvailabilityFeed<HubStaffAvailabilityItem> | null> {
  const env = sources.env ?? process.env;
  if (!isStoreHubAvailabilityEnabled(env)) return null;
  const now = (sources.now ?? Date.now)();
  if (staffCache && now - staffCache.at < FRESH_CACHE_MS) return staffCache.value;
  const live = await sources.fetchStaff().catch(() => null);
  const parsed = live ? parseStaffAvailability({ source: "hub", ...live }) : null;
  if (parsed) staffCache = { at: now, value: parsed };
  return parsed;
}

export async function loadOrderFulfillment(
  orderId: string,
  sources: HubAvailabilitySources = defaultAvailabilitySources(),
): Promise<HubOrderFulfillment | null> {
  const env = sources.env ?? process.env;
  if (!isStoreHubAvailabilityEnabled(env)) return null;
  const id = orderId.trim();
  if (!id) return null;
  const live = await sources.fetchFulfillment(id).catch(() => null);
  if (!live) return null;
  const parsed = parseHubOrderFulfillment({ source: "hub", ...live });
  if (parsed && parsed.orderId !== id && parsed.orderId) {
    // The Hub may echo its own id. Accept the record when we asked with the site id.
    return parsed;
  }
  return parsed;
}
