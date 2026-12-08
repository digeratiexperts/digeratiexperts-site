import { CANONICAL_CSRA_HUB_SKU, CANONICAL_CSRA_STORE_SKU } from "./canonicalCsra";

/**
 * The store's view of the Hub's public catalog (GET /api/integrations/v1/public-catalog,
 * proxied by the site; version 2 when the Hub publishes items).
 *
 * The Hub is the one source for prices, tax codes and "can this be paid for
 * online". It names its items by `code` (its own SKU codes). The site's
 * DE-SVC / DE-HW / DE-DIG keys are not Hub codes, so this file holds the one
 * map between them. A site item that is not in the map, or whose Hub item is
 * not marked payable online, is sold by quote only.
 *
 * Shared by the server (checkout) and the browser (the guide), so both read
 * the catalog the same way.
 */

export const HUB_DEVICE_CLASSES = [
  "laptop",
  "tablet",
  "monitor",
  "smart_display",
  "phone",
  "ups",
  "network",
  "battery",
  "other",
] as const;
export type HubDeviceClass = (typeof HUB_DEVICE_CLASSES)[number];

export const HUB_BATTERY_DESIGNS = ["embedded", "user_removable", "none"] as const;
export type HubBatteryDesign = (typeof HUB_BATTERY_DESIGNS)[number];

export const HUB_TAX_CATEGORIES = [
  "saas",
  "managed_service",
  "labor",
  "labor_remote",
  "labor_onsite",
  "hardware",
  "shipping",
  "delivery_fee",
  "telecom",
  "ewaste_fee",
  "covered_electronic_device_fee",
  "battery_fee",
] as const;
export type HubTaxCategory = (typeof HUB_TAX_CATEGORIES)[number];

/** Categories the Hub quotes itself. The site must never send these as cart lines to a shipping or tax quote. */
export const HUB_SUPPLIED_TAX_CATEGORIES: ReadonlySet<HubTaxCategory> = new Set([
  "shipping",
  "delivery_fee",
  "ewaste_fee",
  "covered_electronic_device_fee",
  "battery_fee",
]);

const DEVICE_CLASS_SET = new Set<string>(HUB_DEVICE_CLASSES);
const BATTERY_DESIGN_SET = new Set<string>(HUB_BATTERY_DESIGNS);
const TAX_CATEGORY_SET = new Set<string>(HUB_TAX_CATEGORIES);
const DISPLAY_DEVICE_CLASSES = new Set<HubDeviceClass>(["laptop", "tablet", "monitor", "smart_display"]);

export function isHubDeviceClass(value: unknown): value is HubDeviceClass {
  return typeof value === "string" && DEVICE_CLASS_SET.has(value);
}
export function isHubBatteryDesign(value: unknown): value is HubBatteryDesign {
  return typeof value === "string" && BATTERY_DESIGN_SET.has(value);
}
export function isHubTaxCategory(value: unknown): value is HubTaxCategory {
  return typeof value === "string" && TAX_CATEGORY_SET.has(value);
}

export interface SiteHubMapping {
  /** The Hub item code. */
  code: string;
  /** Present for goods that ship: what the Hub shipping and tax quotes need for fee eligibility. */
  ship?: { deviceClass: HubDeviceClass; screenInches?: number; batteryDesign?: HubBatteryDesign };
  /** How the line is taxed. Labor must be `labor_remote` or `labor_onsite` when the location is known. */
  taxCategory?: HubTaxCategory;
}

export interface CatalogLineFacts {
  taxCategory?: HubTaxCategory;
  deviceClass?: HubDeviceClass;
  screenInches?: number;
  batteryDesign?: HubBatteryDesign;
  /** Fields the site cannot source. Never invent a value to fill these. */
  gaps: string[];
}

