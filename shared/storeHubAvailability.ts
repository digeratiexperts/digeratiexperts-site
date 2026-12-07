/**
 * The store's view of the Hub's availability, cost and payable feed
 * (GET /api/integrations/v1/public-availability and
 * GET /api/integrations/v1/staff-availability, version 1).
 *
 * The Hub is the one source for whether an item can be paid for online, whether
 * it is in stock or will ship in a stated number of days, and (for staff only)
 * unit cost. The site never talks to a distributor. Buyer-facing copy never
 * names a distributor and never invents stock or a lead time.
 *
 * Shared by the server (API routes) and the browser (product cards, product
 * pages), so both read the feed the same way.
 *
 * This is a sister contract to the Hub catalog in storeHubCatalog.ts (which
 * lives on a separate, already-open store branch). Items are keyed by the
 * Hub's `code`. The Hub may also list the site's SKUs in `siteSkus` so this
 * branch can match workshop products before that catalog map is merged.
 */

export const STORE_HUB_AVAILABILITY_ENV = "STORE_HUB_AVAILABILITY";
export const VITE_STORE_HUB_AVAILABILITY_ENV = "VITE_STORE_HUB_AVAILABILITY";

const FLAG_ON = new Set(["1", "true", "yes", "on"]);

/** Off unless the value is a clear on-switch. Unset, empty and anything else is off. */
export function isStoreHubAvailabilityEnabled(env: { [key: string]: string | undefined } = process.env): boolean {
  const raw = (env[STORE_HUB_AVAILABILITY_ENV] ?? "").trim().toLowerCase();
  return FLAG_ON.has(raw);
}

export type HubBuyerAvailabilityState = "in_stock" | "ships_in_days" | "quote_only";

const BUYER_STATES = new Set<string>(["in_stock", "ships_in_days", "quote_only"]);

export interface HubAvailabilityItem {
  code: string;
  siteSkus: string[];
  payableOnline: boolean;
  buyerState: HubBuyerAvailabilityState;
  /** Present only when buyerState is ships_in_days; a whole number of days from 1 to 365. */
  shipsInDays: number | null;
}

/** Staff-only fields. Never returned by the public availability route. */
export interface HubStaffAvailabilityItem extends HubAvailabilityItem {
  unitCostCents: number | null;
  quantityOnHand: number | null;
}

export interface HubAvailabilityFeed<T extends HubAvailabilityItem = HubAvailabilityItem> {
  version: 1;
  publishedAt: string | null;
  items: Map<string, T>;
  bySiteSku: Map<string, T>;
}

function wholeCents(value: unknown): number | null {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0 && value <= 100_000_000 ? value : null;
}

function wholeDays(value: unknown): number | null {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 1 && value <= 365 ? value : null;
}

function wholeQuantity(value: unknown): number | null {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0 && value <= 1_000_000_000 ? value : null;
}

function siteSkusOf(row: Record<string, unknown>): string[] {
  if (!Array.isArray(row.siteSkus)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const value of row.siteSkus) {
    if (typeof value !== "string") continue;
    const sku = value.trim();
    if (!sku || seen.has(sku)) continue;
    seen.add(sku);
    out.push(sku);
  }
  return out;
}

function parseBuyerItem(row: unknown): HubAvailabilityItem | null {
  if (!row || typeof row !== "object") return null;
  const i = row as Record<string, unknown>;
  if (typeof i.code !== "string" || !i.code.trim()) return null;
  const buyerState = typeof i.buyerState === "string" && BUYER_STATES.has(i.buyerState) ? (i.buyerState as HubBuyerAvailabilityState) : null;
  if (!buyerState) return null;
  const shipsInDays = buyerState === "ships_in_days" ? wholeDays(i.shipsInDays) : null;
  if (buyerState === "ships_in_days" && shipsInDays === null) return null;
  return {
    code: i.code.trim(),
    siteSkus: siteSkusOf(i),
    payableOnline: i.payableOnline === true,
    buyerState,
    shipsInDays,
  };
}

