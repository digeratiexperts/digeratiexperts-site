import type { ProActiveTierKey } from "@/data/pricing";
import {
  GUIDE_CSRA,
  GUIDE_TIER_KEYS,
  guideCatalogItem,
  guideGcchTier,
  guideTier,
  isGuidePriced,
  type GuideCatalogItem,
} from "@/lib/guideCatalog";
import { SCENARIO_GROUPS, solutionScenarios, type ScenarioGroupId } from "@/data/solutionScenarios";
import { getPlanMatch } from "@/lib/quoteMatch";
import { GUIDE_NOTES_LIMIT as NOTES_LIMIT, STORE_GUIDE_STORAGE_KEY } from "@/lib/storeGuideHandoff";
export { STORE_GUIDE_STORAGE_KEY };
export { clearGuideHandoff, readGuideHandoffNotes, writeGuideHandoff } from "@/lib/storeGuideHandoff";
import { QUESTION_NONE } from "@/lib/questionCard";
import { MDR_TIER_LINE } from "@shared/publicServiceClaims";
import type { DeliveryPreference, DeviceOwnership, InternalItStatus } from "@/lib/solutionDraft";

/*
 * The question-led store guide (/store/guide, behind VITE_STORE_GUIDE).
 *
 * One question at a time. Each answer maps to real catalog items with the
 * catalog price, and the result is a recommended cart the buyer can edit
 * before the acknowledgements step and the contact form. Nothing here takes
 * payment: the guide ends in the same solution request as the rest of the
 * store.
 *
 * Pricing rules this file owns (every price is read through guideCatalog.ts):
 * - ProActive tiers are per user, with the monthly minimum.
 * - Every other price is the catalog item's price. An item that is not
 *   checkout-enabled or has no resolved price reads "Quoted after review".
 * - MDR is included only in ProActive Enterprise and Enterprise GCCH. On any
 *   other plan it is a paid add-on that DE quotes; no price is shown.
 * - GCC High plans stay hidden until the buyer says they need Microsoft
 *   government (GCC High) licensing. The recommendation then switches to the
 *   GCC High equivalent. Their prices come from the Hub catalog only; if the
 *   Hub has not published a price, the plan is quoted after review.
 * - The Cybersecurity Risk Assessment is the canonical one-time price and is
 *   not credited toward a later agreement.
 */

export const STORE_GUIDE_PATH = "/store/guide";
/** Bump when the acknowledgement wording changes, so a stored acceptance never covers new text. */
export const ACKNOWLEDGEMENTS_VERSION = "2026-12-03";

export const QUOTED_AFTER_REVIEW = "Quoted after review";
export const MDR_ADDON_LABEL = "Paid add-on, we'll quote it";

export { storeGuideEnabled } from "@/lib/storeGuideFlag";

/* ------------------------------------------------------------------------ */
/* Answers                                                                   */
/* ------------------------------------------------------------------------ */

export type GuidePath = "managed" | "co_managed" | "ready" | "standalone" | "unsure";
export type ItToday = "nobody" | "one_person" | "provider" | "internal_team";
export type PeopleBand = "1-10" | "11-30" | "31-100" | "100+";
export type Remote = "yes" | "no" | "not-sure";
export type Framework = "hipaa" | "ftc" | "pci" | "cmmc";
export type MdrAnswer = "yes" | "later" | "none";
export type GovernmentSkusAnswer = "yes" | "no";
export type GcchTierKey = `${ProActiveTierKey}_gcch`;
export type GuideTier = ProActiveTierKey | GcchTierKey;
export const GCCH_TIER_KEYS: readonly GcchTierKey[] = ["it_gcch", "office_gcch", "business_gcch", "enterprise_gcch"];

export type GuideCounts = { users: number; computers: number; mobile: number; sites: number };

export type GuideAnswers = {
  path?: GuidePath;
  itToday?: ItToday;
  people?: PeopleBand;
  counts?: GuideCounts;
  /** Set when the buyer confirms the "Check the numbers" card. */
  countsConfirmed?: boolean;
  ownership?: Exclude<DeviceOwnership, "">;
  remote?: Remote;
  frameworks?: Framework[];
  /** Set when the buyer answers the Microsoft GCC High licensing question. */
  governmentSkus?: GovernmentSkusAnswer;
  mdr?: MdrAnswer;
  coverage?: string[];
  equipment?: string[];
  situationGroup?: ScenarioGroupId;
  situation?: string;
  services?: string[];
};

export type QuestionId =
  | "path"
  | "situationGroup"
  | "situation"
  | "services"
  | "itToday"
  | "people"
  | "counts"
  | "ownership"
  | "remote"
  | "frameworks"
  | "governmentSkus"
  | "mdr"
  | "coverage"
  | "equipment";

export type GuideOption = {
  value: string;
  label: string;
  /** Short line under the label. */
  hint?: string;
  /** Inline cost, read through guideCatalog.ts only. */
  costLabel?: string;
};

export type GuideQuestion = {
  id: QuestionId;
  kind: "single" | "multi" | "counts";
  title: string;
  subline: string;
  options: GuideOption[];
  /** Multi questions offer "None for now" as their last option. */
  noneLabel?: string;
};

/* ------------------------------------------------------------------------ */
/* Catalog access                                                            */
/* ------------------------------------------------------------------------ */

export function catalogItem(sku: string): GuideCatalogItem {
  const product = guideCatalogItem(sku);
  if (!product) throw new Error(`Store guide references an unknown catalog item: ${sku}`);
  return product;
}

/** True when the catalog lets DE show this item's price as-is. */
export const isPricedItem = isGuidePriced;