/**
 * Site store key -> Hub item code.
 *
 * Only identities that are not in doubt are listed. A key left out is not an
 * oversight: it has no matching Hub item yet (the three co-managed onboarding
 * sizes, for example, share one Hub item), and it stays quote-only until the
 * Hub publishes one. Recurring plans are not listed because they are not paid
 * for online.
 *
 * The hardware rows map to the Hub's resale categories. Those carry no list
 * price or tax code today, so they cannot be paid for online; the rows exist
 * to carry the shipping facts (device class, screen size) for when the Hub
 * publishes specific payable hardware items.
 */
export const SITE_TO_HUB_ITEMS: Readonly<Record<string, SiteHubMapping>> = {
  // Assessments
  [CANONICAL_CSRA_STORE_SKU]: { code: CANONICAL_CSRA_HUB_SKU },
  // Labor. Location comes from the SKU name or Hub code, never guessed.
  "DE-SVC-NET-ENG-HR": { code: "LAB-REMOTE-ENGINEER", taxCategory: "labor_remote" },
  "DE-SVC-NET-ONSITE-HR": { code: "LAB-ONSITE", taxCategory: "labor_onsite" },
  "DE-SVC-CONSULT-VCIO-HR": { code: "LAB-VCIO" },
  "DE-SVC-FIELD-INSTALL-HR": { code: "OT-HARDWARE-INSTALL", taxCategory: "labor_onsite" },
  // Hardware (ships). deviceClass follows the site SKU's product type.
  // batteryDesign is omitted unless the Hub catalog or a manufacturer notice
  // provides it — a UPS in particular has no default.
  "DE-HW-NET-FW-SMB-OT": { code: "RES-FIREWALL", ship: { deviceClass: "network" }, taxCategory: "hardware" },
  "DE-HW-NET-SW-24-OT": { code: "RES-NETWORK-GEAR", ship: { deviceClass: "network" }, taxCategory: "hardware" },
  "DE-HW-NET-AP-BIZ-OT": { code: "RES-NETWORK-GEAR", ship: { deviceClass: "network" }, taxCategory: "hardware" },
  "DE-HW-INFRA-UPS-1500-OT": { code: "RES-HARDWARE", ship: { deviceClass: "ups" }, taxCategory: "hardware" },
  "DE-HW-ENDPOINT-PC-BASE-OT": { code: "RES-HARDWARE", ship: { deviceClass: "other" }, taxCategory: "hardware" },
  // The laptop's product page lists a 14 inch display.
  "DE-HW-ENDPOINT-LT-BASE-OT": { code: "RES-HARDWARE", ship: { deviceClass: "laptop", screenInches: 14 }, taxCategory: "hardware" },
  "DE-HW-UC-PHONE-STD-OT": { code: "RES-HARDWARE", ship: { deviceClass: "phone" }, taxCategory: "hardware" },
  "DE-HW-UC-PHONE-EXEC-OT": { code: "RES-HARDWARE", ship: { deviceClass: "phone" }, taxCategory: "hardware" },
  "DE-HW-UC-HDST-STD-OT": { code: "RES-HARDWARE", ship: { deviceClass: "other" }, taxCategory: "hardware" },
};

export function hubCodeForSiteSku(siteSku: string): string | null {
  return SITE_TO_HUB_ITEMS[siteSku]?.code ?? null;
}

/* --------------------------------- tiers --------------------------------- */

export type SiteProActiveKey = "it" | "office" | "business" | "enterprise";
export const SITE_PROACTIVE_KEYS: readonly SiteProActiveKey[] = ["it", "office", "business", "enterprise"];

/** Names compare ignoring case, spaces, hyphens and underscores, as the Hub does. */
export function nameToken(value: unknown): string {
  return typeof value === "string" ? value.trim().toLowerCase().replace(/[\s_-]+/g, "") : "";
}

export interface HubCatalogTier {
  key: string;
  id: string;
  label: string;
  aliases: string[];
  perUserMonthly: number;
  monthlyMinimum: number | null;
  gcch: boolean;
}

