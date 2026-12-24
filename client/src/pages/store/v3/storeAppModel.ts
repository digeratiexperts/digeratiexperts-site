import { buildSmsConsentFields } from "@shared/smsConsent";
import { pricing, formatPrice, type ProActiveTierKey } from "@/data/pricing";
import { FAMILY_IDS } from "@/lib/solutionDraft";
import { getScenarioById } from "@/data/solutionScenarios";
import {
  isBlockedStoreState,
  STORE_STATE_BLOCKLIST_NOTICE,
  STORE_STATE_OPTIONS,
} from "@shared/storeStateBlocklist";

export type StoreAppMode = "guided" | "services" | "kits";
export type GuidedStep = 1 | 2 | 3 | 4 | 5;

export type StoreGoalId =
  | "downtime"
  | "compliance"
  | "onboarding"
  | "replace_provider";

export type StoreIndustryId =
  | "law-firms"
  | "cpa-firms"
  | "medical-practices"
  | "animal-hospitals"
  | "nonprofits"
  | "real-estate"
  | "other";

export type StandardStorePlanId = Exclude<ProActiveTierKey, "it">;
export type GcchStorePlanId = "office_gcch" | "business_gcch" | "enterprise_gcch";
export type StorePlanId = StandardStorePlanId | GcchStorePlanId;

export type StoreKitId =
  | "new-hire-kit"
  | "conference-office-setup"
  | "network-security-refresh"
  | "executive-travel-kit";

export type StoreAddonId =
  | "mdr-addon"
  | "security-foundation-review"
  | "continuity-recovery-program";

export interface StoreGoalOption {
  id: StoreGoalId;
  title: string;
  subtitle: string;
}

export interface StoreIndustryOption {
  id: StoreIndustryId;
  label: string;
  tagline: string;
  image: string;
  regulated: boolean;
}

export interface StorePlanOption {
  id: StorePlanId;
  baseTier: StandardStorePlanId;
  isGcch: boolean;
  label: string;
  shortTier: string;
  userRate: number | null;
  siteMinimum: number | null;
  mdrIncluded: boolean;
  summary: string;
  highlights: readonly string[];
}

export interface StoreKitOption {
  id: StoreKitId;
  name: string;
  category: string;
  tagline: string;
  priceLabel: string;
  deliverables: readonly string[];
  /** Manufacturer-provided California Prop 65 warning text, shown only when VITE_ENABLE_PROP65_WARNINGS=true. */
  prop65Warning?: string | null;
}

export interface StoreServiceAddon {
  id: StoreAddonId;
  name: string;
  cadence: "monthly" | "one-time";
  priceLabel: string;
  description: string;
  includedInEnterprise?: boolean;
}

export interface StoreAppState {
  mode: StoreAppMode;
  step: GuidedStep;
  users: number;
  sites: number;
  goals: StoreGoalId[];
  industry: StoreIndustryId;
  gcchEnabled: boolean;
  planId: StorePlanId;
  planManuallyPicked: boolean;
  mdrAddon: boolean;
  extraAddons: Exclude<StoreAddonId, "mdr-addon">[];
  kits: Record<StoreKitId, number>;
  /** Reason cards (solutionScenarios ids, or "describe-own") the buyer picked. */
  reasons: string[];
  /** Free-text reason when the buyer chose "Describe your own". */
  customReason: string;
}

export interface StoreEstimate {
  plan: StorePlanOption;
  users: number;
  sites: number;
  seatTotal: number | null;
  siteMinTotal: number | null;
  monthlyEstimate: number | null;
  annualEstimate: number | null;
  minimumApplies: boolean;
  mdrIncluded: boolean;
  mdrAddonSelected: boolean;
  totalKitCount: number;
  hasCustomPricedItems: boolean;
}

export interface StoreQuoteContact {
  fullName: string;
  email: string;
  company: string;
  phone: string;
  serviceState: string;
  notes: string;
  smsConsent?: boolean;
}

export const STORE_DESK_IMAGE = "/de-studio/store/desk-ready.webp";

