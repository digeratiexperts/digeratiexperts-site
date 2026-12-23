/**
 * Hub-aligned Store pricing rules — Intelligence Hub is the single source of truth.
 *
 * Mirrors (Intelligence Hub, lib/db/src/utils):
 * - pricing-catalog.ts CANONICAL_TIERS monthlyMinimum:
 *     IT $1,600 · Office $2,400 · Business $5,400 · Enterprise $9,000
 * - small-client-paths.ts:
 *     DE Essentials Monitoring $500/site/mo (1–3 users)
 *     Custom Buildout $750/site/mo minimum (up to 6 users)
 *     recommendServicePath() user-count bands
 * - onboarding-pricing.ts ENGAGEMENT_CLASSES / FULL_MSP_ONBOARDING_MINIMUMS:
 *     single_service $500 · msp_starter $1,000 · select_services $1,250
 *     full MSP onboarding IT $2,500 · Office $4,500 · Business $8,500 · Enterprise $15,000
 *
 * Hardware, kits, provisioning, and handling never carry an MSP monthly or
 * onboarding minimum. Every public figure derived here is an estimate (est.).
 */

export type ManagedTierKey = "it" | "office" | "business" | "enterprise";
export type SmallClientPathKey = "essentials" | "custom_buildout";
export type ServicePathKey = SmallClientPathKey | "proactive_it" | "office" | "business" | "enterprise";

export const HUB_TIER_MONTHLY_MINIMUMS: Record<ManagedTierKey, number> = {
  it: 1600,
  office: 2400,
  business: 5400,
  enterprise: 9000,
};

export const HUB_TIER_USER_RATES: Record<ManagedTierKey, number> = {
  it: 125,
  office: 165,
  business: 245,
  enterprise: 345,
};

export const ESSENTIALS_PER_SITE_MONTHLY = 500;
export const CUSTOM_BUILDOUT_PER_SITE_MONTHLY_MIN = 750;
export const ESSENTIALS_MAX_USERS = 3;
export const CUSTOM_BUILDOUT_MAX_USERS = 6;

export const SMALL_CLIENT_MONTHLY: Record<SmallClientPathKey, number> = {
  essentials: ESSENTIALS_PER_SITE_MONTHLY,
  custom_buildout: CUSTOM_BUILDOUT_PER_SITE_MONTHLY_MIN,
};

export type OnboardingClassKey = "single_service" | "msp_starter" | "select_services" | "full_msp";

export const ONBOARDING_CLASS_MINIMUMS: Record<Exclude<OnboardingClassKey, "full_msp">, number> = {
  single_service: 500,
  msp_starter: 1000,
  select_services: 1250,
};

export const FULL_MSP_ONBOARDING_MINIMUMS: Record<ManagedTierKey, number> = {
  it: 2500,
  office: 4500,
  business: 8500,
  enterprise: 15000,
};

/** Store SKUs that carry a Hub monthly minimum. */
export const MONTHLY_MINIMUM_BY_SKU: Record<string, { path: ManagedTierKey | SmallClientPathKey; minimum: number; perSite: boolean }> = {
  "DE-SVC-MGD-IT-MO": { path: "it", minimum: HUB_TIER_MONTHLY_MINIMUMS.it, perSite: false },
  "DE-SVC-MGD-OFFICE-MO": { path: "office", minimum: HUB_TIER_MONTHLY_MINIMUMS.office, perSite: false },
  "DE-SVC-MGD-BUSINESS-MO": { path: "business", minimum: HUB_TIER_MONTHLY_MINIMUMS.business, perSite: false },
  "DE-SVC-MGD-ENTERPRISE-MO": { path: "enterprise", minimum: HUB_TIER_MONTHLY_MINIMUMS.enterprise, perSite: false },
  "DE-SVC-ESSENTIALS-MON-MO": { path: "essentials", minimum: ESSENTIALS_PER_SITE_MONTHLY, perSite: true },
  "DE-SVC-CUSTOM-BUILDOUT-MO": { path: "custom_buildout", minimum: CUSTOM_BUILDOUT_PER_SITE_MONTHLY_MIN, perSite: true },
};

const HARDWARE_SKU_PREFIXES = ["DE-HW-"];
const HARDWARE_CATEGORIES = new Set(["hardware_physical", "hardware_provisioning", "hardware_handling"]);

/** Hardware, kits, provisioning, shipping/handling: always decoupled from MSP minimums. */
export function isHardwareOrKitLine(sku: string | undefined, category?: string): boolean {
  if (category && HARDWARE_CATEGORIES.has(category)) return true;
  if (!sku) return false;
  return HARDWARE_SKU_PREFIXES.some((prefix) => sku.startsWith(prefix)) || /KIT/i.test(sku);
}