function money(amount: number): string {
  const cents = Math.round(amount * 100) % 100 !== 0;
  return `$${amount.toLocaleString("en-US", { minimumFractionDigits: cents ? 2 : 0, maximumFractionDigits: 2 })}`;
}

const DEFAULT_UNIT: Partial<Record<GuideCatalogItem["pricingType"], string>> = {
  per_user: "user",
  per_seat: "user",
  per_endpoint: "endpoint",
  per_location: "location",
  per_hour: "hour",
  per_device: "device",
};

export function unitFor(product: GuideCatalogItem): string {
  return product.pricingUnit ?? DEFAULT_UNIT[product.pricingType] ?? "";
}

export type GuideCadence = "monthly" | "yearly" | "one_time";

export function cadenceFor(product: GuideCatalogItem): GuideCadence {
  switch (product.pricingType) {
    case "yearly":
      return "yearly";
    case "one_time":
    case "per_device":
    case "per_hour":
      return "one_time";
    default:
      return "monthly";
  }
}

/** "$39 / endpoint / mo", "$24 / user / yr", "$1,199 one-time", "$250 / hour", or "Quoted after review". */
export function itemCostLabel(product: GuideCatalogItem): string {
  if (!isPricedItem(product)) return QUOTED_AFTER_REVIEW;
  const unit = unitFor(product);
  const price = money(product.basePrice);
  const cadence = cadenceFor(product);
  if (product.pricingType === "per_hour") return `${price} / ${unit || "hour"}`;
  if (cadence === "one_time") return unit ? `${price} / ${unit}, one-time` : `${price} one-time`;
  const suffix = cadence === "yearly" ? "yr" : "mo";
  return unit ? `${price} / ${unit} / ${suffix}` : `${price} / ${suffix}`;
}

export function isGcchTier(tier: GuideTier): tier is GcchTierKey {
  return (GCCH_TIER_KEYS as readonly string[]).includes(tier);
}

export function commercialBase(tier: GuideTier): ProActiveTierKey {
  return isGcchTier(tier) ? (tier.slice(0, -5) as ProActiveTierKey) : tier;
}

export function gcchEquivalent(base: ProActiveTierKey): GcchTierKey {
  return `${base}_gcch`;
}

export function needsGovernmentSkus(answers: GuideAnswers): boolean {
  return answers.governmentSkus === "yes";
}

export function tierCostLabel(tier: GuideTier): string {
  if (isGcchTier(tier)) {
    const t = guideGcchTier(commercialBase(tier));
    if (t.perUser === null) return QUOTED_AFTER_REVIEW;
    const minimum = t.monthlyMinimum !== null ? `, ${money(t.monthlyMinimum)} / mo minimum` : "";
    return `${money(t.perUser)} / user / mo${minimum}`;
  }
  const t = guideTier(tier);
  return `${money(t.perUser)} / user / mo, ${money(t.monthlyMinimum)} / mo minimum`;
}

/** Public name for a plan. GCC High labels come from the Hub when it sent one. */
export function tierLabel(tier: GuideTier): string {
  return isGcchTier(tier) ? guideGcchTier(commercialBase(tier)).label : guideTier(tier).label;
}

/* ------------------------------------------------------------------------ */
/* Option lists                                                              */
/* ------------------------------------------------------------------------ */

const PATH_OPTIONS: GuideOption[] = [
  { value: "managed", label: "Run all of our IT for us", hint: "Fully managed ProActive plans", costLabel: `from ${money(guideTier("it").perUser)} / user / mo` },
  { value: "co_managed", label: "Back up our IT person or team", hint: "Co-managed tools and help, priced per item" },
  { value: "ready", label: "Get a small team set up and working", hint: "Ready-to-Work IT, for teams under 30" },
  { value: "standalone", label: "Fix one problem", hint: "A single service or project" },
  { value: "unsure", label: "Not sure yet", hint: "Answer a few questions and DE suggests a fit" },
];

const IT_TODAY_OPTIONS: GuideOption[] = [
  { value: "nobody", label: "Nobody, we figure it out" },
  { value: "one_person", label: "One person inside does it part time" },
  { value: "provider", label: "An outside IT provider" },
  { value: "internal_team", label: "Our own IT person or team" },
];

const PEOPLE_OPTIONS: GuideOption[] = [
  { value: "1-10", label: "1 to 10 people" },
  { value: "11-30", label: "11 to 30 people" },
  { value: "31-100", label: "31 to 100 people" },
  { value: "100+", label: "More than 100 people" },
];

const OWNERSHIP_OPTIONS: GuideOption[] = [
  { value: "company", label: "The company owns them" },
  { value: "byod", label: "People bring their own" },
  { value: "hybrid", label: "A mix of both" },
];

const REMOTE_OPTIONS: GuideOption[] = [
  { value: "yes", label: "Yes, some or all of us" },
  { value: "no", label: "No, everyone is in the office" },
  { value: "not-sure", label: "Not sure" },
];

const FRAMEWORK_OPTIONS: GuideOption[] = [
  { value: "hipaa", label: "HIPAA", hint: "Patient health information" },
  { value: "ftc", label: "FTC Safeguards Rule", hint: "Financial customer data" },
  { value: "pci", label: "PCI DSS", hint: "Card payments" },
  { value: "cmmc", label: "CMMC or DFARS", hint: "Defense contracts", costLabel: QUOTED_AFTER_REVIEW },
];

/** Co-managed areas a buyer can pick, each one real catalog item. */
export const COVERAGE_SKUS = [
  "DE-SVC-CM-ENDPOINT-CORE-MO",
  "DE-SVC-CM-ENDPOINT-EDR-MO",
  "DE-SVC-CM-EMAIL-SEC-MO",
  "DE-SVC-CM-IDENTITY-CORE-MO",
  "DE-SVC-CM-HELPDESK-ASSIST-MO",
] as const;

