import { pricing, type ProActiveTierKey } from "@/data/pricing";
import { storeProducts, isResolvedPrice, type StoreProduct } from "@/data/storeProducts";
import { CANONICAL_CSRA_ONE_TIME, CANONICAL_CSRA_STORE_SKU } from "@shared/canonicalCsra";
import { parseHubStoreCatalog, parseHubTiers, payableHubItem, siteTierFor, type HubStoreCatalog } from "@shared/storeHubCatalog";

/*
 * The one place the store guide reads prices.
 *
 * The Hub owns the catalog and pricing. This adapter serves the site's
 * snapshot (storeProducts.ts for items, pricing.ts for ProActive tiers,
 * canonicalCsra.ts for the assessment) and, when the build sets
 * VITE_STORE_CATALOG_SOURCE=hub, lays the Hub's published public catalog over
 * it: tier prices and minimums (matched by the Hub tier id or alias), and,
 * once the Hub publishes items (catalog v2), the price and "payable online"
 * flag of each item it sells, keyed by Hub code through shared/storeHubCatalog.
 * Anything the Hub does not publish comes from the snapshot. Nothing else in
 * the guide reads prices.
 */

export type GuideCatalogSource = "site-snapshot" | "hub";
/** The source the guide starts from before the Hub catalog loads. */
export const GUIDE_CATALOG_SOURCE: GuideCatalogSource = "site-snapshot";
export const GUIDE_HUB_CATALOG_PATH = "/api/integrations/v1/public-catalog";

export type GuideCatalogItem = Pick<
  StoreProduct,
  "id" | "sku" | "name" | "shortDescription" | "category" | "pricingType" | "pricingUnit" | "basePrice" | "isCheckoutEnabled" | "isContractOnly"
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
  const item = BY_SKU.get(sku);
  // An item the Hub sells online shows the price the Hub will charge.
  const hub = item ? payableHubItem(hubCatalog, sku) : null;
  return item && hub && hub.unitPriceCents !== null ? { ...item, basePrice: hub.unitPriceCents / 100 } : item;
}

export function guideCatalogSkus(): string[] {
  return [...BY_SKU.keys()];
}

/** True when the catalog lets DE show this item's price as-is. */
export function isGuidePriced(item: GuideCatalogItem): boolean {
  return item.isCheckoutEnabled && !item.isContractOnly && isResolvedPrice(item.basePrice);
}

export const GUIDE_TIER_KEYS = Object.keys(pricing) as ProActiveTierKey[];

/* ------------------------------ Hub catalog ------------------------------ */

type HubTierPrices = Partial<Record<ProActiveTierKey, { perUser: number; monthlyMinimum: number | null }>>;
let hubTierPrices: HubTierPrices = {};
let hubCatalog: HubStoreCatalog | null = null;

/** True when the build asks the guide to read the Hub's published catalog. */
export function hubCatalogWanted(env: { readonly [key: string]: unknown } | undefined): boolean {
  return env?.VITE_STORE_CATALOG_SOURCE === "hub";
}

/**
 * Reads the tiers of the site's copy of the Hub public catalog. A Hub tier is
 * matched to the site's tier by its id or any alias, never by its label; the
 * GCC High tiers match none. Anything unexpected is ignored, so a bad or empty
 * catalog leaves the snapshot in place.
 */
export function parseHubPublicCatalog(raw: unknown): HubTierPrices {
  const out: HubTierPrices = {};
  for (const tier of parseHubTiers(raw)) {
    const siteKey = siteTierFor(tier);
    if (!siteKey || !GUIDE_TIER_KEYS.includes(siteKey) || tier.gcch) continue;
    out[siteKey] = { perUser: tier.perUserMonthly, monthlyMinimum: tier.monthlyMinimum };
  }
  return out;
}

/** Applies a Hub catalog; returns true when it changed at least one price source. */
export function applyHubCatalog(raw: unknown): boolean {
  const next = parseHubPublicCatalog(raw);
  hubTierPrices = next;
  hubCatalog = parseHubStoreCatalog(raw);
  return Object.keys(next).length > 0 || (hubCatalog?.items.size ?? 0) > 0;
}

export function resetHubCatalog(): void {
  hubTierPrices = {};
  hubCatalog = null;
}

export function guideCatalogSource(): GuideCatalogSource {
  return Object.keys(hubTierPrices).length || hubCatalog ? "hub" : GUIDE_CATALOG_SOURCE;
}

/** Loads the Hub catalog through the site. Never throws; false keeps the snapshot. */
export async function loadHubCatalog(fetchImpl: typeof fetch = fetch): Promise<boolean> {
  try {
    const response = await fetchImpl(GUIDE_HUB_CATALOG_PATH, { headers: { Accept: "application/json" }, credentials: "same-origin" });
    if (!response.ok) return false;
    return applyHubCatalog(await response.json());
  } catch {
    return false;
  }
}

export function guideTier(key: ProActiveTierKey): GuideTierPrice {
  const t = pricing[key];
  const hub = hubTierPrices[key];
  return { key, label: t.label, name: t.name, note: t.note, perUser: hub?.perUser ?? t.user, monthlyMinimum: hub?.monthlyMinimum ?? t.monthlyMinimum };
}

/* --------------------------- Paying online -------------------------------- */

/** Categories the store never takes payment for online (recurring or shipped). */
const NOT_PAYABLE_ONLINE = new Set<string>(["comanaged_subscriptions", "networking_managed", "ucaas_subscriptions", "hardware_physical"]);

export type PayableGuideLine = { productId: string; sku: string; quantity: number };

/**
 * The cart lines the buyer can pay for on /store/pay, or null when any line
 * must be quoted (recurring plans, hardware, unpriced items, or anything the
 * Hub catalog does not mark payable online, including when the catalog has not
 * loaded). The server prices and checks the cart again; this only decides
 * whether to offer it.
 */
export function payableGuideLines(
  lines: readonly { sku: string | null; cadence: string; unitPrice: number | null; qty: number }[],
): PayableGuideLine[] | null {
  const live = lines.filter((line) => line.qty > 0);
  if (!live.length) return null;
  const out: PayableGuideLine[] = [];
  for (const line of live) {
    if (!line.sku || line.cadence !== "one_time" || line.unitPrice === null) return null;
    const item = BY_SKU.get(line.sku);
    if (!item || !isGuidePriced(item) || NOT_PAYABLE_ONLINE.has(item.category)) return null;
    if (item.pricingType === "monthly" || item.pricingType === "yearly") return null;
    if (!payableHubItem(hubCatalog, item.sku)) return null;
    out.push({ productId: item.id, sku: item.sku, quantity: line.qty });
  }
  return out;
}

export const GUIDE_CSRA = { sku: CANONICAL_CSRA_STORE_SKU, oneTime: CANONICAL_CSRA_ONE_TIME } as const;