export function monthlyMinimumForSku(sku: string | undefined, category?: string): number | null {
  if (!sku || isHardwareOrKitLine(sku, category)) return null;
  return MONTHLY_MINIMUM_BY_SKU[sku]?.minimum ?? null;
}

function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/**
 * Apply the Hub monthly minimum for one managed/small-client line.
 * ProActive tiers carry an account-level MRR floor (perSite: false).
 * Small-client paths are priced per site (perSite: true), so their floor scales by sites.
 * Hardware/kit lines are returned unchanged.
 */
export function enforceSkuMonthlyMinimum(input: {
  sku: string | undefined;
  category?: string;
  lineMonthly: number;
  sites?: number;
}): { monthly: number; minimum: number | null; minimumApplied: boolean } {
  const line = roundMoney(Math.max(0, input.lineMonthly || 0));
  if (!input.sku || isHardwareOrKitLine(input.sku, input.category)) {
    return { monthly: line, minimum: null, minimumApplied: false };
  }
  const entry = MONTHLY_MINIMUM_BY_SKU[input.sku];
  if (!entry) return { monthly: line, minimum: null, minimumApplied: false };
  const sites = Math.max(1, Math.floor(input.sites ?? 1) || 1);
  const minimum = entry.perSite ? roundMoney(entry.minimum * sites) : entry.minimum;
  const monthly = Math.max(line, minimum);
  return { monthly, minimum, minimumApplied: monthly > line };
}

export type OnboardingResolution = {
  engagementClass: OnboardingClassKey | "hardware_only" | "none";
  minimum: number;
  note: string;
};

/**
 * Onboarding floor for a set of Store SKUs.
 * - Hardware/kit-only orders: no MSP onboarding at all.
 * - Diagnostics, support blocks, and other one-time items alone: no onboarding.
 * - Small-client paths: MSP Starter onboarding from $1,000 est.
 * - Standalone single services (co-managed add-ons): from $500 est.
 * - Full ProActive tiers: the tier's full-MSP onboarding minimum.
 */
export function resolveOnboardingForSkus(
  lines: { sku?: string; category?: string }[],
  options: { monthlyRecurring?: number } = {},
): OnboardingResolution {
  const relevant = lines.filter((l) => l && typeof l.sku === "string");
  if (relevant.length === 0) return { engagementClass: "none", minimum: 0, note: "No items." };
  if (relevant.every((l) => isHardwareOrKitLine(l.sku, l.category))) {
    return {
      engagementClass: "hardware_only",
      minimum: 0,
      note: "Hardware and kit orders carry no MSP onboarding minimum.",
    };
  }
  const monthlyRecurring = roundMoney(Math.max(0, options.monthlyRecurring ?? 0));
  const skus = relevant.map((l) => l.sku as string);
  const tierOrder: ManagedTierKey[] = ["enterprise", "business", "office", "it"];
  for (const tier of tierOrder) {
    const sku = Object.keys(MONTHLY_MINIMUM_BY_SKU).find((k) => MONTHLY_MINIMUM_BY_SKU[k].path === tier);
    if (sku && skus.includes(sku)) {
      const flatMinimum = FULL_MSP_ONBOARDING_MINIMUMS[tier];
      const firstYearFloor = monthlyRecurring > 0 ? roundMoney(monthlyRecurring * 12 * 0.125) : 0;
      const minimum = Math.max(flatMinimum, firstYearFloor);
      return {
        engagementClass: "full_msp",
        minimum,
        note:
          monthlyRecurring > 0
            ? "Full managed onboarding estimate (greater of tier minimum or 12.5% of first-year recurring value), confirmed after assessment."
            : "Full managed onboarding flat tier minimum (est., before 12.5% first-year recurring floor), confirmed after assessment.",
      };
    }
  }
  if (skus.some((s) => MONTHLY_MINIMUM_BY_SKU[s]?.path === "essentials" || MONTHLY_MINIMUM_BY_SKU[s]?.path === "custom_buildout")) {
    return {
      engagementClass: "msp_starter",
      minimum: ONBOARDING_CLASS_MINIMUMS.msp_starter,
      note: "Small-client onboarding from $1,000 est.; no full-MSP onboarding minimum.",
    };
  }
  const distinctCoManagedSkus = new Set(skus.filter((s) => s.startsWith("DE-SVC-CM-") && s.endsWith("-MO")));
  if (distinctCoManagedSkus.size >= 2) {
    const flatMinimum = ONBOARDING_CLASS_MINIMUMS.select_services;
    const minimum = monthlyRecurring > 0 ? Math.max(flatMinimum, monthlyRecurring) : flatMinimum;
    return {
      engagementClass: "select_services",
      minimum,
      note:
        monthlyRecurring > 0
          ? "Select-services onboarding estimate (greater of $1,250 minimum or 1 month recurring); no full-MSP onboarding minimum."
          : "Select-services onboarding flat minimum from $1,250 est. (before 1-month recurring floor); no full-MSP onboarding minimum.",
    };
  }
  if (distinctCoManagedSkus.size === 1) {
    const flatMinimum = ONBOARDING_CLASS_MINIMUMS.single_service;
    const minimum = monthlyRecurring > 0 ? Math.max(flatMinimum, monthlyRecurring) : flatMinimum;
    return {
      engagementClass: "single_service",
      minimum,
      note:
        monthlyRecurring > 0
          ? "Single-service onboarding estimate (greater of $500 minimum or 1 month recurring); no full-MSP onboarding minimum."
          : "Single-service onboarding flat minimum from $500 est. (before 1-month recurring floor); no full-MSP onboarding minimum.",
    };
  }
  return { engagementClass: "none", minimum: 0, note: "No MSP onboarding applies to these items." };
}