const COVERAGE_LABELS: Record<(typeof COVERAGE_SKUS)[number], { label: string; hint: string }> = {
  "DE-SVC-CM-ENDPOINT-CORE-MO": { label: "Computer management", hint: "Patching and device management" },
  "DE-SVC-CM-ENDPOINT-EDR-MO": { label: "Endpoint security", hint: "Adds detection and response tools to managed computers" },
  "DE-SVC-CM-EMAIL-SEC-MO": { label: "Email security", hint: "Filtering for phishing and spoofed mail" },
  "DE-SVC-CM-IDENTITY-CORE-MO": { label: "Sign-in security", hint: "MFA and account protection" },
  "DE-SVC-CM-HELPDESK-ASSIST-MO": { label: "Helpdesk overflow", hint: "DE takes tickets your team can't get to" },
};

/** Ready-to-Work equipment, each one real catalog item. */
export const EQUIPMENT_SKUS = [
  "DE-HW-ENDPOINT-LT-BASE-OT",
  "DE-HW-ENDPOINT-PC-BASE-OT",
  "DE-HW-UC-PHONE-STD-OT",
  "DE-HW-UC-HDST-STD-OT",
  "DE-HW-NET-FW-SMB-OT",
] as const;

const EQUIPMENT_LABELS: Record<(typeof EQUIPMENT_SKUS)[number], { label: string; perPerson: boolean }> = {
  "DE-HW-ENDPOINT-LT-BASE-OT": { label: "Laptops", perPerson: true },
  "DE-HW-ENDPOINT-PC-BASE-OT": { label: "Desktop computers", perPerson: true },
  "DE-HW-UC-PHONE-STD-OT": { label: "Desk phones", perPerson: true },
  "DE-HW-UC-HDST-STD-OT": { label: "Headsets", perPerson: true },
  "DE-HW-NET-FW-SMB-OT": { label: "Office firewall", perPerson: false },
};

/** One-problem services per business-need family, each one real, priced catalog item. */
export const FAMILY_SERVICE_SKUS: Record<string, readonly string[]> = {
  security_awareness: ["DE-DIG-TRN-AWARE-BASIC-YR", "DE-DIG-ASMT-PHISH-MO"],
  email_collaboration: ["DE-DIG-ASMT-DMARC-OT", "DE-SVC-CM-EMAIL-SEC-MO"],
  identity_access: ["DE-SVC-CM-IDENTITY-CORE-MO"],
  compliance_risk: ["DE-DIG-ASMT-QUICK-OT", "DE-DIG-TPL-POLICY-CORE-OT"],
  backup_continuity: ["DE-DIG-TPL-BCP-OT", "DE-DIG-TPL-IR-RUNBOOK-OT"],
  network_connectivity: ["DE-SVC-NET-MANAGED-CORE-MO"],
  business_communications: ["DE-SVC-UC-SEAT-STD-MO", "DE-SVC-UC-CALLFLOW-OT"],
  hardware_lifecycle: ["DE-HW-ENDPOINT-LT-BASE-OT", "DE-HW-PROV-ENDPOINT-OT"],
  it_operations: ["DE-SVC-BLK-10HR-OT", "DE-SVC-CM-HELPDESK-ASSIST-MO"],
  documentation_standards: ["DE-SVC-CM-DOC-PACK-OT"],
  endpoint_devices: ["DE-SVC-CM-ENDPOINT-CORE-MO"],
  cybersecurity_operations: ["DE-SVC-CM-ENDPOINT-EDR-MO"],
  technology_strategy: ["DE-SVC-CONSULT-VCIO-HR"],
};

/** Which business-need family a catalog item belongs to, for the solution request. */
export function familyForSku(sku: string): string | null {
  for (const [family, skus] of Object.entries(FAMILY_SERVICE_SKUS)) {
    if (skus.includes(sku)) return family;
  }
  if (sku.startsWith("DE-SVC-CM-SAAS")) return "email_collaboration";
  if (sku.startsWith("DE-SVC-CM-SERVER")) return "it_operations";
  if (sku.startsWith("DE-HW-UC") || sku.startsWith("DE-HW-PROV-VOIP") || sku.startsWith("DE-SVC-UC")) return "business_communications";
  if (sku.startsWith("DE-HW-NET") || sku.startsWith("DE-HW-PROV-NET") || sku.startsWith("DE-SVC-NET")) return "network_connectivity";
  if (sku.startsWith("DE-HW")) return "hardware_lifecycle";
  if (sku.startsWith("DE-DIG-TRN")) return "security_awareness";
  return null;
}

/** Services offered for a scenario, in family order, unique, at most five. */
export function servicesForSituation(scenarioId: string | undefined): string[] {
  const scenario = solutionScenarios.find((entry) => entry.id === scenarioId);
  if (!scenario) return [];
  const seen = new Set<string>();
  for (const family of scenario.familyIds) {
    for (const sku of FAMILY_SERVICE_SKUS[family] ?? []) {
      if (!seen.has(sku) && isPricedItem(catalogItem(sku))) seen.add(sku);
    }
  }
  return Array.from(seen).slice(0, 5);
}

function catalogOption(sku: string, label?: string, hint?: string): GuideOption {
  const product = catalogItem(sku);
  return { value: sku, label: label ?? product.name, hint: hint ?? product.shortDescription, costLabel: itemCostLabel(product) };
}

/* ------------------------------------------------------------------------ */
/* The question tree                                                         */
/* ------------------------------------------------------------------------ */

