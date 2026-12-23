/**
 * Sales territory blocklist for the public store, quote flows, and on-site
 * booking. Always on, and not read from the environment: California, New York,
 * Massachusetts, and Hawaii are refused for billing, shipping, and service
 * addresses.
 */
export const STORE_BLOCKED_STATE_CODES = ["CA", "NY", "MA", "HI"] as const;

export type StoreBlockedStateCode = (typeof STORE_BLOCKED_STATE_CODES)[number];

/** Buyer-facing notice. Keep this wording exact. */
export const STORE_STATE_BLOCKLIST_NOTICE =
  "We don't sell or ship to California, New York, Massachusetts, or Hawaii.";

export const STATE_NOT_SERVED = "state_not_served" as const;

export const STORE_STATE_OPTIONS: ReadonlyArray<{ code: string; name: string }> = [
  { code: "AL", name: "Alabama" },
  { code: "AK", name: "Alaska" },
  { code: "AZ", name: "Arizona" },
  { code: "AR", name: "Arkansas" },
  { code: "CA", name: "California" },
  { code: "CO", name: "Colorado" },
  { code: "CT", name: "Connecticut" },
  { code: "DE", name: "Delaware" },
  { code: "DC", name: "District of Columbia" },
  { code: "FL", name: "Florida" },
  { code: "GA", name: "Georgia" },
  { code: "HI", name: "Hawaii" },
  { code: "ID", name: "Idaho" },
  { code: "IL", name: "Illinois" },
  { code: "IN", name: "Indiana" },
  { code: "IA", name: "Iowa" },
  { code: "KS", name: "Kansas" },
  { code: "KY", name: "Kentucky" },
  { code: "LA", name: "Louisiana" },
  { code: "ME", name: "Maine" },
  { code: "MD", name: "Maryland" },
  { code: "MA", name: "Massachusetts" },
  { code: "MI", name: "Michigan" },
  { code: "MN", name: "Minnesota" },
  { code: "MS", name: "Mississippi" },
  { code: "MO", name: "Missouri" },
  { code: "MT", name: "Montana" },
  { code: "NE", name: "Nebraska" },
  { code: "NV", name: "Nevada" },
  { code: "NH", name: "New Hampshire" },
  { code: "NJ", name: "New Jersey" },
  { code: "NM", name: "New Mexico" },
  { code: "NY", name: "New York" },
  { code: "NC", name: "North Carolina" },
  { code: "ND", name: "North Dakota" },
  { code: "OH", name: "Ohio" },
  { code: "OK", name: "Oklahoma" },
  { code: "OR", name: "Oregon" },
  { code: "PA", name: "Pennsylvania" },
  { code: "RI", name: "Rhode Island" },
  { code: "SC", name: "South Carolina" },
  { code: "SD", name: "South Dakota" },
  { code: "TN", name: "Tennessee" },
  { code: "TX", name: "Texas" },
  { code: "UT", name: "Utah" },
  { code: "VT", name: "Vermont" },
  { code: "VA", name: "Virginia" },
  { code: "WA", name: "Washington" },
  { code: "WV", name: "West Virginia" },
  { code: "WI", name: "Wisconsin" },
  { code: "WY", name: "Wyoming" },
];

const NAME_TO_CODE = new Map(
  STORE_STATE_OPTIONS.map((option) => [option.name.toLowerCase(), option.code]),
);
const VALID_CODES = new Set(STORE_STATE_OPTIONS.map((option) => option.code));
const BLOCKED = new Set<string>(STORE_BLOCKED_STATE_CODES);

/** Two-letter USPS code, or null when the value is not a US state or DC. */
export function normalizeUsRegion(raw: string | null | undefined): string | null {
  const trimmed = (raw ?? "").trim();
  if (!trimmed) return null;
  const upper = trimmed.toUpperCase();
  if (VALID_CODES.has(upper)) return upper;
  return NAME_TO_CODE.get(trimmed.toLowerCase()) ?? null;
}

export function isBlockedUsRegion(raw: string | null | undefined): boolean {
  const code = normalizeUsRegion(raw);
  return code !== null && BLOCKED.has(code);
}

export type StoreAddressField = "billTo" | "shipTo" | "serviceAddress";