function parseStaffItem(row: unknown): HubStaffAvailabilityItem | null {
  const base = parseBuyerItem(row);
  if (!base) return null;
  const i = row as Record<string, unknown>;
  return {
    ...base,
    unitCostCents: wholeCents(i.unitCostCents),
    quantityOnHand: wholeQuantity(i.quantityOnHand),
  };
}

function asFeed<T extends HubAvailabilityItem>(raw: unknown, items: Map<string, T>): HubAvailabilityFeed<T> | null {
  if (!raw || typeof raw !== "object") return null;
  const body = raw as { version?: unknown; source?: unknown; publishedAt?: unknown };
  if (body.version !== 1) return null;
  // The site adds `source`; "none" means the Hub could not be reached or the flag is off.
  if (body.source !== undefined && body.source !== "hub") return null;
  const bySiteSku = new Map<string, T>();
  for (const item of items.values()) {
    for (const sku of item.siteSkus) {
      if (!bySiteSku.has(sku)) bySiteSku.set(sku, item);
    }
  }
  return {
    version: 1,
    publishedAt: typeof body.publishedAt === "string" ? body.publishedAt : null,
    items,
    bySiteSku,
  };
}

/**
 * A version 1 public availability feed, or null when the Hub has not
 * published one (flag off, unreachable, or a body we cannot trust).
 * Cost, quantity and any supplier field are ignored.
 */
export function parsePublicAvailability(raw: unknown): HubAvailabilityFeed<HubAvailabilityItem> | null {
  if (!raw || typeof raw !== "object") return null;
  const body = raw as { items?: unknown };
  if (!Array.isArray(body.items)) return null;
  const items = new Map<string, HubAvailabilityItem>();
  for (const row of body.items) {
    const item = parseBuyerItem(row);
    if (item) items.set(item.code, item);
  }
  return asFeed(raw, items);
}

/** A version 1 staff availability feed. Same fail-closed rules, plus optional cost and on-hand quantity. */
export function parseStaffAvailability(raw: unknown): HubAvailabilityFeed<HubStaffAvailabilityItem> | null {
  if (!raw || typeof raw !== "object") return null;
  const body = raw as { items?: unknown };
  if (!Array.isArray(body.items)) return null;
  const items = new Map<string, HubStaffAvailabilityItem>();
  for (const row of body.items) {
    const item = parseStaffItem(row);
    if (item) items.set(item.code, item);
  }
  return asFeed(raw, items);
}

export function availabilityForSiteSku<T extends HubAvailabilityItem>(
  feed: HubAvailabilityFeed<T> | null | undefined,
  siteSku: string,
): T | null {
  const sku = siteSku.trim();
  if (!sku || !feed) return null;
  return feed.bySiteSku.get(sku) ?? feed.items.get(sku) ?? null;
}

/**
 * Plain buyer-facing copy, or null when there is nothing honest to say.
 * Does not mention a distributor, a quantity, or a cost.
 */
export function buyerAvailabilityCopy(item: Pick<HubAvailabilityItem, "buyerState" | "shipsInDays"> | null | undefined): string | null {
  if (!item) return null;
  if (item.buyerState === "in_stock") return "In stock";
  if (item.buyerState === "ships_in_days") {
    const days = item.shipsInDays;
    if (days === 1) return "Ships in 1 day";
    if (days && days > 1) return `Ships in ${days} days`;
    return null;
  }
  if (item.buyerState === "quote_only") return "Available by quote";
  return null;
}

/** Public JSON for one item: no cost, quantity or supplier fields. */
export function toPublicAvailabilityJson(item: HubAvailabilityItem): {
  code: string;
  siteSkus: string[];
  payableOnline: boolean;
  buyerState: HubBuyerAvailabilityState;
  shipsInDays: number | null;
  buyerLabel: string | null;
} {
  return {
    code: item.code,
    siteSkus: item.siteSkus,
    payableOnline: item.payableOnline,
    buyerState: item.buyerState,
    shipsInDays: item.shipsInDays,
    buyerLabel: buyerAvailabilityCopy(item),
  };
}