export const STORE_STEP_META: readonly { step: GuidedStep; label: string; short: string }[] = [
  { step: 1, label: "Team & Goals", short: "Goals" },
  { step: 2, label: "Industry", short: "Industry" },
  { step: 3, label: "Coverage & Protection", short: "Coverage" },
  { step: 4, label: "Kits & Gear", short: "Kits" },
  { step: 5, label: "Review & Quote", short: "Review" },
];

export const STORE_GOALS: readonly StoreGoalOption[] = [
  {
    id: "downtime",
    title: "Eliminate downtime & slow support",
    subtitle: "Fast, accountable resolution so your team stays in flow.",
  },
  {
    id: "compliance",
    title: "Lock down compliance & security",
    subtitle: "Audit-ready controls, endpoint protection, and clear governance.",
  },
  {
    id: "onboarding",
    title: "Onboard new hires faster",
    subtitle: "Devices and access arrive configured and ready on day one.",
  },
  {
    id: "replace_provider",
    title: "Replace an unresponsive IT provider",
    subtitle: "Clean transition with documented standards and zero guesswork.",
  },
];

export const STORE_INDUSTRIES: readonly StoreIndustryOption[] = [
  {
    id: "law-firms",
    label: "Law Firms",
    tagline: "Client confidentiality & matter uptime",
    image: "/de-studio/store/industry-law-firms.webp",
    regulated: true,
  },
  {
    id: "cpa-firms",
    label: "CPA Firms",
    tagline: "Deadline-proof systems & client data security",
    image: "/de-studio/store/industry-cpa-firms.webp",
    regulated: true,
  },
  {
    id: "medical-practices",
    label: "Medical Practices",
    tagline: "HIPAA-aligned operations & clinic continuity",
    image: "/de-studio/store/industry-medical-practices.webp",
    regulated: true,
  },
  {
    id: "animal-hospitals",
    label: "Animal Hospitals",
    tagline: "Front desk to exam room reliability",
    image: "/de-studio/store/industry-animal-hospitals.webp",
    regulated: true,
  },
  {
    id: "nonprofits",
    label: "Nonprofits",
    tagline: "Predictable IT built for lean teams",
    image: "/de-studio/store/industry-nonprofits.webp",
    regulated: false,
  },
  {
    id: "real-estate",
    label: "Real Estate",
    tagline: "Secure mobile work from office to field",
    image: "/de-studio/store/industry-real-estate.webp",
    regulated: false,
  },
  {
    id: "other",
    label: "Other Industry",
    tagline: "Tailored to how your team operates",
    image: STORE_DESK_IMAGE,
    regulated: false,
  },
];

const STANDARD_PLANS: readonly StorePlanOption[] = [
  {
    id: "office",
    baseTier: "office",
    isGcch: false,
    label: pricing.office.label,
    shortTier: pricing.office.tier,
    userRate: pricing.office.user,
    siteMinimum: pricing.office.monthlyMinimum,
    mdrIncluded: false,
    summary: "Managed workplace, network standards, and DE Security Foundation.",
    highlights: [
      "DE Service Desk & accountable issue ownership",
      "DE CoreStack Network & managed endpoint detection",
      "Stronger MFA, SSO, and advanced email anti-phishing",
      "Endpoint backup & annual technology + cyber review",
    ],
  },
  {
    id: "business",
    baseTier: "business",
    isGcch: false,
    label: pricing.business.label,
    shortTier: pricing.business.tier,
    userRate: pricing.business.user,
    siteMinimum: pricing.business.monthlyMinimum,
    mdrIncluded: false,
    summary: "Deeper security operations, recovery posture, and compliance reporting.",
    highlights: [
      "Everything in ProActive Office",
      "DE Security Foundation with business-hours triage",
      "Backup & disaster recovery posture + compliance reporting",
      "Semi-annual technology & security reviews (24/7 MDR available as a paid add-on)",
    ],
  },
  {
    id: "enterprise",
    baseTier: "enterprise",
    isGcch: false,
    label: pricing.enterprise.label,
    shortTier: pricing.enterprise.tier,
    userRate: pricing.enterprise.user,
    siteMinimum: pricing.enterprise.monthlyMinimum,
    mdrIncluded: true,
    summary: "Full operating depth for multi-site, regulated, or security-sensitive teams.",
    highlights: [
      "Everything in ProActive Business",
      "24/7 MDR included across your environment",
      "Unified security posture & advanced compliance reporting",
      "Custom BCDR architecture & quarterly executive reviews",
    ],
  },
];