/** "Not sure" resolves on who handles IT today: an internal team means co-managed, anything else fully managed. */
export function effectivePath(answers: GuideAnswers): Exclude<GuidePath, "unsure"> | undefined {
  if (answers.path !== "unsure") return answers.path;
  return answers.itToday === "internal_team" ? "co_managed" : "managed";
}

const PROFILE: QuestionId[] = ["itToday", "people", "counts", "ownership"];

/** The questions for these answers, in order. Changing an earlier answer can change what follows. */
export function questionOrder(answers: GuideAnswers): QuestionId[] {
  switch (answers.path) {
    case undefined:
      return ["path"];
    case "standalone":
      return ["path", "situationGroup", "situation", "services", ...PROFILE];
    case "ready":
      return ["path", ...PROFILE, "equipment"];
    case "co_managed":
      return ["path", ...PROFILE, "coverage", "mdr"];
    case "managed":
    case "unsure":
      return ["path", ...PROFILE, "remote", "frameworks", "governmentSkus", "mdr"];
  }
}

export function mdrIncluded(tier: GuideTier): boolean {
  return tier === "enterprise" || tier === "enterprise_gcch";
}

/** The commercial plan the answers point to, or its GCC High equivalent when requested. */
export function recommendedGuideTier(answers: GuideAnswers): GuideTier {
  const base = recommendedTier(answers);
  return needsGovernmentSkus(answers) ? gcchEquivalent(base) : base;
}

/** Plans the cart may switch among for these answers. GCC High stays hidden unless requested. */
export function visibleGuideTiers(answers: GuideAnswers): GuideTier[] {
  return needsGovernmentSkus(answers) ? [...GUIDE_TIER_KEYS, ...GCCH_TIER_KEYS] : [...GUIDE_TIER_KEYS];
}

/** A stored plan pick is kept only when that plan is still offered. */
export function allowedTierOverride(answers: GuideAnswers, override: GuideTier | undefined): GuideTier | undefined {
  if (!override) return undefined;
  return visibleGuideTiers(answers).includes(override) ? override : undefined;
}

export function getQuestion(id: QuestionId, answers: GuideAnswers): GuideQuestion {
  switch (id) {
    case "path":
      return { id, kind: "single", title: "What would you like DE to do?", subline: "Choose one", options: PATH_OPTIONS };
    case "situationGroup":
      return {
        id,
        kind: "single",
        title: "Which sounds most like you?",
        subline: "Choose one",
        options: SCENARIO_GROUPS.map((group) => ({ value: group.id, label: group.heading, hint: group.line })),
      };
    case "situation":
      return {
        id,
        kind: "single",
        title: "What's going on?",
        subline: "Choose one",
        options: solutionScenarios
          .filter((scenario) => !answers.situationGroup || scenario.group === answers.situationGroup)
          .map((scenario) => ({ value: scenario.id, label: scenario.title, hint: scenario.pressure })),
      };
    case "services":
      return {
        id,
        kind: "multi",
        title: "What should we start with?",
        subline: "Choose all that apply",
        options: servicesForSituation(answers.situation).map((sku) => catalogOption(sku)),
        noneLabel: "None for now",
      };
    case "itToday":
      return { id, kind: "single", title: "Who handles IT today?", subline: "Choose one", options: IT_TODAY_OPTIONS };
    case "people":
      return { id, kind: "single", title: "How many people work with you?", subline: "Pick the closest. You can set the exact number next.", options: PEOPLE_OPTIONS };
    case "counts":
      return { id, kind: "counts", title: "Check the numbers", subline: "Our starting guess. Change anything that's off.", options: [] };
    case "ownership":
      return { id, kind: "single", title: "Who owns the computers and phones?", subline: "Choose one", options: OWNERSHIP_OPTIONS };
    case "remote":
      return { id, kind: "single", title: "Does anyone work remotely?", subline: "Choose one", options: REMOTE_OPTIONS };
    case "frameworks":
      return {
        id,
        kind: "multi",
        title: "Do any of these rules apply to you?",
        subline: "Choose all that apply",
        options: FRAMEWORK_OPTIONS,
        noneLabel: "None for now",
      };
    case "governmentSkus":
      return {
        id,
        kind: "single",
        title: "Do you need Microsoft government (GCC High) licensing?",
        subline: "Choose yes if your work has to run in Microsoft GCC High.",
        options: [
          { value: "yes", label: "Yes, we need GCC High" },
          { value: "no", label: "No, not for this order" },
        ],
      };
    case "mdr": {
      const tier = recommendedGuideTier(answers);
      const included = effectivePath(answers) === "managed" && mdrIncluded(tier);
      return {
        id,
        kind: "single",
        title: "Do you want managed detection and response (MDR)?",
        subline: MDR_TIER_LINE,
        options: [
          { value: "yes", label: "Yes, include MDR", costLabel: included ? `Included in ${tierLabel(tier)}` : MDR_ADDON_LABEL },
          { value: "later", label: "Not sure, ask me later" },
        ],
        noneLabel: "None for now",
      };
    }
    case "coverage":
      return {
        id,
        kind: "multi",
        title: "Where should DE help your team?",
        subline: "Choose all that apply",
        options: COVERAGE_SKUS.map((sku) => catalogOption(sku, COVERAGE_LABELS[sku].label, COVERAGE_LABELS[sku].hint)),
        noneLabel: "None for now",
      };
    case "equipment":
      return {
        id,
        kind: "multi",
        title: "What equipment do you need?",
        subline: "Choose all that apply",
        options: EQUIPMENT_SKUS.map((sku) =>
          catalogOption(sku, EQUIPMENT_LABELS[sku].label, EQUIPMENT_LABELS[sku].perPerson ? "One per person to start" : "One per office"),
        ),
        noneLabel: "None for now",
      };
  }
}

