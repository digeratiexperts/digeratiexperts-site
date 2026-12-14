import { describe, expect, it } from "vitest";
import { storeProducts } from "./storeProducts";
import { getProductVendorMarkUrl, getProductVisual } from "./productImages";
import { getProductVendorName, getProductVendorSlug, listVendorsForProducts } from "./storeMerchandising";
import {
  deOwnedServiceSkus,
  getVendorForSku,
  inferVendorFromText,
  internalNetworkingProviderSlugs,
  vendorLogoCatalog,
  internalSecurityProviderSlugs,
  resolveVendorSlug,
  skuVendorMap,
} from "./vendorLogos";

/**
 * #226: DE-owned managed security is sold as DE Security Foundation / Managed
 * Threat Protection. Guardz (primary) and Blackpoint (alternate) are internal
 * providers and must not appear as a Store mark, logo, alt text or vendor badge.
 */
const providerPattern = /guardz|blackpoint/i;

describe("DE-owned Store services carry no third-party provider mark (#226)", () => {
  it("covers the managed security tiers", () => {
    for (const sku of ["DE-SVC-MGD-BUSINESS-MO", "DE-SVC-MGD-ENTERPRISE-MO", "DE-SVC-MGD-CYBER-MO"]) {
      expect(deOwnedServiceSkus.has(sku), sku).toBe(true);
    }
  });

  it("every DE-owned SKU is a real catalog product", () => {
    const catalogSkus = new Set(storeProducts.map((p) => p.sku));
    for (const sku of Array.from(deOwnedServiceSkus)) expect(catalogSkus.has(sku), sku).toBe(true);
  });

  it("DE-owned services fall back to the DE mark (no vendor, no logo)", () => {
    for (const product of storeProducts.filter((p) => deOwnedServiceSkus.has(p.sku))) {
      expect(getVendorForSku(product.sku, product.category), product.sku).toBeNull();
      expect(resolveVendorSlug(product.sku, product.category), product.sku).toBeNull();
      expect(getProductVendorMarkUrl(product.sku, product.category), product.sku).toBeNull();
      expect(getProductVendorSlug(product), product.sku).toBeNull();
      expect(getProductVendorName(product), product.sku).toBeNull();
      const visual = getProductVisual(product);
      expect(visual.vendor, product.sku).toBeNull();
      expect(visual.logoUrl, product.sku).toBeNull();
      expect(visual.alt).toBe(`${product.name} — Digerati Experts`);
    }
  });

  it("does not infer a provider from DE-owned service copy", () => {
    const product = storeProducts.find((p) => p.sku === "DE-SVC-MGD-CYBER-MO")!;
    const polluted = { ...product, description: `${product.description} Blackpoint Guardz Huntress` };
    expect(getProductVisual(polluted).vendor).toBeNull();
  });

  it("no Store product resolves to a Guardz or Blackpoint mark", () => {
    for (const product of storeProducts) {
      const visual = getProductVisual(product);
      const slug = visual.vendor?.slug ?? "";
      expect(internalSecurityProviderSlugs.has(slug), product.sku).toBe(false);
      expect(`${visual.vendor?.name ?? ""} ${visual.logoUrl ?? ""} ${visual.alt}`, product.sku).not.toMatch(providerPattern);
      expect(getProductVendorMarkUrl(product.sku, product.category) ?? "", product.sku).not.toMatch(providerPattern);
    }
    expect(listVendorsForProducts(storeProducts).map((v) => v.slug)).not.toEqual(
      expect.arrayContaining(["guardz"]),
    );
    expect(listVendorsForProducts(storeProducts).map((v) => v.slug)).not.toEqual(
      expect.arrayContaining(["blackpoint"]),
    );
  });

  it("the SKU map assigns no internal security provider", () => {
    for (const [sku, slug] of Object.entries(skuVendorMap)) {
      expect(internalSecurityProviderSlugs.has(slug), sku).toBe(false);
    }
  });
});

describe("DE-owned networking lineup carries no delivery-vendor mark", () => {
  const networkingSkus = [
    "DE-SVC-NET-MANAGED-CORE-MO",
    "DE-SVC-NET-MANAGED-ADV-MO",
    "DE-SVC-NET-MANAGED-MSITE-MO",
    "DE-SVC-NET-ZT-CONNECT-MO",
    "DE-SVC-NET-SECURESITE-PRO-MO",
  ];
  const vendorPattern = /todyl|uplevel|cytracom|controlone|timus/i;

  it("treats the lineup SKUs as DE-owned services", () => {
    for (const sku of networkingSkus) {
      expect(deOwnedServiceSkus.has(sku), sku).toBe(true);
    }
  });

  it("renders the DE mark with no delivery-vendor name", () => {
    for (const product of storeProducts.filter((p) => networkingSkus.includes(p.sku))) {
      expect(getVendorForSku(product.sku, product.category), product.sku).toBeNull();
      const visual = getProductVisual(product);
      expect(visual.vendor, product.sku).toBeNull();
      expect(`${visual.vendor?.name ?? ""} ${visual.logoUrl ?? ""} ${visual.alt}`, product.sku).not.toMatch(vendorPattern);
      expect(visual.alt).toBe(`${product.name} — Digerati Experts`);
    }
  });

  it("does not map those SKUs to an internal networking provider", () => {
    for (const sku of networkingSkus) {
      const slug = skuVendorMap[sku];
      if (slug) expect(internalNetworkingProviderSlugs.has(slug), sku).toBe(false);
    }
  });
});

describe("no Todyl mark anywhere in the Store", () => {
  it("the network cutover window is a DE-owned service", () => {
    expect(deOwnedServiceSkus.has("DE-SVC-NET-CUTOVER-OT")).toBe(true);
    const product = storeProducts.find((p) => p.sku === "DE-SVC-NET-CUTOVER-OT")!;
    expect(getVendorForSku(product.sku, product.category)).toBeNull();
    expect(getProductVisual(product).alt).toBe(`${product.name} — Digerati Experts`);
  });

  it("no SKU, logo catalog entry or text hint resolves to Todyl", () => {
    expect(Object.values(skuVendorMap)).not.toContain("todyl");
    expect(Object.keys(vendorLogoCatalog)).not.toContain("todyl");
    expect(inferVendorFromText("Network cutover delivered on Todyl SASE")).toBeNull();
    for (const product of storeProducts) {
      const visual = getProductVisual(product);
      expect([visual.vendor?.name ?? "", visual.logoUrl ?? ""].join(" "), product.sku).not.toMatch(/todyl/i);
    }
  });
});