/**
 * The site's ProActive tier a Hub tier is, matched by the Hub's `id` or any of
 * its `aliases` (and its key or label). "Enterprise GCCH" and "Enterprise-GCCH"
 * both land on the GCC High tier, which is not a site price tier, so it
 * returns null here.
 */
export function siteTierFor(tier: Pick<HubCatalogTier, "key" | "id" | "label" | "aliases">): SiteProActiveKey | null {
  const names = new Set([tier.id, tier.key, tier.label, ...tier.aliases].map(nameToken).filter(Boolean));
  for (const key of SITE_PROACTIVE_KEYS) if (names.has(key)) return key;
  return null;
}

/* --------------------------------- items --------------------------------- */

export type HubBilling = "one_time" | "recurring" | "usage" | "pass_through";

export interface HubCatalogItem {
  code: string;
  name: string;
  category: string;
  billing: HubBilling;
  unitPriceCents: number | null;
  priceListed: boolean;
  taxCode: string | null;
  payableOnline: boolean;
  /** Present only when the Hub catalog publishes them. The public catalog does not today. */
  taxCategory?: HubTaxCategory;
  deviceClass?: HubDeviceClass;
  screenInches?: number;
  batteryDesign?: HubBatteryDesign;
}

export interface HubStoreCatalog {
  publishedAt: string | null;
  tiers: HubCatalogTier[];
  items: Map<string, HubCatalogItem>;
}

const TAX_CODE = /^txcd_\d{8}$/;
const BILLINGS = new Set<string>(["one_time", "recurring", "usage", "pass_through"]);

function wholeCents(value: unknown): number | null {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0 && value <= 100_000_000 ? value : null;
}

/** The tier list from a version 1 or 2 catalog. Anything off about a row drops that row. */
export function parseHubTiers(raw: unknown): HubCatalogTier[] {
  if (!raw || typeof raw !== "object") return [];
  const body = raw as { source?: unknown; tiers?: unknown };
  // The site adds `source`; "none" means the Hub could not be reached.
  if (body.source !== undefined && body.source !== "hub" && body.source !== "last_known_good") return [];
  if (!Array.isArray(body.tiers)) return [];
  const out: HubCatalogTier[] = [];
  for (const row of body.tiers) {
    if (!row || typeof row !== "object") continue;
    const t = row as Record<string, unknown>;
    const perUser = t.perUserMonthly;
    if (typeof t.key !== "string" || typeof perUser !== "number" || !Number.isFinite(perUser) || perUser <= 0 || perUser > 100_000) continue;
    const minimum = t.monthlyMinimum;
    out.push({
      key: t.key,
      id: typeof t.id === "string" ? t.id : t.key,
      label: typeof t.label === "string" ? t.label : t.key,
      aliases: Array.isArray(t.aliases) ? t.aliases.filter((a): a is string => typeof a === "string") : [],
      perUserMonthly: perUser,
      monthlyMinimum: typeof minimum === "number" && Number.isFinite(minimum) && minimum > 0 && minimum <= 10_000_000 ? minimum : null,
      gcch: t.gcch === true,
    });
  }
  return out;
}

/**
 * A version 2 catalog (tiers and items), or null when the Hub has not
 * published items (flag off, or the Hub was not reachable).
 */
