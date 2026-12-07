import { beforeEach, describe, expect, it } from "vitest";
import { loadStoreHubCatalog, maxSnapshotAgeMs, resetHubCatalogCache, type HubCatalogSources } from "./storeHubCatalog";

const live = (price = 1000) => ({
  version: 2,
  publishedAt: "2026-12-07T10:00:00.000Z",
  tiers: [],
  items: [{ code: "OT-ASSESSMENT", name: "Assessment", category: "x", billing: "one_time", unitPriceCents: price, priceListed: true, taxCode: "txcd_20060017", payableOnline: true }],
});
const HOUR = 3600_000;
const T0 = Date.parse("2026-12-07T12:00:00.000Z");

function sources(over: Partial<HubCatalogSources> = {}): HubCatalogSources & { saved: unknown[]; fetches: number } {
  const state = { saved: [] as unknown[], fetches: 0 };
  return Object.assign(state, {
    fetchLive: async () => {
      state.fetches += 1;
      return live();
    },
    getSnapshot: async () => null,
    saveSnapshot: async (s: Record<string, unknown>) => void state.saved.push(s),
    now: () => T0,
    env: {} as NodeJS.ProcessEnv,
    ...over,
  });
}

beforeEach(() => resetHubCatalogCache());

describe("loadStoreHubCatalog", () => {
  it("reads the live Hub catalog, saves a copy and caches it for a few minutes", async () => {
    const s = sources();
    const first = await loadStoreHubCatalog(s);
    expect(first?.items.get("OT-ASSESSMENT")?.unitPriceCents).toBe(1000);
    expect(s.saved).toHaveLength(1);
    await loadStoreHubCatalog({ ...s, now: () => T0 + 60_000 });
    expect(s.fetches).toBe(1);
    await loadStoreHubCatalog({ ...s, now: () => T0 + 6 * 60_000 });
    expect(s.fetches).toBe(2);
  });

  it("uses the saved catalog only while it is fresh", async () => {
    const down = { fetchLive: async () => null };
    const fresh = await loadStoreHubCatalog(
      sources({ ...down, getSnapshot: async () => ({ snapshot: live(900), publishedAt: new Date(T0 - 2 * HOUR) }) }),
    );
    expect(fresh?.items.get("OT-ASSESSMENT")?.unitPriceCents).toBe(900);

    resetHubCatalogCache();
    const stale = await loadStoreHubCatalog(
      sources({ ...down, getSnapshot: async () => ({ snapshot: live(900), publishedAt: new Date(T0 - 7 * HOUR) }) }),
    );
    expect(stale).toBeNull();
  });

  it("honors STORE_CATALOG_MAX_AGE_MINUTES", async () => {
    expect(maxSnapshotAgeMs({})).toBe(360 * 60_000);
    expect(maxSnapshotAgeMs({ STORE_CATALOG_MAX_AGE_MINUTES: "30" } as NodeJS.ProcessEnv)).toBe(30 * 60_000);
    expect(maxSnapshotAgeMs({ STORE_CATALOG_MAX_AGE_MINUTES: "junk" } as NodeJS.ProcessEnv)).toBe(360 * 60_000);
    const tight = await loadStoreHubCatalog(
      sources({
        fetchLive: async () => null,
        env: { STORE_CATALOG_MAX_AGE_MINUTES: "30" } as NodeJS.ProcessEnv,
        getSnapshot: async () => ({ snapshot: live(), publishedAt: new Date(T0 - HOUR) }),
      }),
    );
    expect(tight).toBeNull();
  });

  it("has no catalog when the Hub and the saved copy both fail, or the live answer is not a v2 catalog", async () => {
    expect(await loadStoreHubCatalog(sources({ fetchLive: async () => { throw new Error("down"); }, getSnapshot: async () => { throw new Error("db"); } }))).toBeNull();
    resetHubCatalogCache();
    expect(await loadStoreHubCatalog(sources({ fetchLive: async () => ({ version: 1, tiers: [] }) }))).toBeNull();
  });
});