const GCCH_PLANS: readonly StorePlanOption[] = [
  {
    id: "office_gcch",
    baseTier: "office",
    isGcch: true,
    label: "ProActive Office GCCH",
    shortTier: "Gov Foundation",
    userRate: null,
    siteMinimum: null,
    mdrIncluded: false,
    summary: "Managed workplace aligned for Microsoft GCC High environments.",
    highlights: [
      "GCC High identity, endpoint, and email governance",
      "DE CoreStack Network & managed endpoint detection",
      "Documented security baseline & annual review",
      "24/7 MDR available as a paid add-on",
    ],
  },
  {
    id: "business_gcch",
    baseTier: "business",
    isGcch: true,
    label: "ProActive Business GCCH",
    shortTier: "Gov Operations",
    userRate: null,
    siteMinimum: null,
    mdrIncluded: false,
    summary: "Deeper compliance operations and recovery for GCC High teams.",
    highlights: [
      "Everything in ProActive Office GCCH",
      "Enhanced security operations & compliance reporting",
      "Backup & disaster recovery posture",
      "24/7 MDR available as a paid add-on",
    ],
  },
  {
    id: "enterprise_gcch",
    baseTier: "enterprise",
    isGcch: true,
    label: "ProActive Enterprise GCCH",
    shortTier: "Gov Compliance",
    userRate: null,
    siteMinimum: null,
    mdrIncluded: true,
    summary: "Maximum operating depth for regulated GCC High organizations.",
    highlights: [
      "Everything in ProActive Business GCCH",
      "24/7 MDR included across your environment",
      "Advanced compliance & privileged access program",
      "Quarterly executive security reviews",
    ],
  },
];

export const STORE_SERVICE_ADDONS: readonly StoreServiceAddon[] = [
  {
    id: "mdr-addon",
    name: "24/7 MDR available as a paid add-on",
    cadence: "monthly",
    priceLabel: "Estimate after review",
    description: "Managed detection and response at any hour. Paid add-on on Office & Business; included in Enterprise.",
    includedInEnterprise: true,
  },
  {
    id: "security-foundation-review",
    name: "DE Security Foundation Review",
    cadence: "one-time",
    priceLabel: "Estimate after review",
    description: "Baseline audit of identity, endpoints, backup recoverability, and compliance gaps.",
  },
  {
    id: "continuity-recovery-program",
    name: "DE Continuity & Recovery Program",
    cadence: "monthly",
    priceLabel: "Estimate after review",
    description: "Structured disaster recovery testing, immutable backup validation, and rapid restore planning.",
  },
];

export const STORE_KITS: readonly StoreKitOption[] = [
  {
    id: "new-hire-kit",
    name: "DE New Hire Kit",
    category: "Day-One Workstation",
    tagline: "Pre-configured workstation, identity setup, and security baseline ready out of the box.",
    priceLabel: "Estimate after review",
    deliverables: [
      "Workstation enrolled & hardened before delivery",
      "Identity, MFA, and core apps pre-provisioned",
      "Desk dock, cabling, and guided day-one handoff",
    ],
  },
  {
    id: "conference-office-setup",
    name: "DE Conference & Office Setup",
    category: "Workspace Readiness",
    tagline: "Reliable meeting-room audio/video, office wireless, and clean desk connectivity.",
    priceLabel: "Estimate after review",
    deliverables: [
      "Room display, camera, and audio standardization",
      "Business-grade office wireless coverage",
      "Documented wiring and clean room handoff",
    ],
  },
  {
    id: "network-security-refresh",
    name: "DE Network & Security Refresh",
    category: "Core Infrastructure",
    tagline: "Managed firewall, switching, wireless, and zero-trust remote access baseline.",
    priceLabel: "Estimate after review",
    deliverables: [
      "DE CoreStack firewall, switching, and segmented wireless",
      "Zero-trust remote access for hybrid & mobile staff",
      "Continuously monitored health and firmware governance",
    ],
  },
  {
    id: "executive-travel-kit",
    name: "DE Executive Travel Kit",
    category: "Mobile Readiness",
    tagline: "Hardened mobile workstation with privacy optics and encrypted off-site access.",
    priceLabel: "Estimate after review",
    deliverables: [
      "Ultralight hardened workstation with encrypted storage",
      "Privacy screen & travel power/dock bundle",
      "Zero-trust remote access from anywhere",
    ],
  },
];

