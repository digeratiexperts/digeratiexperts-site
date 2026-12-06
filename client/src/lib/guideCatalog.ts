import { pricing, type ProActiveTierKey } from "@/data/pricing";
import { storeProducts, isResolvedPrice, type StoreProduct } from "@/data/storeProducts";
import { CANONICAL_CSRA_ONE_TIME, CANONICAL_CSRA_STORE_SKU } from "@shared/canonicalCsra";

/*
 * The one place the store guide reads prices.
 *
 * The Hub owns the catalog and pricing. Until the site reads the Hub's public
 * catalog, this adapter serves the site's existing snapshot (storeProducts.ts
 * for SKUs, pricing.ts for ProActive tiers, canonicalCsra.ts for the
 * assessment). It is not a price list of its own: swap the source here and
 * nothing else in the guide changes.
 */

export type GuideCatalogSource = "site-snapshot";
export const GUIDE_CATALOG_SOURCE: GuideCatalogSource = "site-snapshot";

export type GuideCatalogItem = Pick<
  StoreProduct,
  "sku" | "name" | "shortDescription" | "pricingType" | "pricingUnit" | "basePrice" | "isCheckoutEnabled" | "isContractOnly"
>;

export type GuideTierPrice = {
  key: ProActiveTierKey;
  label: string;
  name: string;
  note: string;
  perUser: number;
  monthlyMinimum: number;
};

const BY_SKU = new Map<string, GuideCatalogItem>(storeProducts.map((product) => [product.sku, product]));

export function guideCatalogItem(sku: string): GuideCatalogItem | undefined {
  return BY_SKU.get(sku);
}

export function guideCatalogSkus(): string[] {
  return [...BY_SKU.keys()];
}

/** True when the catalog lets DE show this item's price as-is. */
export function isGuidePriced(item: GuideCatalogItem): boolean {
  return item.isCheckoutEnabled && !item.isContractOnly && isResolvedPrice(item.basePrice);
}

export const GUIDE_TIER_KEYS = Object.keys(pricing) as ProActiveTierKey[];

export function guideTier(key: ProActiveTierKey): GuideTierPrice {
  const t = pricing[key];
  return { key, label: t.label, name: t.name, note: t.note, perUser: t.user, monthlyMinimum: t.monthlyMinimum };
}

export const GUIDE_CSRA = { sku: CANONICAL_CSRA_STORE_SKU, oneTime: CANONICAL_CSRA_ONE_TIME } as const;
