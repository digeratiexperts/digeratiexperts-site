/**
 * States Store Terms of Sale §1.6 excludes (California, New York,
 * Massachusetts, Hawaii). The list was decided 2026-11-14. Checkout stays
 * closed until this blocklist is on and those four states are listed; an
 * empty or off list would still let a blocked-state order reach payment.
 *
 * Off by default. Turning the flag on, or filling the list, is a reviewed
 * change — not something this code does on its own.
 */

export const REQUIRED_EXCLUDED_STORE_STATES = ["CA", "NY", "MA", "HI"] as const;

export type ExcludedStoreState = (typeof REQUIRED_EXCLUDED_STORE_STATES)[number];

const ON = new Set(["1", "true", "on"]);

function flagOn(raw: string | undefined): boolean {
  return ON.has((raw || "").trim().toLowerCase());
}

/** True when DE_STORE_STATE_BLOCKLIST_ENABLED is on. The list may still be empty. */
export function isStoreStateBlocklistEnabled(
  env: NodeJS.ProcessEnv | Record<string, string | undefined> = process.env,
): boolean {
  return flagOn(env.DE_STORE_STATE_BLOCKLIST_ENABLED);
}

/** States listed in DE_STORE_STATE_BLOCKLIST (comma or whitespace separated). */
export function storeStateBlocklist(
  env: NodeJS.ProcessEnv | Record<string, string | undefined> = process.env,
): string[] {
  const raw = (env.DE_STORE_STATE_BLOCKLIST || "").trim();
  if (!raw) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const part of raw.split(/[,\s]+/)) {
    const state = part.trim().toUpperCase();
    if (!/^[A-Z]{2}$/.test(state) || seen.has(state)) continue;
    seen.add(state);
    out.push(state);
  }
  return out;
}

/**
 * Checkout may be enabled only when the flag is on and CA, NY, MA and HI are
 * all listed. Extra states are allowed. An empty or incomplete list is not.
 */
export function storeStateBlocklistReady(
  env: NodeJS.ProcessEnv | Record<string, string | undefined> = process.env,
): boolean {
  if (!isStoreStateBlocklistEnabled(env)) return false;
  const listed = new Set(storeStateBlocklist(env));
  return REQUIRED_EXCLUDED_STORE_STATES.every((state) => listed.has(state));
}

/** True when this two-letter region is on the configured blocklist. */
export function isBlockedStoreState(
  state: string | null | undefined,
  env: NodeJS.ProcessEnv | Record<string, string | undefined> = process.env,
): boolean {
  const region = (state || "").trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(region)) return false;
  return storeStateBlocklist(env).includes(region);
}

export const STORE_STATE_NOT_SERVED_MESSAGE = "We don't sell or ship to California, New York, Massachusetts, or Hawaii.";