export function visibleStorePlans(gcchEnabled: boolean): readonly StorePlanOption[] {
  return gcchEnabled ? GCCH_PLANS : STANDARD_PLANS;
}

export function getStorePlan(planId: StorePlanId): StorePlanOption {
  const found =
    STANDARD_PLANS.find((p) => p.id === planId) ??
    GCCH_PLANS.find((p) => p.id === planId);
  return found ?? STANDARD_PLANS[1];
}

export function getStoreIndustry(industryId: StoreIndustryId): StoreIndustryOption {
  return STORE_INDUSTRIES.find((i) => i.id === industryId) ?? STORE_INDUSTRIES[0];
}

export function recommendedPlanFor(input: {
  users: number;
  sites: number;
  industry: StoreIndustryId;
  goals: readonly StoreGoalId[];
  gcchEnabled: boolean;
}): StorePlanId {
  const ind = getStoreIndustry(input.industry);
  let base: StandardStorePlanId = "office";
  if (input.users >= 40 || input.sites >= 3) {
    base = "enterprise";
  } else if (
    ind.regulated ||
    input.goals.includes("compliance") ||
    input.users >= 15
  ) {
    base = "business";
  }
  if (!input.gcchEnabled) return base;
  return (base + "_gcch") as GcchStorePlanId;
}

export function clampUsers(value: number): number {
  if (!Number.isFinite(value)) return 15;
  return Math.min(500, Math.max(1, Math.round(value)));
}

export function clampSites(value: number): number {
  if (!Number.isFinite(value)) return 1;
  return Math.min(50, Math.max(1, Math.round(value)));
}

export function clampKitQty(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(100, Math.max(0, Math.round(value)));
}

export function defaultStoreAppState(): StoreAppState {
  return {
    mode: "guided",
    step: 1,
    users: 15,
    sites: 1,
    goals: ["downtime", "compliance"],
    industry: "law-firms",
    gcchEnabled: false,
    planId: "business",
    planManuallyPicked: false,
    mdrAddon: false,
    extraAddons: [],
    kits: {
      "new-hire-kit": 0,
      "conference-office-setup": 0,
      "network-security-refresh": 0,
      "executive-travel-kit": 0,
    },
    reasons: [],
    customReason: "",
  };
}

export function syncPlanWithGcch(state: StoreAppState, gcchEnabled: boolean): StoreAppState {
  const current = getStorePlan(state.planId);
  const nextPlanId: StorePlanId = gcchEnabled
    ? ((current.baseTier + "_gcch") as GcchStorePlanId)
    : current.baseTier;
  return {
    ...state,
    gcchEnabled,
    planId: nextPlanId,
  };
}