export function isAnswered(id: QuestionId, answers: GuideAnswers): boolean {
  if (id === "counts") return answers.countsConfirmed === true;
  return answers[id as keyof GuideAnswers] !== undefined;
}

/** The first unanswered question, or null when every question on the path has an answer. */
export function firstOpenQuestion(answers: GuideAnswers): QuestionId | null {
  return questionOrder(answers).find((id) => !isAnswered(id, answers)) ?? null;
}

/** The card value for "None for now". Never stored in the answers. */
export const NONE_VALUE = QUESTION_NONE;

/** Selected values for a question, as the card shows them ("None for now" as NONE_VALUE). */
export function selectedValues(id: QuestionId, answers: GuideAnswers): string[] {
  const value = answers[id as keyof GuideAnswers];
  if (value === undefined) return [];
  if (Array.isArray(value)) return value.length ? (value as string[]) : [NONE_VALUE];
  if (typeof value === "string") return value === "none" ? [NONE_VALUE] : [value];
  return [];
}

/** Store a card's answer. "None for now" (or an empty multi selection) is stored as an empty list, or "none" for MDR. */
export function answerQuestion(answers: GuideAnswers, id: QuestionId, picked: string[]): GuideAnswers {
  const values = picked.filter((value) => value !== NONE_VALUE);
  const next: GuideAnswers = { ...answers };
  const question = getQuestion(id, answers);
  if (question.kind === "multi") {
    (next as Record<string, unknown>)[id] = values;
  } else if (id === "mdr") {
    next.mdr = (values[0] as MdrAnswer | undefined) ?? "none";
  } else {
    (next as Record<string, unknown>)[id] = values[0];
  }
  if (id === "people" && values[0]) {
    const users = seatsForBand(values[0] as PeopleBand);
    const previous = answers.counts;
    if (answers.people !== values[0] || !previous) {
      next.counts = { users, computers: users, mobile: previous?.mobile ?? 0, sites: previous?.sites ?? 1 };
      next.countsConfirmed = false;
    }
  }
  if (id === "situationGroup" && answers.situationGroup !== values[0]) {
    delete next.situation;
    delete next.services;
  }
  if (id === "situation" && answers.situation !== values[0]) delete next.services;
  return next;
}

/** Store the "Check the numbers" card. Users and sites are at least 1; computers and mobile devices may be 0. */
export function confirmCounts(answers: GuideAnswers, counts: GuideCounts): GuideAnswers {
  const whole = (value: number, min: number) => Math.min(9999, Math.max(min, Math.floor(Number.isFinite(value) ? value : min)));
  return {
    ...answers,
    counts: { users: whole(counts.users, 1), computers: whole(counts.computers, 0), mobile: whole(counts.mobile, 0), sites: whole(counts.sites, 1) },
    countsConfirmed: true,
  };
}

export function seatsForBand(band: PeopleBand | undefined): number {
  switch (band) {
    case "1-10":
      return 10;
    case "11-30":
      return 20;
    case "31-100":
      return 50;
    case "100+":
      return 100;
    default:
      return 10;
  }
}

export function guideCounts(answers: GuideAnswers): GuideCounts {
  const users = seatsForBand(answers.people);
  return answers.counts ?? { users, computers: users, mobile: 0, sites: 1 };
}

/** The ProActive plan the answers point to, through the same rules as the quote wizard. */
export function recommendedTier(answers: GuideAnswers): ProActiveTierKey {
  const { users } = guideCounts(answers);
  const plan = getPlanMatch({
    seats: users,
    enterpriseToggle: (answers.frameworks ?? []).includes("cmmc"),
    connectivity: answers.remote ?? "not-sure",
    devices: "not-sure",
  }).plan;
  const match = GUIDE_TIER_KEYS.find((key) => guideTier(key).label === plan || guideTier(key).name === plan);
  return match ?? "office";
}

/* ------------------------------------------------------------------------ */
/* The recommended cart                                                      */
/* ------------------------------------------------------------------------ */

export type GuideLine = {
  id: string;
  /** The catalog item, or null for a line DE prices after review (MDR, GCCH). */
  sku: string | null;
  label: string;
  detail?: string;
  cadence: GuideCadence;
  /** null means DE quotes it: never shown as a currency amount. */
  unitPrice: number | null;
  qty: number;
  unit: string;
  /** Monthly floor (ProActive plans). */
  minimum?: number;
  costLabel: string;
  qtyEditable: boolean;
  removable: boolean;
  /** When set, the quantity follows the sum of these lines. */
  linkedTo?: string[];
  familyIds: string[];
};

export type GuideCart = {
  path: Exclude<GuidePath, "unsure"> | undefined;
  tier: GuideTier | null;
  lines: GuideLine[];
  notes: string[];
  deliveryPreference: DeliveryPreference;
};

export type CartEdits = {
  tier?: GuideTier;
  qty?: Record<string, number>;
  removed?: string[];
};

export type CartTotals = { monthly: number; yearly: number; oneTime: number; quoted: number };

const MANAGED_FAMILIES = ["it_operations", "cybersecurity_operations"];

function catalogLine(sku: string, qty: number, extra: Partial<GuideLine> = {}): GuideLine {
  const product = catalogItem(sku);
  const priced = isPricedItem(product);
  const family = familyForSku(sku);
  return {
    id: sku,
    sku,
    label: product.name,
    cadence: cadenceFor(product),
    unitPrice: priced ? product.basePrice : null,
    qty: Math.max(1, Math.floor(qty) || 1),
    unit: unitFor(product),
    costLabel: itemCostLabel(product),
    qtyEditable: priced,
    removable: true,
    familyIds: family ? [family] : [],
    ...extra,
  };
}