export type ServicePathContext = {
  needsModules?: boolean;
  wantsFullManagedIt?: boolean;
  securityComplianceNeed?: boolean;
  multiSite?: boolean;
};

export type ServicePathRecommendation = {
  primary: ServicePathKey;
  alternates: ServicePathKey[];
  note: string;
};

/**
 * Mirror of Hub recommendServicePath(): small clients are routed, never
 * disqualified for size. 1–3 users → DE Essentials Monitoring; 4–6 → Custom
 * Buildout; 7–10 → ProActive IT; 11–25 → Office; 26+ → Business/Enterprise.
 */
export function recommendServicePath(userCount: number, ctx: ServicePathContext = {}): ServicePathRecommendation {
  const users = Math.max(0, Math.round(userCount || 0));
  if (users >= 76) {
    return { primary: "enterprise", alternates: [], note: "76+ users — ProActive Enterprise band." };
  }
  if (users >= 26) {
    const needsBusiness = Boolean(ctx.securityComplianceNeed || ctx.multiSite);
    return {
      primary: "business",
      alternates: needsBusiness ? [] : ["office"],
      note: "26–75 users — ProActive Business band; Office may fit if risk and compliance needs are light.",
    };
  }
  if (users >= 20 && ctx.securityComplianceNeed) {
    return { primary: "business", alternates: ["office"], note: "20+ users with a security or compliance need — ProActive Business." };
  }
  if (users >= 11) {
    return { primary: "office", alternates: ctx.securityComplianceNeed ? ["business"] : [], note: "11–25 users — ProActive Office unless risk requires Business." };
  }
  if (users >= 7) {
    return { primary: "proactive_it", alternates: [], note: "7–10 users — ProActive IT." };
  }
  if (users >= 4) {
    const primary: ServicePathKey = ctx.wantsFullManagedIt ? "proactive_it" : "custom_buildout";
    return {
      primary,
      alternates: primary === "proactive_it" ? ["custom_buildout"] : ["proactive_it"],
      note: "4–6 users — Custom Buildout by default; ProActive IT when full managed IT is wanted.",
    };
  }
  const primary: ServicePathKey = ctx.wantsFullManagedIt ? "proactive_it" : ctx.needsModules ? "custom_buildout" : "essentials";
  const small: ServicePathKey[] = ["essentials", "custom_buildout", "proactive_it"];
  return {
    primary,
    alternates: small.filter((p) => p !== primary),
    note: "1–3 users — DE Essentials Monitoring by default; Custom Buildout for selected modules; ProActive IT for full managed IT.",
  };
}

/** Monthly estimate (est.) for a routed path at the given users/sites. */
export function estimatePathMonthly(path: ServicePathKey, users: number, sites = 1): number {
  const safeSites = Math.max(1, Math.floor(sites) || 1);
  const safeUsers = Math.max(0, Math.floor(users) || 0);
  if (path === "essentials" || path === "custom_buildout") return SMALL_CLIENT_MONTHLY[path] * safeSites;
  const tier: ManagedTierKey = path === "proactive_it" ? "it" : path;
  return Math.max(safeUsers * HUB_TIER_USER_RATES[tier], HUB_TIER_MONTHLY_MINIMUMS[tier]);
}