export function calculateStoreEstimate(state: StoreAppState): StoreEstimate {
  const plan = getStorePlan(state.planId);
  const users = clampUsers(state.users);
  const sites = clampSites(state.sites);
  const totalKitCount = Object.values(state.kits).reduce((sum, q) => sum + clampKitQty(q), 0);
  const mdrAddonSelected = !plan.mdrIncluded && state.mdrAddon;
  const hasCustomPricedItems =
    plan.isGcch ||
    mdrAddonSelected ||
    state.extraAddons.length > 0 ||
    totalKitCount > 0;

  if (plan.userRate === null || plan.siteMinimum === null) {
    return {
      plan,
      users,
      sites,
      seatTotal: null,
      siteMinTotal: null,
      monthlyEstimate: null,
      annualEstimate: null,
      minimumApplies: false,
      mdrIncluded: plan.mdrIncluded,
      mdrAddonSelected,
      totalKitCount,
      hasCustomPricedItems: true,
    };
  }

  const seatTotal = users * plan.userRate;
  const siteMinTotal = sites * plan.siteMinimum;
  const monthlyEstimate = Math.max(seatTotal, siteMinTotal);
  const annualEstimate = monthlyEstimate * 12;

  return {
    plan,
    users,
    sites,
    seatTotal,
    siteMinTotal,
    monthlyEstimate,
    annualEstimate,
    minimumApplies: seatTotal < siteMinTotal,
    mdrIncluded: plan.mdrIncluded,
    mdrAddonSelected,
    totalKitCount,
    hasCustomPricedItems,
  };
}

export function splitContactName(fullName: string): { firstName: string; lastName: string } {
  const clean = fullName.trim().replace(/\s+/g, " ");
  if (!clean) return { firstName: "", lastName: "" };
  const parts = clean.split(" ");
  if (parts.length === 1) return { firstName: parts[0], lastName: parts[0] };
  return {
    firstName: parts[0],
    lastName: parts.slice(1).join(" "),
  };
}

export function validateQuoteContact(contact: StoreQuoteContact): string | null {
  if (contact.fullName.trim().length < 2) {
    return "Please enter your full name.";
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact.email.trim())) {
    return "Please enter a valid work email address.";
  }
  if (contact.company.trim().length < 2) {
    return "Please enter your company name.";
  }
  if (contact.phone.replace(/\D/g, "").length < 7) {
    return "Please enter a valid phone number.";
  }
  if (!contact.serviceState.trim()) {
    return "Please select your state.";
  }
  if (isBlockedStoreState(contact.serviceState)) {
    return STORE_STATE_BLOCKLIST_NOTICE;
  }
  return null;
}

export function buildBuildSummaryLines(state: StoreAppState): string[] {
  const estimate = calculateStoreEstimate(state);
  const industry = getStoreIndustry(state.industry);
  const goalLabels = STORE_GOALS.filter((g) => state.goals.includes(g.id)).map((g) => g.title);
  const selectedKits = STORE_KITS.filter((k) => (state.kits[k.id] ?? 0) > 0).map(
    (k) => k.name + " x " + state.kits[k.id],
  );
  const selectedAddons = [
    ...(estimate.mdrIncluded
      ? ["24/7 MDR included"]
      : estimate.mdrAddonSelected
        ? ["24/7 MDR available as a paid add-on (Estimate after review)"]
        : []),
    ...STORE_SERVICE_ADDONS.filter((a) =>
      state.extraAddons.includes(a.id as Exclude<StoreAddonId, "mdr-addon">),
    ).map((a) => a.name + " (" + a.priceLabel + ")"),
  ];

  const estimateLine =
    estimate.monthlyEstimate !== null && estimate.annualEstimate !== null
      ? formatPrice(estimate.monthlyEstimate) + "/mo est. (" + formatPrice(estimate.annualEstimate) + "/yr est.)"
      : "Estimate after review (GCC High)";

  return [
    "Store App Build - Digerati Experts",
    "Industry: " + industry.label,
    "Team: " + estimate.users + " users, " + estimate.sites + (estimate.sites === 1 ? " site" : " sites"),
    "Plan: " + estimate.plan.label + (state.gcchEnabled ? " (Microsoft GCC High)" : ""),
    "Monthly Estimate: " + estimateLine,
    "Solving for: " +
      (state.reasons.length > 0
        ? state.reasons
            .map((id) => {
              if (id === "describe-own") {
                const text = state.customReason.trim();
                return text ? "In your words: " + text : "Described in your own words";
              }
              return getScenarioById(id)?.title ?? id;
            })
            .join("; ")
        : "Not specified"),
    "Goals: " + (goalLabels.length > 0 ? goalLabels.join("; ") : "General managed IT"),
    "Add-ons: " + (selectedAddons.length > 0 ? selectedAddons.join(", ") : "None"),
    "Kits & Gear: " + (selectedKits.length > 0 ? selectedKits.join(", ") : "None"),
    "Note: Estimates only - DE confirms final pricing before anything is billed.",
  ];
}