function csraLine(): GuideLine {
  const line = catalogLine(GUIDE_CSRA.sku, 1, {
    detail: "Required before a fully managed or co-managed agreement. One-time, not credited toward a later agreement.",
    qtyEditable: false,
    familyIds: ["compliance_risk"],
  });
  return line;
}

function planLine(tier: GuideTier, users: number): GuideLine {
  if (isGcchTier(tier)) {
    const t = guideGcchTier(commercialBase(tier));
    const priced = t.perUser !== null;
    return {
      id: "plan",
      sku: null,
      label: t.label,
      detail: "Microsoft GCC High plan.",
      cadence: "monthly",
      unitPrice: priced ? t.perUser : null,
      qty: users,
      unit: "user",
      minimum: t.monthlyMinimum ?? undefined,
      costLabel: tierCostLabel(tier),
      qtyEditable: true,
      removable: false,
      familyIds: MANAGED_FAMILIES,
    };
  }
  const t = guideTier(tier);
  return {
    id: "plan",
    sku: `DE-SVC-MGD-${tier.toUpperCase()}-MO`,
    label: t.label,
    detail: t.note,
    cadence: "monthly",
    unitPrice: t.perUser,
    qty: users,
    unit: "user",
    minimum: t.monthlyMinimum,
    costLabel: tierCostLabel(tier),
    qtyEditable: true,
    removable: false,
    familyIds: MANAGED_FAMILIES,
  };
}

function mdrLine(tier: GuideTier | null): GuideLine {
  const included = tier !== null && mdrIncluded(tier);
  return {
    id: "mdr",
    sku: null,
    label: "Managed detection and response (MDR)",
    detail: MDR_TIER_LINE,
    cadence: "monthly",
    unitPrice: included ? 0 : null,
    qty: 1,
    unit: "",
    costLabel: included ? `Included in ${tierLabel(tier as GuideTier)}` : MDR_ADDON_LABEL,
    qtyEditable: false,
    removable: !included,
    familyIds: ["cybersecurity_operations"],
  };
}

function onboardingSku(users: number): string | null {
  if (users <= 10) return "DE-SVC-CM-ONBOARD-S-OT";
  if (users <= 30) return "DE-SVC-CM-ONBOARD-M-OT";
  if (users <= 75) return "DE-SVC-CM-ONBOARD-L-OT";
  return null;
}

function qtyForItem(product: GuideCatalogItem, counts: GuideCounts): number {
  const unit = unitFor(product);
  if (unit === "endpoint") return counts.computers || counts.users;
  if (unit === "user") return counts.users;
  if (unit === "location") return counts.sites;
  if (unit === "hour") return 2;
  return 1;
}

export function deliveryPreferenceFor(answers: GuideAnswers): DeliveryPreference {
  if (answers.path === "unsure") return "unsure";
  if (answers.path === "co_managed") return "co_managed";
  if (answers.path === "ready" || answers.path === "standalone") return "standalone";
  // Fully managed is not one of the store's relationship choices: DE recommends it from the request.
  return "unsure";
}

/**
 * The recommended cart for a set of answers. Pure: the same answers always
 * give the same cart. Unanswered questions fall back to the defaults the
 * "Check the numbers" card starts from, so "Skip to cart" always works.
 */
export function buildStoreGuideCart(answers: GuideAnswers, tierOverride?: GuideTier): GuideCart {
  const path = effectivePath(answers);
  const counts = guideCounts(answers);
  const lines: GuideLine[] = [];
  const notes: string[] = [];
  let tier: GuideTier | null = null;

  if (path === "managed") {
    tier = allowedTierOverride(answers, tierOverride) ?? recommendedGuideTier(answers);
    lines.push(planLine(tier, counts.users));
    if (mdrIncluded(tier) || answers.mdr === "yes") lines.push(mdrLine(tier));
    lines.push(csraLine());
    if ((answers.frameworks ?? []).includes("cmmc") && !needsGovernmentSkus(answers)) {
      notes.push("CMMC or DFARS work may call for Microsoft GCC High licensing. You can choose that on the government licensing question.");
    }
    if ((answers.frameworks ?? []).length) {
      const family = lines.find((line) => line.id === "plan");
      if (family) family.familyIds = [...family.familyIds, "compliance_risk"];
    }
  }

  if (path === "co_managed") {
    for (const sku of answers.coverage ?? []) {
      lines.push(catalogLine(sku, qtyForItem(catalogItem(sku), counts)));
    }
    const onboarding = onboardingSku(counts.users);
    if (onboarding) {
      lines.push(catalogLine(onboarding, 1, { qtyEditable: false }));
    } else {
      lines.push({
        id: "onboarding",
        sku: null,
        label: "Co-managed onboarding, more than 75 users",
        cadence: "one_time",
        unitPrice: null,
        qty: 1,
        unit: "",
        costLabel: QUOTED_AFTER_REVIEW,
        qtyEditable: false,
        removable: true,
        familyIds: [],
      });
    }
    if (answers.mdr === "yes") lines.push(mdrLine(null));
    lines.push(csraLine());
    if (!(answers.coverage ?? []).length) notes.push("No co-managed areas picked yet. Add them here, or DE suggests a split after review.");
  }

  if (path === "ready") {
    const endpointIds: string[] = [];
    const phoneIds: string[] = [];
    const networkIds: string[] = [];
    for (const sku of answers.equipment ?? []) {
      const known = EQUIPMENT_LABELS[sku as (typeof EQUIPMENT_SKUS)[number]];
      const qty = known?.perPerson ? counts.users : 1;
      lines.push(catalogLine(sku, qty));
      if (sku.startsWith("DE-HW-ENDPOINT")) endpointIds.push(sku);
      if (sku === "DE-HW-UC-PHONE-STD-OT") phoneIds.push(sku);
      if (sku.startsWith("DE-HW-NET")) networkIds.push(sku);
    }
    const linked = (sku: string, ids: string[]) => {
      if (ids.length) lines.push(catalogLine(sku, 1, { linkedTo: ids, qtyEditable: false, detail: "Follows the number of devices above." }));
    };
    linked("DE-HW-PROV-ENDPOINT-OT", endpointIds);
    linked("DE-HW-PROV-VOIP-OT", phoneIds);
    linked("DE-HW-PROV-NET-OT", networkIds);
    if ((answers.equipment ?? []).length) lines.push(catalogLine("DE-HW-SHIP-HANDLE-OT", 1, { qtyEditable: false }));
    if (counts.users >= 30) notes.push("Ready-to-Work IT is for teams under 30. DE may suggest a ProActive plan instead.");
    if (!(answers.equipment ?? []).length) notes.push("No equipment picked yet. DE confirms what your team needs after review.");
  }

  if (path === "standalone") {
    const scenario = solutionScenarios.find((entry) => entry.id === answers.situation);
    for (const sku of answers.services ?? []) {
      lines.push(catalogLine(sku, qtyForItem(catalogItem(sku), counts)));
    }
    if (scenario?.group === "now") notes.push("If this is happening right now, call DE instead of waiting on a request.");
    if (!(answers.services ?? []).length) notes.push("Nothing picked yet. DE reviews your situation and suggests where to start.");
  }

  if (lines.some((line) => line.cadence === "one_time" && line.unit === "hour")) {
    notes.push("Hours shown are a starting estimate you can change.");
  }

  return { path, tier, lines, notes, deliveryPreference: deliveryPreferenceFor(answers) };
}

