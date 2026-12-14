import { parseHubStoreCatalog, type HubStoreCatalog } from "@shared/storeHubCatalog";

/**
 * The Hub catalog the store checkout prices from.
 *
 * Reads the Hub's public catalog live, with a short cache. If the Hub cannot
 * be reached, the last catalog the site saved is used only while it is fresh
 * (STORE_CATALOG_MAX_AGE_MINUTES, default 360): payment never runs on a price
 * list of unknown age. With neither, there is no catalog and the checkout
 * answers "request a quote".
 */

const FRESH_CACHE_MS = 5 * 60 * 1000;

export interface HubCatalogSources {
  fetchLive: () => Promise<Record<string, unknown> | null>;
  getSnapshot: () => Promise<{ snapshot: Record<string, unknown>; publishedAt: Date } | null>;
  saveSnapshot: (snapshot: Record<string, unknown>) => Promise<void>;
  now?: () => number;
  env?: NodeJS.ProcessEnv;
}

let cache: { at: number; catalog: HubStoreCatalog } | null = null;

export function resetHubCatalogCache(): void {
  cache = null;
}

export function maxSnapshotAgeMs(env: NodeJS.ProcessEnv = process.env): number {
  const minutes = Number(env.STORE_CATALOG_MAX_AGE_MINUTES);
  return (Number.isFinite(minutes) && minutes > 0 ? minutes : 360) * 60 * 1000;
}

export async function loadStoreHubCatalog(sources: HubCatalogSources): Promise<HubStoreCatalog | null> {
  const now = (sources.now ?? Date.now)();
  if (cache && now - cache.at < FRESH_CACHE_MS) return cache.catalog;

  const live = await sources.fetchLive().catch(() => null);
  const fromLive = live ? parseHubStoreCatalog({ source: "hub", ...live }) : null;
  if (fromLive) {
    cache = { at: now, catalog: fromLive };
    await sources.saveSnapshot(live as Record<string, unknown>).catch(() => undefined);
    return fromLive;
  }

  const saved = await sources.getSnapshot().catch(() => null);
  if (saved && now - new Date(saved.publishedAt).getTime() <= maxSnapshotAgeMs(sources.env)) {
    const fromSnapshot = parseHubStoreCatalog({ source: "last_known_good", ...saved.snapshot });
    if (fromSnapshot) {
      cache = { at: now, catalog: fromSnapshot };
      return fromSnapshot;
    }
  }
  return null;
}

/** Production wiring: the same Hub client and snapshot store the public catalog route uses. */
export async function loadStoreHubCatalogFromHub(): Promise<HubStoreCatalog | null> {
  const [{ fetchPublicCatalog }, store, { toPublicCatalog }] = await Promise.all([
    import("./integrations/techSalesClient"),
    import("./integrations/deSyncStore"),
    import("./integrations/clientProjection"),
  ]);
  return loadStoreHubCatalog({
    fetchLive: fetchPublicCatalog,
    getSnapshot: store.getCatalogSnapshot,
    saveSnapshot: (snapshot) => store.saveCatalogSnapshot(toPublicCatalog(snapshot)),
  });
}