export function buildSolutionRequestPayload(
  state: StoreAppState,
  contact: StoreQuoteContact,
  idempotencyKey: string,
) {
  const { firstName, lastName } = splitContactName(contact.fullName);
  const fallbackFamilyId = Array.from(FAMILY_IDS)[0] ?? "managed-workplace";
  const summary = buildBuildSummaryLines(state).join("\n");
  const buyerNotes = contact.notes.trim();
  const fullNotes = buyerNotes ? summary + "\n\nBuyer Notes:\n" + buyerNotes : summary;

  return {
    organizationName: contact.company.trim(),
    contactName: contact.fullName.trim(),
    contactEmail: contact.email.trim(),
    contactPhone: contact.phone.trim(),
    serviceState: contact.serviceState.trim().toUpperCase(),
    familyId: fallbackFamilyId,
    selectedNeeds: [{ familyId: fallbackFamilyId }],
    deliveryPreference: "standalone" as const,
    environment: {
      firstName,
      lastName,
      businessName: contact.company.trim(),
      accountType: "business" as const,
      userCount: String(clampUsers(state.users)),
      workstationCount: String(clampUsers(state.users)),
      mobileDeviceCount: "0",
      siteCount: String(clampSites(state.sites)),
      deviceOwnership: "company" as const,
      internalIt: "no" as const,
      complianceNeeds: state.gcchEnabled ? "Microsoft GCC High" : "",
    },
    notes: fullNotes,
    ...buildSmsConsentFields(contact.smsConsent === true, typeof window !== "undefined" ? window.location.href : ""),
    idempotencyKey,
  };
}

const STORAGE_KEY = "de_store_app_v3";

export function readStoreAppState(): StoreAppState {
  const base = defaultStoreAppState();
  if (typeof window === "undefined") return base;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw) as Partial<StoreAppState>;
    const gcchEnabled = parsed.gcchEnabled === true;
    const allowedPlans = visibleStorePlans(gcchEnabled).map((p) => p.id);
    const planId =
      parsed.planId && allowedPlans.includes(parsed.planId)
        ? parsed.planId
        : recommendedPlanFor({
            users: clampUsers(parsed.users ?? base.users),
            sites: clampSites(parsed.sites ?? base.sites),
            industry: (parsed.industry as StoreIndustryId) ?? base.industry,
            goals: Array.isArray(parsed.goals) ? (parsed.goals as StoreGoalId[]) : base.goals,
            gcchEnabled,
          });
    // Every fresh page load opens the Guided Build on Step 1. Saved selections
    // (team size, sites, industry, goals, plan, kits, add-ons) are restored, but a
    // returning visitor is never dropped straight onto a later step or another mode.
    return {
      mode: "guided",
      step: 1,
      users: clampUsers(parsed.users ?? base.users),
      sites: clampSites(parsed.sites ?? base.sites),
      goals: Array.isArray(parsed.goals)
        ? (parsed.goals.filter((g) => STORE_GOALS.some((o) => o.id === g)) as StoreGoalId[])
        : base.goals,
      industry: STORE_INDUSTRIES.some((i) => i.id === parsed.industry)
        ? (parsed.industry as StoreIndustryId)
        : base.industry,
      gcchEnabled,
      planId,
      planManuallyPicked: parsed.planManuallyPicked === true,
      mdrAddon: parsed.mdrAddon === true,
      extraAddons: Array.isArray(parsed.extraAddons)
        ? (parsed.extraAddons.filter((a) =>
            (a as string) !== "mdr-addon" && STORE_SERVICE_ADDONS.some((o) => o.id === a),
          ) as Exclude<StoreAddonId, "mdr-addon">[])
        : [],
      kits: {
        "new-hire-kit": clampKitQty(parsed.kits?.["new-hire-kit"] ?? 0),
        "conference-office-setup": clampKitQty(parsed.kits?.["conference-office-setup"] ?? 0),
        "network-security-refresh": clampKitQty(parsed.kits?.["network-security-refresh"] ?? 0),
        "executive-travel-kit": clampKitQty(parsed.kits?.["executive-travel-kit"] ?? 0),
      },
      reasons: Array.isArray(parsed.reasons)
        ? parsed.reasons.filter((r): r is string => typeof r === "string" && (r === "describe-own" || getScenarioById(r) !== null))
        : [],
      customReason: typeof parsed.customReason === "string" ? parsed.customReason.slice(0, 400) : "",
    };
  } catch {
    return base;
  }
}