/** Apply the buyer's quantity and remove edits. Linked lines follow what they are linked to. */
export function applyCartEdits(cart: GuideCart, edits: CartEdits | undefined): GuideLine[] {
  const removed = new Set(edits?.removed ?? []);
  const qty = edits?.qty ?? {};
  const lines = cart.lines.map((line) => {
    const edited = line.qtyEditable ? qty[line.id] : undefined;
    return edited !== undefined ? { ...line, qty: clampQty(edited) } : { ...line };
  });
  for (const line of lines) {
    if (!line.linkedTo) continue;
    line.qty = lines
      .filter((other) => line.linkedTo!.includes(other.id) && !removed.has(other.id))
      .reduce((sum, other) => sum + other.qty, 0);
  }
  return lines.filter((line) => line.removable ? !removed.has(line.id) && !(line.linkedTo && line.qty === 0) : true);
}

export function clampQty(value: number): number {
  if (!Number.isFinite(value)) return 1;
  return Math.min(9999, Math.max(1, Math.floor(value)));
}

export function lineTotal(line: GuideLine): number {
  if (line.unitPrice === null) return 0;
  return Math.max(line.unitPrice * line.qty, line.minimum ?? 0);
}

export function cartTotals(lines: GuideLine[]): CartTotals {
  const totals: CartTotals = { monthly: 0, yearly: 0, oneTime: 0, quoted: 0 };
  for (const line of lines) {
    if (line.unitPrice === null) {
      totals.quoted += 1;
      continue;
    }
    const amount = lineTotal(line);
    if (line.cadence === "monthly") totals.monthly += amount;
    else if (line.cadence === "yearly") totals.yearly += amount;
    else totals.oneTime += amount;
  }
  for (const key of ["monthly", "yearly", "oneTime"] as const) totals[key] = Math.round(totals[key] * 100) / 100;
  return totals;
}

export function formatMoney(amount: number): string {
  return money(amount);
}

/** Families for the solution request: from the lines, then the situation, never empty. */
export function cartFamilies(lines: GuideLine[], answers: GuideAnswers): string[] {
  const families = new Set<string>();
  for (const line of lines) for (const family of line.familyIds) families.add(family);
  const scenario = solutionScenarios.find((entry) => entry.id === answers.situation);
  for (const family of scenario?.familyIds ?? []) families.add(family);
  if (families.size === 0) families.add("it_operations");
  return Array.from(families);
}

/* ------------------------------------------------------------------------ */
/* Acknowledgements                                                          */
/* ------------------------------------------------------------------------ */

export type AcknowledgementId = "request" | "terms" | "assessment" | "quoted";

export type Acknowledgement = { id: AcknowledgementId; text: string };

export function acknowledgementsFor(cart: GuideCart, lines: GuideLine[]): Acknowledgement[] {
  const list: Acknowledgement[] = [
    {
      id: "request",
      text: "I understand this sends a request, not an order. Prices shown are estimates, not quotes. No payment is taken here, and nothing is billed until I sign an agreement with Digerati Experts.",
    },
    { id: "terms", text: "I have read the Terms of Use and the Privacy Policy." },
  ];
  if (cart.path === "managed" || cart.path === "co_managed") {
    list.push({
      id: "assessment",
      text: `I understand fully managed and co-managed plans start with a required Cybersecurity Risk Assessment (${money(GUIDE_CSRA.oneTime)} one-time), and that its fee is not credited toward a later agreement.`,
    });
  }
  if (lines.some((line) => line.unitPrice === null)) {
    list.push({
      id: "quoted",
      text: "I understand items marked \"Quoted after review\" or \"Paid add-on\" have no price yet. DE quotes them before anything is agreed.",
    });
  }
  return list;
}

/* ------------------------------------------------------------------------ */
/* Saved progress                                                            */
/* ------------------------------------------------------------------------ */

