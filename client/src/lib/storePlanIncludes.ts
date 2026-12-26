import { getStorePlan, visibleStorePlans, type StoreEstimate, type StorePlanId } from "./storeAppModel";

/**
 * What a ProActive plan includes, as a short list the Store can show with
 * "Included" tags and an "N of M" bar.
 *
 * The list comes only from the plan highlights in storeAppModel, so it never
 * says more than the plan cards already say. "Everything in ..." lines are
 * expanded into the lower tiers' items, and optional add-ons are left out
 * because they are not included in the price.
 */

export interface PlanIncludeItem {
  label: string;
  /** The plan that first includes this item, e.g. "ProActive Business". */
  fromPlan: string;
}

export interface PlanIncludes {
  /** Items the selected plan includes, lowest tier first. */
  included: readonly PlanIncludeItem[];
  /** Items only higher plans include. */
  higher: readonly PlanIncludeItem[];
  /** included + higher. */
  total: number;
}

const EVERYTHING_IN = /^everything in /i;
const OPTIONAL_ONLY = /available as an optional add-on/i;
const OPTIONAL_SUFFIX = /\s*\([^)]*optional\)\s*$/i;

function cleanHighlight(line: string): string | null {
  if (EVERYTHING_IN.test(line) || OPTIONAL_ONLY.test(line)) return null;
  return line.replace(OPTIONAL_SUFFIX, "").trim();
}

export function planIncludes(planId: StorePlanId): PlanIncludes {
  const selected = getStorePlan(planId);
  const ladder = visibleStorePlans(selected.isGcch);
  const selectedIndex = Math.max(
    0,
    ladder.findIndex((p) => p.id === selected.id),
  );
  const seen = new Set<string>();
  const included: PlanIncludeItem[] = [];
  const higher: PlanIncludeItem[] = [];
  ladder.forEach((plan, index) => {
    for (const raw of plan.highlights) {
      const label = cleanHighlight(raw);
      if (!label || seen.has(label.toLowerCase())) continue;
      seen.add(label.toLowerCase());
      (index <= selectedIndex ? included : higher).push({ label, fromPlan: plan.label });
    }
  });
  return { included, higher, total: included.length + higher.length };
}

/**
 * The monthly estimate spread over the team, in whole dollars, or null when the
 * plan is priced after review. When the plan minimum applies this is higher than
 * the plan's per-user rate, which is the honest number to show.
 */
export function perUserMonthly(estimate: Pick<StoreEstimate, "monthlyEstimate" | "users">): number | null {
  if (estimate.monthlyEstimate === null || estimate.users <= 0) return null;
  return Math.round(estimate.monthlyEstimate / estimate.users);
}
