import { afterEach, describe, expect, it, vi } from "vitest";
import { pricing } from "@/data/pricing";
import { storeProducts } from "@/data/storeProducts";
import {
  GUIDE_TIER_KEYS,
  applyHubCatalog,
  guideCatalogSource,
  guideTier,
  hubCatalogWanted,
  loadHubCatalog,
  parseHubPublicCatalog,
  payableGuideLines,
  resetHubCatalog,
} from "./guideCatalog";
import { storeGuidePayEnabled } from "./storeGuideFlag";

afterEach(() => resetHubCatalog());

describe("Hub public catalog over the site snapshot", () => {
  it("only reads the Hub catalog when the build asks for it", () => {
    expect(hubCatalogWanted(undefined)).toBe(false);
    expect(hubCatalogWanted({ VITE_STORE_CATALOG_SOURCE: "local" })).toBe(false);
    expect(hubCatalogWanted({ VITE_STORE_CATALOG_SOURCE: "hub" })).toBe(true);
  });

  it("takes per-user tier prices from the Hub and keeps the snapshot minimums", () => {
    const applied = applyHubCatalog({
      source: "hub",
      tiers: [
        { key: "IT", perUserMonthly: 111 },
        { key: "Business-GCCH", perUserMonthly: 999 },
        { key: "Office", perUserMonthly: "165" },
      ],
    });
    expect(applied).toBe(true);
    expect(guideCatalogSource()).toBe("hub");
    expect(guideTier("it").perUser).toBe(111);
    expect(guideTier("it").monthlyMinimum).toBe(pricing.it.monthlyMinimum);
    expect(guideTier("office").perUser).toBe(pricing.office.user);
  });

  it("ignores missing, empty or malformed catalogs", () => {
    expect(parseHubPublicCatalog(null)).toEqual({});
    expect(parseHubPublicCatalog({ source: "none", tiers: [] })).toEqual({});
    expect(parseHubPublicCatalog({ source: "hub", tiers: [{ key: "it", perUserMonthly: -1 }] })).toEqual({});
    expect(applyHubCatalog({ source: "hub" })).toBe(false);
    expect(guideCatalogSource()).toBe("site-snapshot");
    for (const key of GUIDE_TIER_KEYS) expect(guideTier(key).perUser).toBe(pricing[key].user);
  });

  it("keeps the snapshot when the catalog request fails", async () => {
    const failing = vi.fn(async () => {
      throw new Error("offline");
    }) as unknown as typeof fetch;
    await expect(loadHubCatalog(failing)).resolves.toBe(false);
    const ok = vi.fn(async () => new Response(JSON.stringify({ source: "last_known_good", tiers: [{ key: "Enterprise", perUserMonthly: 300 }] }))) as unknown as typeof fetch;
    await expect(loadHubCatalog(ok)).resolves.toBe(true);
    expect(guideTier("enterprise").perUser).toBe(300);
  });
});

describe("paying for guide items online", () => {
  const oneTime = storeProducts.find(
    (p) =>
      p.isCheckoutEnabled &&
      !p.isContractOnly &&
      p.basePrice > 0 &&
      p.pricingType !== "monthly" &&
      p.pricingType !== "yearly" &&
      !["hardware_physical", "comanaged_subscriptions", "networking_managed", "ucaas_subscriptions"].includes(p.category),
  );
  const physical = storeProducts.find((p) => p.category === "hardware_physical");

  it("is off unless the build turns it on", () => {
    expect(storeGuidePayEnabled(undefined)).toBe(false);
    expect(storeGuidePayEnabled({ VITE_STORE_PAY: "1" })).toBe(true);
  });

  it("offers payment only when every line is a priced one-time item", () => {
    expect(oneTime).toBeDefined();
    const line = { sku: oneTime!.sku, cadence: "one_time", unitPrice: oneTime!.basePrice, qty: 2 };
    expect(payableGuideLines([line])).toEqual([{ productId: oneTime!.id, sku: oneTime!.sku, quantity: 2 }]);
    expect(payableGuideLines([line, { sku: null, cadence: "monthly", unitPrice: null, qty: 1 }])).toBeNull();
    expect(payableGuideLines([{ ...line, cadence: "monthly" }])).toBeNull();
    expect(payableGuideLines([{ ...line, unitPrice: null }])).toBeNull();
    expect(payableGuideLines([])).toBeNull();
    if (physical) expect(payableGuideLines([{ sku: physical.sku, cadence: "one_time", unitPrice: physical.basePrice, qty: 1 }])).toBeNull();
  });
});