export type GuideStep = QuestionId | "cart" | "agree";

export type GuideState = {
  version: 1;
  answers: GuideAnswers;
  step: GuideStep;
  /** Steps visited, for Back. */
  history: GuideStep[];
  edits: CartEdits;
  acknowledgements: { version: string; accepted: AcknowledgementId[]; acceptedAt: string } | null;
  updatedAt: string;
};

export function emptyGuideState(): GuideState {
  return { version: 1, answers: {}, step: "path", history: [], edits: {}, acknowledgements: null, updatedAt: "" };
}

export function parseGuideState(raw: unknown): GuideState | null {
  if (!raw || typeof raw !== "object") return null;
  const value = raw as Partial<GuideState>;
  if (value.version !== 1 || typeof value.answers !== "object" || value.answers === null) return null;
  const base = emptyGuideState();
  const acknowledgements =
    value.acknowledgements && value.acknowledgements.version === ACKNOWLEDGEMENTS_VERSION ? value.acknowledgements : null;
  return {
    ...base,
    answers: value.answers as GuideAnswers,
    step: typeof value.step === "string" ? (value.step as GuideStep) : base.step,
    history: Array.isArray(value.history) ? (value.history.filter((s) => typeof s === "string") as GuideStep[]) : [],
    edits: value.edits && typeof value.edits === "object" ? value.edits : {},
    acknowledgements,
    updatedAt: typeof value.updatedAt === "string" ? value.updatedAt : "",
  };
}

export function readGuideState(storage: Pick<Storage, "getItem"> | undefined = safeStorage()): GuideState | null {
  try {
    const raw = storage?.getItem(STORE_GUIDE_STORAGE_KEY);
    return raw ? parseGuideState(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

export function writeGuideState(state: GuideState, storage: Pick<Storage, "setItem"> | undefined = safeStorage()): GuideState {
  const next = { ...state, updatedAt: new Date().toISOString() };
  try {
    storage?.setItem(STORE_GUIDE_STORAGE_KEY, JSON.stringify(next));
  } catch {
    /* Private mode or a full store: the guide still works, it just won't resume. */
  }
  return next;
}

export function clearGuideState(storage: Pick<Storage, "removeItem"> | undefined = safeStorage()): void {
  try {
    storage?.removeItem(STORE_GUIDE_STORAGE_KEY);
  } catch {
    /* ignore */
  }
}

function safeStorage(): Storage | undefined {
  try {
    return typeof window === "undefined" ? undefined : window.localStorage;
  } catch {
    return undefined;
  }
}

/* ------------------------------------------------------------------------ */
/* Handoff to the solution request                                           */
/* ------------------------------------------------------------------------ */


function lineSummary(line: GuideLine): string {
  const qty = line.unit && line.qty > 1 ? ` x${line.qty} ${line.unit}` : line.qty > 1 ? ` x${line.qty}` : "";
  const price = line.unitPrice === null ? line.costLabel : line.unitPrice === 0 ? line.costLabel : `${line.costLabel} (est. ${money(lineTotal(line))})`;
  return `- ${line.label}${qty}: ${price}`;
}

/** The plain-text summary that rides with the request as its notes (the server keeps 2,000 characters). */
export function handoffNotes(state: GuideState, cart: GuideCart, lines: GuideLine[]): string {
  const totals = cartTotals(lines);
  const parts: string[] = ["Built with the store guide."];
  if (cart.tier) parts.push(`Plan: ${tierLabel(cart.tier)}`);
  parts.push("Recommended cart:", ...lines.map(lineSummary));
  const sums: string[] = [];
  if (totals.monthly) sums.push(`${money(totals.monthly)} / mo`);
  if (totals.yearly) sums.push(`${money(totals.yearly)} / yr`);
  if (totals.oneTime) sums.push(`${money(totals.oneTime)} one-time`);
  if (totals.quoted) sums.push(`${totals.quoted} quoted after review`);
  if (sums.length) parts.push(`Estimate: ${sums.join(", ")}`);
  if (state.answers.frameworks?.length) parts.push(`Rules: ${state.answers.frameworks.join(", ").toUpperCase()}`);
  if (state.answers.governmentSkus === "yes") parts.push("Government licensing: Microsoft GCC High");
  if (state.answers.remote) parts.push(`Remote work: ${state.answers.remote}`);
  if (state.acknowledgements) {
    parts.push(
      `Acknowledged (${state.acknowledgements.version}) at ${state.acknowledgements.acceptedAt}: ${state.acknowledgements.accepted.join(", ")}`,
    );
  }
  const text = parts.join("\n");
  return text.length > NOTES_LIMIT ? `${text.slice(0, NOTES_LIMIT - 1)}…` : text;
}

/** Profile fields for the solution draft, from the guide's answers. Only what the buyer answered. */
export function guideEnvironmentPatch(answers: GuideAnswers): {
  userCount?: string;
  workstationCount?: string;
  mobileDeviceCount?: string;
  siteCount?: string;
  deviceOwnership?: Exclude<DeviceOwnership, "">;
  internalIt?: Exclude<InternalItStatus, "">;
} {
  const patch: ReturnType<typeof guideEnvironmentPatch> = {};
  if (answers.counts && answers.countsConfirmed) {
    patch.userCount = String(answers.counts.users);
    patch.workstationCount = String(answers.counts.computers);
    patch.mobileDeviceCount = String(answers.counts.mobile);
    patch.siteCount = String(answers.counts.sites);
  }
  if (answers.ownership) patch.deviceOwnership = answers.ownership;
  if (answers.itToday) {
    patch.internalIt = answers.itToday === "one_person" || answers.itToday === "internal_team" ? "yes" : "no";
  }
  return patch;
}
