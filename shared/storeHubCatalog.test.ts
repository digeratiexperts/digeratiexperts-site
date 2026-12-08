import { describe, expect, it } from "vitest";
import { storeProducts } from "../client/src/data/storeProducts";
import {
  SITE_TO_HUB_ITEMS,
  hubItemForSiteSku,
  lineFactsForSiteSku,
  nameToken,
  parseHubStoreCatalog,
  parseHubTiers,
  payableHubItem,
  siteTierFor,
} from "./storeHubCatalog";

const tier = (over: Record<string, unknown>) => ({
  key: "IT",
  id: "it",
  label: "ProActive IT",
  aliases: ["it", "ProActive IT"],
  perUserMonthly: 125,
  monthlyMinimum: 1600,
  gcch: false,
  ...over,
});
const item = (over: Record<string, unknown>) => ({
  code: "OT-ASSESSMENT",
  name: "Cyber Risk Assessment",
  category: "one_time",
  billing: "one_time",
  unitPriceCents: 250000,
  priceListed: true,
  taxCode: "txcd_20060017",
  payableOnline: true,
  ...over,
});
const v2 = (items: unknown[], tiers: unknown[] = [tier({})]) => ({ version: 2, source: "hub", publishedAt: "2026-12-07T17:00:00.000Z", tiers, items });

describe("site key to Hub code map", () => {
  it("only maps real site items", () => {
    const skus = new Set(storeProducts.map((p) => p.sku));
    for (const key of Object.keys(SITE_TO_HUB_ITEMS)) {
      expect(skus.has(key), key).toBe(true);
      expect(key).toMatch(/^DE-(SVC|HW|DIG)-/);
    }
  });

  it("gives every shipped item a device class, and never maps recurring plans", () => {
    for (const product of storeProducts) {
      const row = SITE_TO_HUB_ITEMS[product.sku];
      if (!row) continue;
      expect(["monthly", "yearly"]).not.toContain(product.pricingType);
      expect(Boolean(row.ship), product.sku).toBe(product.category === "hardware_physical");
    }
    for (const product of storeProducts.filter((p) => p.category === "hardware_physical")) {
      expect(SITE_TO_HUB_ITEMS[product.sku]?.ship, product.sku).toBeDefined();
    }
  });

  it("declares the screen size of laptops", () => {
    for (const row of Object.values(SITE_TO_HUB_ITEMS)) {
      if (row.ship?.deviceClass === "laptop" || row.ship?.deviceClass === "monitor" || row.ship?.deviceClass === "tablet" || row.ship?.deviceClass === "smart_display") {
        expect(row.ship.screenInches).toBeGreaterThan(0);
      }
    }
  });

  it("sends known device and labor facts and does not invent a UPS battery design", () => {
    expect(lineFactsForSiteSku("DE-SVC-NET-ENG-HR").taxCategory).toBe("labor_remote");
    expect(lineFactsForSiteSku("DE-SVC-NET-ONSITE-HR").taxCategory).toBe("labor_onsite");
    expect(lineFactsForSiteSku("DE-SVC-FIELD-INSTALL-HR").taxCategory).toBe("labor_onsite");
    expect(lineFactsForSiteSku("DE-SVC-CONSULT-VCIO-HR").taxCategory).toBeUndefined();
    expect(lineFactsForSiteSku("DE-SVC-CONSULT-VCIO-HR").gaps.some((g) => g.includes("taxCategory"))).toBe(true);

    const ups = lineFactsForSiteSku("DE-HW-INFRA-UPS-1500-OT");
    expect(ups).toMatchObject({ taxCategory: "hardware", deviceClass: "ups" });
    expect(ups.batteryDesign).toBeUndefined();
    expect(ups.gaps.some((g) => g.includes("batteryDesign"))).toBe(true);

    const laptop = lineFactsForSiteSku("DE-HW-ENDPOINT-LT-BASE-OT");
    expect(laptop).toMatchObject({ taxCategory: "hardware", deviceClass: "laptop", screenInches: 14 });

    const fromHub = lineFactsForSiteSku("DE-HW-INFRA-UPS-1500-OT", {
      code: "RES-HARDWARE",
      name: "UPS",
      category: "hardware",
      billing: "one_time",
      unitPriceCents: 1,
      priceListed: true,
      taxCode: "txcd_99999999",
      payableOnline: false,
      batteryDesign: "user_removable",
    });
    expect(fromHub.batteryDesign).toBe("user_removable");
    expect(fromHub.gaps.some((g) => g.includes("batteryDesign"))).toBe(false);
  });
});

describe("tiers by id or alias", () => {
  it("matches the site's keys through id and aliases, and treats GCC High as its own tier", () => {
    expect(siteTierFor(tier({}) as any)).toBe("it");
    expect(siteTierFor(tier({ key: "Enterprise", id: "enterprise", label: "ProActive Enterprise", aliases: ["enterprise", "ProActive Enterprise"] }) as any)).toBe("enterprise");
    expect(siteTierFor(tier({ key: "Enterprise-GCCH", id: "enterprise-gcch", label: "ProActive Enterprise GCCH", aliases: ["Enterprise GCCH"], gcch: true }) as any)).toBeNull();
    expect(siteTierFor({ key: "Odd", id: "x", label: "Office", aliases: [] })).toBe("office");
    expect(nameToken(" Enterprise_GCCH ")).toBe("enterprisegcch");
  });

  it("reads version 1 and 2 tier lists and ignores a missing Hub", () => {
    expect(parseHubTiers({ source: "hub", tiers: [{ key: "IT", perUserMonthly: 125 }] })).toHaveLength(1);
    expect(parseHubTiers({ source: "none", tiers: [] })).toEqual([]);
    expect(parseHubTiers({ source: "hub", tiers: [{ key: "IT", perUserMonthly: -1 }, "x"] })).toEqual([]);
    expect(parseHubTiers(v2([]))[0]).toMatchObject({ id: "it", monthlyMinimum: 1600 });
  });
});

describe("items and payable", () => {
  it("is null until the Hub publishes version 2 items", () => {
    expect(parseHubStoreCatalog({ version: 1, tiers: [] })).toBeNull();
    expect(parseHubStoreCatalog(null)).toBeNull();
  });

  it("is payable only when the Hub says so and it has a price and a tax code", () => {
    const sku = Object.entries(SITE_TO_HUB_ITEMS).find(([, v]) => v.code === "OT-ASSESSMENT")![0];
    const ok = parseHubStoreCatalog(v2([item({})]))!;
    expect(payableHubItem(ok, sku)?.taxCode).toBe("txcd_20060017");
    for (const bad of [
      item({ payableOnline: false }),
      item({ taxCode: null }),
      item({ taxCode: "txcd_1" }),
      item({ unitPriceCents: null }),
      item({ unitPriceCents: 0 }),
      item({ billing: "recurring" }),
    ]) {
      const catalog = parseHubStoreCatalog(v2([bad]))!;
      expect(hubItemForSiteSku(catalog, sku)).not.toBeNull();
      expect(payableHubItem(catalog, sku), JSON.stringify(bad)).toBeNull();
    }
  });

  it("finds nothing for an unmapped key or a code the Hub does not list", () => {
    const catalog = parseHubStoreCatalog(v2([item({})]))!;
    expect(hubItemForSiteSku(catalog, "DE-SVC-NOT-MAPPED")).toBeNull();
    expect(hubItemForSiteSku(parseHubStoreCatalog(v2([item({ code: "OTHER" })])), Object.keys(SITE_TO_HUB_ITEMS)[0])).toBeNull();
  });
});