export function parseHubStoreCatalog(raw: unknown): HubStoreCatalog | null {
  if (!raw || typeof raw !== "object") return null;
  const body = raw as { version?: unknown; items?: unknown; publishedAt?: unknown };
  if (body.version !== 2 || !Array.isArray(body.items)) return null;
  const tiers = parseHubTiers(raw);
  const items = new Map<string, HubCatalogItem>();
  for (const row of body.items) {
    if (!row || typeof row !== "object") continue;
    const i = row as Record<string, unknown>;
    if (typeof i.code !== "string" || !i.code) continue;
    const billing = typeof i.billing === "string" && BILLINGS.has(i.billing) ? (i.billing as HubBilling) : null;
    if (!billing) continue;
    const unit = wholeCents(i.unitPriceCents);
    const taxCode = typeof i.taxCode === "string" && TAX_CODE.test(i.taxCode) ? i.taxCode : null;
    const screen = typeof i.screenInches === "number" && Number.isFinite(i.screenInches) && i.screenInches > 0 && i.screenInches < 100 ? i.screenInches : undefined;
    items.set(i.code, {
      code: i.code,
      name: typeof i.name === "string" ? i.name : i.code,
      category: typeof i.category === "string" ? i.category : "",
      billing,
      unitPriceCents: unit,
      priceListed: i.priceListed === true,
      taxCode,
      // Payable only when the Hub says so AND the facts the site needs are there.
      payableOnline: i.payableOnline === true && billing === "one_time" && unit !== null && unit > 0 && taxCode !== null,
      ...(isHubTaxCategory(i.taxCategory) ? { taxCategory: i.taxCategory } : {}),
      ...(isHubDeviceClass(i.deviceClass) ? { deviceClass: i.deviceClass } : {}),
      ...(screen !== undefined ? { screenInches: screen } : {}),
      ...(isHubBatteryDesign(i.batteryDesign) ? { batteryDesign: i.batteryDesign } : {}),
    });
  }
  return {
    publishedAt: typeof body.publishedAt === "string" ? body.publishedAt : null,
    tiers,
    items,
  };
}

/** The Hub item for a site store key, or null when the key is unmapped or the Hub has no such item. */
export function hubItemForSiteSku(catalog: HubStoreCatalog | null | undefined, siteSku: string): HubCatalogItem | null {
  const code = hubCodeForSiteSku(siteSku);
  return (code && catalog?.items.get(code)) || null;
}

/** An item the site may take payment for. */
export function payableHubItem(catalog: HubStoreCatalog | null | undefined, siteSku: string): HubCatalogItem | null {
  const item = hubItemForSiteSku(catalog, siteSku);
  return item && item.payableOnline ? item : null;
}

/**
 * Fields to send on a shipping or tax quote line. Hub catalog values win when
 * present; otherwise the site map is used. Missing battery design or screen
 * size is left unset — never guessed.
 */
export function lineFactsForSiteSku(siteSku: string, hubItem?: HubCatalogItem | null): CatalogLineFacts {
  const mapped = SITE_TO_HUB_ITEMS[siteSku];
  const taxCategory =
    (hubItem && isHubTaxCategory(hubItem.taxCategory) ? hubItem.taxCategory : undefined) ??
    mapped?.taxCategory ??
    (mapped?.ship ? "hardware" : undefined);
  const deviceClass =
    (hubItem && isHubDeviceClass(hubItem.deviceClass) ? hubItem.deviceClass : undefined) ?? mapped?.ship?.deviceClass;
  const screenInches = hubItem?.screenInches ?? mapped?.ship?.screenInches;
  const batteryDesign =
    (hubItem && isHubBatteryDesign(hubItem.batteryDesign) ? hubItem.batteryDesign : undefined) ??
    mapped?.ship?.batteryDesign;
  const gaps: string[] = [];
  if (deviceClass && DISPLAY_DEVICE_CLASSES.has(deviceClass) && screenInches === undefined) {
    gaps.push(`screenInches is not in the Hub catalog or the site map for ${siteSku}`);
  }
  if ((deviceClass === "ups" || deviceClass === "other") && batteryDesign === undefined) {
    gaps.push(`batteryDesign is not in the Hub catalog or the site map for ${siteSku}`);
  }
  if (!taxCategory) {
    gaps.push(`taxCategory is not in the Hub catalog or the site map for ${siteSku}`);
  }
  return {
    ...(taxCategory ? { taxCategory } : {}),
    ...(deviceClass ? { deviceClass } : {}),
    ...(screenInches !== undefined ? { screenInches } : {}),
    ...(batteryDesign ? { batteryDesign } : {}),
    gaps,
  };
}