export interface StoreStateBlockResult {
  blocked: boolean;
  code?: typeof STATE_NOT_SERVED;
  message?: typeof STORE_STATE_BLOCKLIST_NOTICE;
  fields: StoreAddressField[];
  regions: string[];
}

/**
 * Refuse when any supplied billing, shipping, or service region is on the
 * blocklist. Missing regions are ignored here; callers that require a state
 * should ask for one separately.
 */
export function evaluateStoreStateBlocklist(
  addresses: Partial<Record<StoreAddressField, string | null | undefined>>,
): StoreStateBlockResult {
  const fields: StoreAddressField[] = [];
  const regions: string[] = [];
  for (const field of ["billTo", "shipTo", "serviceAddress"] as const) {
    const value = addresses[field];
    if (!isBlockedUsRegion(value)) continue;
    const code = normalizeUsRegion(value)!;
    fields.push(field);
    if (!regions.includes(code)) regions.push(code);
  }
  if (!fields.length) {
    return { blocked: false, fields: [], regions: [] };
  }
  return {
    blocked: true,
    code: STATE_NOT_SERVED,
    message: STORE_STATE_BLOCKLIST_NOTICE,
    fields,
    regions,
  };
}

export function storeStateBlocklistPayload(): {
  code: typeof STATE_NOT_SERVED;
  error: typeof STORE_STATE_BLOCKLIST_NOTICE;
  message: typeof STORE_STATE_BLOCKLIST_NOTICE;
} {
  return {
    code: STATE_NOT_SERVED,
    error: STORE_STATE_BLOCKLIST_NOTICE,
    message: STORE_STATE_BLOCKLIST_NOTICE,
  };
}
/** Same approved notice, under the name the store checkout and Hub quote code use. */
export const STORE_STATE_NOT_SERVED_MESSAGE = STORE_STATE_BLOCKLIST_NOTICE;

/**
 * The CA/NY/MA/HI blocklist is always on in code, so the checkout readiness
 * check is always met. Online payment still needs its own STORE_STRIPE_CHECKOUT
 * flag, which stays off until it is turned on deliberately.
 */
export function storeStateBlocklistReady(
  // `process` does not exist in the browser, so the Store pages would throw on this default.
  _env: NodeJS.ProcessEnv | Record<string, string | undefined> = typeof process !== "undefined" ? process.env : {},
): boolean {
  return true;
}

/** True when the region (code or name) is California, New York, Massachusetts or Hawaii. */
export function isBlockedStoreState(
  state: string | null | undefined,
  // `process` does not exist in the browser, so the Store pages would throw on this default.
  _env: NodeJS.ProcessEnv | Record<string, string | undefined> = typeof process !== "undefined" ? process.env : {},
): boolean {
  return isBlockedUsRegion(state);
}

/** Uppercase two-letter codes from a Hub `blockedRegions` list. Non-strings are dropped. */
export function blockedStoreRegions(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const out: string[] = [];
  const seen = new Set<string>();
  for (const part of raw) {
    if (typeof part !== "string") continue;
    const state = part.trim().toUpperCase();
    if (!/^[A-Z]{2}$/.test(state) || seen.has(state)) continue;
    seen.add(state);
    out.push(state);
  }
  return out;
}

/**
 * Buyer-facing 409 `state_not_served` copy. CA, NY, MA and HI on the
 * whole-state list always use the approved notice. A narrowed item-type
 * refusal keeps the Hub's wording. The site never adds a reason.
 */
export function buyerStateNotServedMessage(input: {
  blockedRegions?: string[];
  blockedItemTypes?: unknown;
  hubError?: string | null;
}): string {
  const regions = (input.blockedRegions ?? []).map((r) => r.trim().toUpperCase());
  const listed = regions.filter((r) => (STORE_BLOCKED_STATE_CODES as readonly string[]).includes(r));
  const itemTypes = Array.isArray(input.blockedItemTypes)
    ? input.blockedItemTypes.filter((t): t is string => typeof t === "string" && t.trim().length > 0)
    : [];
  if (listed.length > 0 && itemTypes.length === 0) return STORE_STATE_NOT_SERVED_MESSAGE;
  const text = (input.hubError ?? "").trim();
  return text || STORE_STATE_NOT_SERVED_MESSAGE;
}