export function writeStoreAppState(state: StoreAppState): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export { STORE_STATE_OPTIONS, STORE_STATE_BLOCKLIST_NOTICE, isBlockedStoreState };

/* ------------------------------------------------------------------------ */
/* Coverage map (Know · Protect · Watch · Respond · Recover)                  */
/* Brought forward from the earlier build-out Store. Coverage areas only.     */
/* ------------------------------------------------------------------------ */

export type StoreCoverageArea = "know" | "protect" | "watch" | "respond" | "recover";

export const STORE_COVERAGE_AREAS: readonly { id: StoreCoverageArea; label: string }[] = [
  { id: "know", label: "Know" },
  { id: "protect", label: "Protect" },
  { id: "watch", label: "Watch" },
  { id: "respond", label: "Respond" },
  { id: "recover", label: "Recover" },
];

export const STORE_COVERAGE_NOTE =
  "Shows which areas your build covers. It is not a security score or an assessment.";

const PLAN_COVERAGE: Record<StandardStorePlanId, StoreCoverageArea[]> = {
  office: ["know", "protect", "watch", "recover"],
  business: ["know", "protect", "watch", "respond", "recover"],
  enterprise: ["know", "protect", "watch", "respond", "recover"],
};

const FAMILY_COVERAGE: Record<string, StoreCoverageArea[]> = {
  it_operations: ["protect"],
  endpoint_devices: ["protect"],
  identity_access: ["protect"],
  email_collaboration: ["protect"],
  cybersecurity_operations: ["watch", "respond"],
  network_connectivity: ["protect"],
  backup_continuity: ["recover"],
  compliance_risk: ["know"],
  security_awareness: ["protect"],
  business_communications: [],
  hardware_lifecycle: [],
  documentation_standards: ["know"],
  technology_strategy: ["know"],
};

/** Solution families composed by the picked reason cards, primary first, unique. */
export function familiesForReasons(reasons: readonly string[]): string[] {
  const out: string[] = [];
  for (const id of reasons) {
    const scenario = getScenarioById(id);
    if (!scenario) continue;
    for (const f of scenario.familyIds) if (!out.includes(f)) out.push(f);
  }
  return out;
}

export function coverageForStoreBuild(state: StoreAppState): Record<StoreCoverageArea, boolean> {
  const covered = new Set<StoreCoverageArea>(PLAN_COVERAGE[getStorePlan(state.planId).baseTier]);
  if (state.mdrAddon || getStorePlan(state.planId).mdrIncluded) {
    covered.add("watch");
    covered.add("respond");
  }
  for (const f of familiesForReasons(state.reasons)) {
    for (const area of FAMILY_COVERAGE[f] ?? []) covered.add(area);
  }
  if (state.extraAddons.includes("continuity-recovery-program")) covered.add("recover");
  if (state.extraAddons.includes("security-foundation-review")) covered.add("know");
  return {
    know: covered.has("know"),
    protect: covered.has("protect"),
    watch: covered.has("watch"),
    respond: covered.has("respond"),
    recover: covered.has("recover"),
  };
}
