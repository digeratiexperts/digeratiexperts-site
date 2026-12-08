import { afterEach, describe, expect, it, vi } from "vitest";
import { pricing } from "@/data/pricing";
import { storeProducts } from "@/data/storeProducts";
import { CANONICAL_CSRA_STORE_SKU } from "@shared/canonicalCsra";
import { SITE_TO_HUB_ITEMS } from "@shared/storeHubCatalog";
import {
  GUIDE_TIER_KEYS,
  applyHubCatalog,
  commercialKeyForGcchTier,
  guideCatalogItem,
  guideCatalogSource,
  guideGcchTier,
  guideTier,
  hubCatalogWanted,
  isHubGcchTier,
  loadHubCatalog,
  parseHubGcchCatalog,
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

  it("matches tiers by the Hub id or an alias, and takes the Hub minimum", () => {
    applyHubCatalog({
      source: "hub",
      tiers: [
        { key: "PA-BUS", id: "business", label: "ProActive Business", aliases: ["Business"], perUserMonthly: 250, monthlyMinimum: 2500, gcch: false },
        { key: "X-ENT", id: "enterprise-plan", label: "Enterprise plan", aliases: ["Enterprise"], perUserMonthly: 320, monthlyMinimum: 4000, gcch: false },
        { key: "ENT-GCCH", id: "enterprise-gcch", label: "Enterprise GCCH", aliases: ["Enterprise-GCCH", "Enterprise GCCH"], perUserMonthly: 999, monthlyMinimum: 9999, gcch: true },
      ],
    });
    expect(guideTier("business")).toMatchObject({ perUser: 250, monthlyMinimum: 2500 });
    expect(guideTier("enterprise")).toMatchObject({ perUser: 320, monthlyMinimum: 4000 });
    expect(guideTier("it").perUser).toBe(pricing.it.user);
    expect(guideGcchTier("enterprise")).toMatchObject({ perUser: 999, monthlyMinimum: 9999, label: "Enterprise GCCH" });
    expect(guideGcchTier("business").perUser).toBeNull();
  });

  it("keeps GCC High prices off the commercial tiers and quotes them when the Hub has no price", () => {
    expect(parseHubPublicCatalog({ source: "hub", tiers: [{ key: "Business-GCCH", perUserMonthly: 999, gcch: true }] })).toEqual({});
    expect(parseHubGcchCatalog({ source: "hub", tiers: [{ key: "Business-GCCH", perUserMonthly: 999, gcch: true }] }).business).toMatchObject({
      perUser: 999,
      monthlyMinimum: null,
    });
    expect(isHubGcchTier({ key: "Business-GCCH", id: "Business-GCCH", label: "Business-GCCH", aliases: [], gcch: false })).toBe(true);
    expect(commercialKeyForGcchTier({ key: "ENT-GCCH", id: "enterprise-gcch", label: "ProActive Enterprise GCCH", aliases: ["Enterprise GCCH"] })).toBe("enterprise");
    expect(guideGcchTier("it").perUser).toBeNull();
    expect(guideGcchTier("it").label).toBe("ProActive IT GCCH");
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

  const csra = storeProducts.find((p) => p.sku === CANONICAL_CSRA_STORE_SKU)!;
  const csraLine = { sku: CANONICAL_CSRA_STORE_SKU, cadence: "one_time", unitPrice: csra.basePrice, qty: 2 };
  const hubItem = (over: Record<string, unknown> = {}) => ({
    code: SITE_TO_HUB_ITEMS[CANONICAL_CSRA_STORE_SKU].code,
    name: "Assessment",
    category: "assessments",
    billing: "one_time",
    unitPriceCents: 240_000,
    priceListed: true,
    taxCode: "txcd_20060017",
    payableOnline: true,
    ...over,
  });
  const catalogWith = (items: unknown[]) => ({ source: "hub", version: 2, tiers: [], items });

  it("offers payment only when the Hub marks the item payable online", () => {
    // No Hub catalog loaded: nothing is offered.
    expect(payableGuideLines([csraLine])).toBeNull();
    applyHubCatalog(catalogWith([hubItem({ payableOnline: false })]));
    expect(payableGuideLines([csraLine])).toBeNull();
    applyHubCatalog(catalogWith([hubItem({ taxCode: null })]));
    expect(payableGuideLines([csraLine])).toBeNull();
    applyHubCatalog(catalogWith([hubItem({ code: "SOMETHING-ELSE" })]));
    expect(payableGuideLines([csraLine])).toBeNull();
    applyHubCatalog(catalogWith([hubItem()]));
    expect(payableGuideLines([csraLine])).toEqual([{ productId: csra.id, sku: csra.sku, quantity: 2 }]);
  });

  it("shows the price the Hub will charge for a payable item", () => {
    expect(guideCatalogItem(CANONICAL_CSRA_STORE_SKU)?.basePrice).toBe(csra.basePrice);
    applyHubCatalog(catalogWith([hubItem()]));
    expect(guideCatalogItem(CANONICAL_CSRA_STORE_SKU)?.basePrice).toBe(2400);
    applyHubCatalog(catalogWith([hubItem({ payableOnline: false })]));
    expect(guideCatalogItem(CANONICAL_CSRA_STORE_SKU)?.basePrice).toBe(csra.basePrice);
  });

  it("still offers payment only when every line is a priced one-time item", () => {
    applyHubCatalog(catalogWith([hubItem()]));
    expect(oneTime).toBeDefined();
    const line = csraLine;
    expect(payableGuideLines([line, { sku: null, cadence: "monthly", unitPrice: null, qty: 1 }])).toBeNull();
    expect(payableGuideLines([{ ...line, cadence: "monthly" }])).toBeNull();
    expect(payableGuideLines([{ ...line, unitPrice: null }])).toBeNull();
    expect(payableGuideLines([])).toBeNull();
    if (physical) expect(payableGuideLines([{ sku: physical.sku, cadence: "one_time", unitPrice: physical.basePrice, qty: 1 }])).toBeNull();
  });
});
