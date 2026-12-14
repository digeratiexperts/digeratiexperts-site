import type { ProActiveTierKey } from "@/data/pricing";
import { solutionScenarios, SCENARIO_GROUPS, type ScenarioGroupId } from "@/data/solutionScenarios";
import { GUIDE_CSRA } from "@/lib/guideCatalog";
import { GUIDE_NOTES_LIMIT } from "@/lib/storeGuideHandoff";
import { MDR_TIER_LINE } from "@shared/publicServiceClaims";
import {
  ACKNOWLEDGEMENTS_VERSION,
  MDR_ADDON_LABEL,
  QUOTED_AFTER_REVIEW,
  COVERAGE_SKUS,
  EQUIPMENT_SKUS,
  applyCartEdits,
  buildStoreGuideCart,
  cadenceFor,
  catalogItem,
  commercialBase,
  effectivePath,
  familyForSku,
  formatMoney,
  getQuestion,
  guideCounts,
  handoffNotes,
  isGcchTier,
  isPricedItem,
  itemCostLabel,
  mdrIncluded,
  recommendedGuideTier,
  servicesForSituation,
  tierLabel,
  unitFor,
  type AcknowledgementId,
  type CartEdits,
  type Framework,
  type GuideAnswers,
  type GuideCart,
  type GuideCounts,
  type GuideLine,
  type GuidePath,
  type GuideState,
  type GuideTier,
  type ItToday,
  type PeopleBand,
  type Remote,
} from "@/lib/storeGuide";
import type { DeviceOwnership } from "@/lib/solutionDraft";

/*
 * The store build-out (/store/build, behind VITE_STORE_BUILDOUT).
 *
 * A short conversation instead of a catalog. The core path asks only what
 * changes the recommendation (three to seven screens, depending on the
 * answers), shows the build as it takes shape, then offers optional
 * fine-tuning. Every question can be answered "Not sure", which picks the
 * default the recommendation already assumes.
 *
 * This file is pure: question order, defaults, the cart, the one-line "why"
 * for each line, optional suggestions, and the coverage view. Prices come
 * only from storeGuide.ts / guideCatalog.ts (the Hub catalog when loaded,
 * the site snapshot of it otherwise). Nothing here invents a price: an item
 * without a published price reads "Quoted after review".
 *
 * Rules carried over from the store guide:
 * - 24/7 MDR is included only in ProActive Enterprise and Enterprise GCCH.
 *   On every other plan it is an optional paid add-on that DE quotes.
 * - Fully managed and co-managed plans start with the Cybersecurity Risk
 *   Assessment, one-time, not credited toward a later agreement.
 * - Nothing optional is ever added for the buyer. Suggestions are shown
 *   labeled "Optional" and only the buyer adds them.
 */

export const STORE_BUILDOUT_PATH = "/store/build";
export const STORE_BUILDOUT_STORAGE_KEY = "de-store-buildout-v1";
/** sessionStorage: the "assembling" reveal plays once per browser session. */
export const STORE_BUILDOUT_REVEAL_KEY = "de-store-buildout-reveal-seen";
export const NOT_SURE_NOTE = "We'll confirm this with you before anything is final.";
/** Shown on "Skip to checkout" while the build has nothing in it. */
export const CHECKOUT_EMPTY_REASON = "Skip to checkout (add something first)";
export const ESTIMATE_NOTE = "Estimate so far. It refines as you answer, and DE confirms the final price before anything is billed.";

/* ------------------------------------------------------------------------ */
/* Answers                                                                   */
/* ------------------------------------------------------------------------ */

export type Industry = "healthcare" | "finance" | "defense" | "retail" | "professional" | "other";
export type Goal = "threats" | "audit" | "help" | "onboarding" | "cost";
export type Tool = "m365" | "google" | "endpoint" | "email_filter" | "mfa" | "backup";

export type BuildAnswers = {
  /** The intro card was answered or skipped. */
  introDone?: boolean;
  firstName?: string;
  company?: string;
  path?: GuidePath;
  itToday?: ItToday;
  people?: PeopleBand;
  industry?: Industry;
  governmentSkus?: "yes" | "no";
  remote?: Remote;
  goals?: Goal[];
  tools?: Tool[];
  coverage?: string[];
  equipment?: string[];
  situationGroup?: ScenarioGroupId | "unsure";
  situation?: string;
  services?: string[];
  /* Fine-tune only */
  counts?: GuideCounts;
  countsConfirmed?: boolean;
  ownership?: Exclude<DeviceOwnership, "">;
  /** Set on fine-tune; otherwise frameworks follow the industry. */
  frameworks?: Framework[];
  mdr?: "yes" | "none";
  /** Questions answered with "Not sure" or skipped, so the build can say what DE assumed. */
  assumed?: BuildQuestionId[];
  /** Questions passed with "Skip this question" (a subset of assumed). */
  skipped?: BuildQuestionId[];
};

export type BuildQuestionId =
  | "intro"
  | "path"
  | "itToday"
  | "people"
  | "industry"
  | "governmentSkus"
  | "remote"
  | "goals"
  | "tools"
  | "coverage"
  | "equipment"
  | "situationGroup"
  | "situation"
  | "services"
  | "counts"
  | "ownership"
  | "frameworks";

export type StageId = "you" | "setup" | "needs" | "build";
export const STAGES: { id: StageId; label: string }[] = [
  { id: "you", label: "You" },
  { id: "setup", label: "Your setup" },
  { id: "needs", label: "Your needs" },
  { id: "build", label: "Your build" },
];

const STAGE_OF: Record<BuildQuestionId, StageId> = {
  intro: "you",
  path: "you",
  itToday: "you",
  people: "setup",
  industry: "setup",
  governmentSkus: "setup",
  remote: "setup",
  tools: "setup",
  counts: "setup",
  ownership: "setup",
  goals: "needs",
  coverage: "needs",
  equipment: "needs",
  situationGroup: "needs",
  situation: "needs",
  services: "needs",
  frameworks: "needs",
};

export function stageFor(step: BuildStep): StageId {
  return isBuildQuestion(step) ? STAGE_OF[step] : "build";
}

/* ------------------------------------------------------------------------ */
/* Mapping to the store guide's answers (one recommender, one price source)  */
/* ------------------------------------------------------------------------ */

const INDUSTRY_FRAMEWORKS: Record<Industry, Framework[]> = {
  healthcare: ["hipaa"],
  finance: ["ftc"],
  defense: ["cmmc"],
  retail: ["pci"],
  professional: [],
  other: [],
};

export function frameworksFor(answers: BuildAnswers): Framework[] {
  if (answers.frameworks) return answers.frameworks;
  return answers.industry ? INDUSTRY_FRAMEWORKS[answers.industry] : [];
}

/** True when CMMC or DFARS applies: the plan is ProActive Enterprise, so remote work no longer changes it. */
export function cmmcApplies(answers: BuildAnswers): boolean {
  return frameworksFor(answers).includes("cmmc");
}

/** What co-managed coverage DE suggests from the tools the buyer already has. Never pre-selected. */
export function suggestedCoverage(answers: BuildAnswers): string[] {
  const tools = answers.tools ?? [];
  const picks: string[] = ["DE-SVC-CM-ENDPOINT-CORE-MO"];
  if (!tools.includes("endpoint")) picks.push("DE-SVC-CM-ENDPOINT-EDR-MO");
  if (!tools.includes("email_filter")) picks.push("DE-SVC-CM-EMAIL-SEC-MO");
  if (!tools.includes("mfa")) picks.push("DE-SVC-CM-IDENTITY-CORE-MO");
  return picks;
}

export function toGuideAnswers(answers: BuildAnswers): GuideAnswers {
  return {
    path: answers.path,
    itToday: answers.itToday,
    people: answers.people,
    counts: answers.counts,
    countsConfirmed: answers.countsConfirmed,
    ownership: answers.ownership,
    remote: answers.remote,
    frameworks: frameworksFor(answers),
    governmentSkus: answers.governmentSkus,
    mdr: answers.mdr,
    coverage: answers.coverage,
    equipment: answers.equipment,
    situationGroup: answers.situationGroup === "unsure" ? undefined : answers.situationGroup,
    situation: answers.situation,
    services: answers.services,
  };
}

export function buildPath(answers: BuildAnswers): Exclude<GuidePath, "unsure"> | undefined {
  return effectivePath(toGuideAnswers(answers));
}

/* ------------------------------------------------------------------------ */
/* Question order                                                            */
/* ------------------------------------------------------------------------ */

const PER_COUNT_UNITS = new Set(["user", "endpoint", "location"]);

/** Standalone services priced per person, computer or site need a head count; others don't. */
function servicesNeedCount(answers: BuildAnswers): boolean {
  return (answers.services ?? []).some((sku) => PER_COUNT_UNITS.has(unitFor(catalogItem(sku))));
}

/**
 * The core questions for these answers, in order. Only what changes the
 * recommendation is asked; anything an earlier answer settles is skipped.
 */
export function coreOrder(answers: BuildAnswers): BuildQuestionId[] {
  const steps: BuildQuestionId[] = ["intro", "path"];
  const path = answers.path;
  if (!path) return steps;
  if (path === "standalone") {
    steps.push("situationGroup");
    if (answers.situationGroup && answers.situationGroup !== "unsure") {
      steps.push("situation");
      if (answers.situation && servicesForSituation(answers.situation).length) {
        steps.push("services");
        if (servicesNeedCount(answers)) steps.push("people");
      }
    }
    return steps;
  }
  if (path === "unsure") steps.push("itToday");
  steps.push("people");
  if (path === "ready") {
    steps.push("equipment");
    return steps;
  }
  steps.push("industry");
  if (buildPath(answers) === "co_managed") {
    steps.push("tools", "coverage");
    return steps;
  }
  if (cmmcApplies(answers)) steps.push("governmentSkus");
  else if (answers.people === "11-30") steps.push("remote");
  steps.push("goals");
  return steps;
}

/** Optional questions offered after the first recommendation ("Fine-tune this"). */
export function fineTuneOrder(answers: BuildAnswers): BuildQuestionId[] {
  const core = new Set(coreOrder(answers));
  const path = buildPath(answers);
  const steps: BuildQuestionId[] = ["counts", "ownership"];
  if (path === "managed" || path === "co_managed") steps.push("frameworks");
  if (path === "managed" && !core.has("tools")) steps.push("tools");
  if (!core.has("goals")) steps.push("goals");
  return steps;
}

export function isBuildAnswered(id: BuildQuestionId, answers: BuildAnswers): boolean {
  switch (id) {
    case "intro":
      return answers.introDone === true;
    case "counts":
      return answers.countsConfirmed === true;
    default:
      return answers[id as keyof BuildAnswers] !== undefined;
  }
}

/** Core questions still open, the one on screen included. */
export function questionsLeft(answers: BuildAnswers): number {
  const open = coreOrder(answers).filter((id) => !isBuildAnswered(id, answers)).length;
  // Before the path is known, assume a typical path of six screens.
  if (!answers.path) return Math.max(open, 6 - (answers.introDone ? 1 : 0));
  return open;
}

export function questionsLeftLabel(answers: BuildAnswers): string {
  if (!answers.path) return "A few short questions to your recommendation";
  const left = questionsLeft(answers);
  if (left <= 0) return "Your recommendation is ready";
  return `${left} ${left === 1 ? "question" : "questions"} left for your recommendation`;
}

/** Why the count of questions went up, when an answer added one. Null when it didn't. */
export function addedQuestionReason(before: BuildAnswers, after: BuildAnswers): string | null {
  if (!before.path || !after.path) return null;
  const had = new Set(coreOrder(before));
  const added = coreOrder(after).filter((id) => !had.has(id));
  if (added.includes("governmentSkus")) return "One more, because you picked defense or government contracting.";
  if (added.includes("remote")) return "One more, because you have 11 to 30 people.";
  if (added.includes("itToday")) return "One more, because you weren't sure what kind of help fits.";
  if (added.includes("people") && after.path === "standalone") return "One more, because that service is priced per person or device.";
  if (added.length) return added.length === 1 ? "One more, because of your last answer." : `${added.length} more, because of your last answer.`;
  return null;
}

/**
 * Lower-case the first letter when a phrase is joined into a sentence, unless the first
 * word is a name or acronym (DE, CMMC, ProActive), which keeps its capitals.
 */
export function lowerFirst(text: string): string {
  const firstWord = text.split(/\s/, 1)[0] ?? "";
  if (/[A-Z]/.test(firstWord.slice(1))) return text;
  return text.charAt(0).toLowerCase() + text.slice(1);
}

/** The hint on the lettered "Not sure" row: the default, said plainly. */
export function notSureHint(id: BuildQuestionId, answers: BuildAnswers): string {
  const label = getBuildQuestion(id, answers).assumedLabel;
  return label ? `We'll assume: ${lowerFirst(label)}. ${NOT_SURE_NOTE}` : NOT_SURE_NOTE;
}

/** "See my build" shows from the third screen on (two answers in). */
export function canSeeBuild(answers: BuildAnswers): boolean {
  return coreOrder(answers).filter((id) => isBuildAnswered(id, answers)).length >= 2 && answers.path !== undefined;
}

/** The next core question after this one, or "reveal" at the end. */
export function nextCoreStep(id: BuildQuestionId, answers: BuildAnswers): BuildStep {
  const order = coreOrder(answers);
  const at = order.indexOf(id);
  const after = at >= 0 ? order.slice(at + 1) : order;
  return after[0] ?? "reveal";
}

export function firstOpenCore(answers: BuildAnswers): BuildQuestionId | null {
  return coreOrder(answers).find((id) => !isBuildAnswered(id, answers)) ?? null;
}

export function nextFineStep(id: BuildQuestionId, answers: BuildAnswers): BuildStep {
  const order = fineTuneOrder(answers);
  const at = order.indexOf(id);
  return (at >= 0 ? order[at + 1] : order[0]) ?? "build";
}

/* ------------------------------------------------------------------------ */
/* Questions                                                                 */
/* ------------------------------------------------------------------------ */

export type BuildOption = { value: string; label: string; hint?: string; costLabel?: string; badge?: string };

export type BuildQuestion = {
  id: BuildQuestionId;
  kind: "single" | "multi" | "counts" | "intro";
  title: string;
  subline: string;
  options: BuildOption[];
  noneLabel?: string;
  /** What "Not sure" picks. */
  notSure: string[];
  /** Plain words for what "Not sure" assumed, shown on the build. */
  assumedLabel: string;
};

function who(answers: BuildAnswers): string {
  return answers.company?.trim() || "your team";
}

function hello(answers: BuildAnswers, rest: string): string {
  const name = answers.firstName?.trim();
  return name ? `${name}, ${lowerFirst(rest)}` : rest;
}

const INDUSTRY_OPTIONS: BuildOption[] = [
  { value: "healthcare", label: "Healthcare or dental", hint: "Patient information (HIPAA)" },
  { value: "finance", label: "Finance, insurance or accounting", hint: "Customer financial data (FTC Safeguards Rule)" },
  { value: "defense", label: "Defense or government contracting", hint: "CMMC or DFARS" },
  { value: "retail", label: "Retail, restaurants or anything taking cards", hint: "Card payments (PCI DSS)" },
  { value: "professional", label: "Legal or professional services" },
  { value: "other", label: "Something else" },
];

const GOAL_OPTIONS: BuildOption[] = [
  { value: "threats", label: "Stop threats before they reach us" },
  { value: "audit", label: "Pass an audit, insurance form or client review" },
  { value: "help", label: "Faster help when something breaks" },
  { value: "onboarding", label: "Get new people or a new office set up" },
  { value: "cost", label: "Know what IT costs each month" },
];

const TOOL_OPTIONS: BuildOption[] = [
  { value: "m365", label: "Microsoft 365" },
  { value: "google", label: "Google Workspace" },
  { value: "endpoint", label: "Antivirus or endpoint security we already pay for" },
  { value: "email_filter", label: "An email filtering tool" },
  { value: "mfa", label: "MFA or single sign-on" },
  { value: "backup", label: "Backups we already run" },
];

const FRAMEWORK_OPTIONS: BuildOption[] = [
  { value: "hipaa", label: "HIPAA", hint: "Patient health information" },
  { value: "ftc", label: "FTC Safeguards Rule", hint: "Financial customer data" },
  { value: "pci", label: "PCI DSS", hint: "Card payments" },
  { value: "cmmc", label: "CMMC or DFARS", hint: "Defense contracts" },
];

const OWNERSHIP_OPTIONS: BuildOption[] = [
  { value: "company", label: "The company owns them" },
  { value: "byod", label: "People bring their own" },
  { value: "hybrid", label: "A mix of both" },
];

function guideOptions(id: Parameters<typeof getQuestion>[0], answers: BuildAnswers): BuildOption[] {
  return getQuestion(id, toGuideAnswers(answers)).options.map((option) => ({ ...option }));
}

export function getBuildQuestion(id: BuildQuestionId, answers: BuildAnswers): BuildQuestion {
  const company = who(answers);
  switch (id) {
    case "intro":
      return {
        id,
        kind: "intro",
        title: "Let's build your IT plan",
        subline: "About two minutes. Tell us who we're building for, or skip it.",
        options: [],
        notSure: [],
        assumedLabel: "",
      };
    case "path": {
      const options = guideOptions("path", answers).filter((option) => option.value !== "unsure");
      return {
        id,
        kind: "single",
        title: hello(answers, `What would you like DE to do for ${company}?`),
        subline: "Choose one",
        options,
        notSure: ["unsure"],
        assumedLabel: "DE suggests the kind of help after a few questions",
      };
    }
    case "itToday":
      return {
        id,
        kind: "single",
        title: "Who handles IT today?",
        subline: "This tells us whether to run IT for you or back up your team.",
        options: guideOptions("itToday", answers),
        notSure: ["nobody"],
        assumedLabel: "No one handles IT full time",
      };
    case "people":
      return {
        id,
        kind: "single",
        title: `How many people work at ${company}?`,
        subline: "Pick the closest. You can set exact numbers later.",
        options: guideOptions("people", answers),
        notSure: ["1-10"],
        assumedLabel: "About 10 people",
      };
    case "industry":
      return {
        id,
        kind: "single",
        title: "What kind of work do you do?",
        subline: "Some work comes with rules DE plans around.",
        options: INDUSTRY_OPTIONS,
        notSure: ["other"],
        assumedLabel: "No industry rules yet",
      };
    case "governmentSkus":
      return {
        id,
        kind: "single",
        title: "Do you need Microsoft government (GCC High) licensing?",
        subline: "Choose yes if your work has to run in Microsoft GCC High.",
        options: [
          { value: "yes", label: "Yes, we need GCC High" },
          { value: "no", label: "No, not for this" },
        ],
        notSure: ["no"],
        assumedLabel: "Commercial Microsoft licensing, not GCC High",
      };
    case "remote":
      return {
        id,
        kind: "single",
        title: "Does anyone work remotely or from another site?",
        subline: "For a team your size, this decides between two plans.",
        options: guideOptions("remote", answers).filter((option) => option.value !== "not-sure"),
        notSure: ["not-sure"],
        assumedLabel: "Everyone mostly works from one office",
      };
    case "goals":
      return {
        id,
        kind: "multi",
        title: `What matters most for ${company} right now?`,
        subline: "Choose all that apply",
        options: GOAL_OPTIONS,
        noneLabel: "Nothing specific yet",
        notSure: [],
        assumedLabel: "No specific goals yet",
      };
    case "tools": {
      return {
        id,
        kind: "multi",
        title: "Which of these do you already have?",
        subline: "Choose all that apply. We won't sell you what you already pay for.",
        options: TOOL_OPTIONS,
        noneLabel: "None of these",
        notSure: [],
        assumedLabel: "No existing tools noted",
      };
    }
    case "coverage": {
      const suggested = new Set(suggestedCoverage(answers));
      return {
        id,
        kind: "multi",
        title: "Where should DE help your team?",
        subline: "Choose all that apply. Suggested picks are based on what you already have.",
        options: guideOptions("coverage", answers).map((option) => (suggested.has(option.value) ? { ...option, badge: "Suggested" } : option)),
        noneLabel: "None for now",
        notSure: suggestedCoverage(answers),
        assumedLabel: "The suggested co-managed areas",
      };
    }
    case "equipment":
      return {
        id,
        kind: "multi",
        title: "What equipment does your team need?",
        subline: "Choose all that apply. Quantities follow your head count, and you can change them.",
        options: guideOptions("equipment", answers),
        noneLabel: "None for now",
        notSure: [],
        assumedLabel: "No equipment yet",
      };
    case "situationGroup":
      return {
        id,
        kind: "single",
        title: hello(answers, "Which sounds most like you?"),
        subline: "Choose one",
        options: SCENARIO_GROUPS.map((group) => ({ value: group.id, label: group.heading, hint: group.line })),
        notSure: ["unsure"],
        assumedLabel: "DE suggests where to start",
      };
    case "situation":
      return {
        id,
        kind: "single",
        title: "What's going on?",
        subline: "Choose one",
        options: guideOptions("situation", answers),
        notSure: [""],
        assumedLabel: "DE suggests where to start",
      };
    case "services":
      return {
        id,
        kind: "multi",
        title: "What should we start with?",
        subline: "Choose all that apply",
        options: guideOptions("services", answers),
        noneLabel: "None for now",
        notSure: [],
        assumedLabel: "DE suggests where to start",
      };
    case "counts":
      return {
        id,
        kind: "counts",
        title: "Check the numbers",
        subline: "Our starting guess from your answers. Change anything that's off.",
        options: [],
        notSure: [],
        assumedLabel: "Numbers estimated from team size",
      };
    case "ownership":
      return {
        id,
        kind: "single",
        title: "Who owns the computers and phones?",
        subline: "Choose one",
        options: OWNERSHIP_OPTIONS,
        notSure: ["company"],
        assumedLabel: "Company-owned devices",
      };
    case "frameworks":
      return {
        id,
        kind: "multi",
        title: "Do any of these rules apply to you?",
        subline: "Choose all that apply. We started from the kind of work you do.",
        options: FRAMEWORK_OPTIONS,
        noneLabel: "None of these",
        notSure: [],
        assumedLabel: "No specific rules",
      };
  }
}

/** Current picks for a question card. Multi answers that are empty show as "None". */
export const BUILD_NONE = "__none";
/** The lettered "Not sure" row on a question card. */
export const BUILD_NOT_SURE = "__not_sure";

export function buildSelected(id: BuildQuestionId, answers: BuildAnswers): string[] {
  const value = id === "frameworks" ? frameworksFor(answers) : answers[id as keyof BuildAnswers];
  if (value === undefined) return [];
  if (Array.isArray(value)) return value.length ? (value as string[]) : id === "frameworks" && !answers.frameworks ? [] : [BUILD_NONE];
  if (typeof value === "string") return value === "" ? [] : [value];
  return [];
}

function dropAssumed(answers: BuildAnswers, id: BuildQuestionId): BuildQuestionId[] | undefined {
  const next = (answers.assumed ?? []).filter((entry) => entry !== id);
  return next.length ? next : undefined;
}

function dropSkipped(answers: BuildAnswers, id: BuildQuestionId): BuildQuestionId[] | undefined {
  const next = (answers.skipped ?? []).filter((entry) => entry !== id);
  return next.length ? next : undefined;
}

/** Store a card's answer, clearing answers that depended on the old one. */
export function answerBuild(
  answers: BuildAnswers,
  id: BuildQuestionId,
  picked: string[],
  opts: { notSure?: boolean; skipped?: boolean } = {},
): BuildAnswers {
  const question = getBuildQuestion(id, answers);
  // Skipping applies the same default as "Not sure", and is recorded as skipped.
  const defaulted = opts.notSure || opts.skipped;
  const values = (defaulted ? question.notSure : picked).filter((value) => value !== BUILD_NONE && value !== BUILD_NOT_SURE);
  const next: BuildAnswers = {
    ...answers,
    assumed: defaulted ? [...(dropAssumed(answers, id) ?? []), id] : dropAssumed(answers, id),
    skipped: opts.skipped ? [...(dropSkipped(answers, id) ?? []), id] : dropSkipped(answers, id),
  };
  if (!next.assumed) delete next.assumed;
  if (!next.skipped) delete next.skipped;
  if (question.kind === "multi") {
    (next as Record<string, unknown>)[id] = values;
  } else {
    (next as Record<string, unknown>)[id] = values[0] ?? "";
  }
  if (id === "path" && answers.path !== next.path) {
    delete next.coverage;
    delete next.equipment;
    delete next.situationGroup;
    delete next.situation;
    delete next.services;
    delete next.itToday;
  }
  if (id === "people" && answers.people !== next.people) {
    delete next.counts;
    next.countsConfirmed = false;
  }
  if (id === "industry" && answers.industry !== next.industry) delete next.frameworks;
  if (id === "situationGroup" && answers.situationGroup !== next.situationGroup) {
    delete next.situation;
    delete next.services;
  }
  if (id === "situation" && answers.situation !== next.situation) delete next.services;
  if (id === "situation" && next.situation === "") {
    delete next.services;
  }
  return next;
}

export function answerIntro(answers: BuildAnswers, firstName: string, company: string): BuildAnswers {
  return { ...answers, introDone: true, firstName: cleanName(firstName, 40) || undefined, company: cleanName(company, 80) || undefined };
}

/** Names are shown back to the buyer, so keep them short and plain. */
export function cleanName(value: string, max: number): string {
  return value.replace(/[<>{}\u0000-\u001f]/g, "").replace(/\s+/g, " ").trim().slice(0, max);
}

/** Inline validation for the intro card. Both fields are optional. */
export function introProblem(field: "firstName" | "company", value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (/[<>{}]/.test(trimmed)) return "Letters, numbers and simple punctuation only.";
  if (field === "firstName" && !/\p{L}/u.test(trimmed)) return "Add at least one letter, or leave it blank.";
  if (field === "firstName" && trimmed.length > 40) return "Keep it under 40 characters.";
  if (field === "company" && trimmed.length > 80) return "Keep it under 80 characters.";
  return null;
}

export function confirmBuildCounts(answers: BuildAnswers, counts: GuideCounts): BuildAnswers {
  const whole = (value: number, min: number) => Math.min(9999, Math.max(min, Math.floor(Number.isFinite(value) ? value : min)));
  return {
    ...answers,
    counts: { users: whole(counts.users, 1), computers: whole(counts.computers, 0), mobile: whole(counts.mobile, 0), sites: whole(counts.sites, 1) },
    countsConfirmed: true,
  };
}

export function buildCounts(answers: BuildAnswers): GuideCounts {
  return guideCounts(toGuideAnswers(answers));
}

/* ------------------------------------------------------------------------ */
/* Suggestions and curated kits (optional, never added for the buyer)        */
/* ------------------------------------------------------------------------ */

export type KitId = "new_hire" | "security_starter" | "audit_ready";

/** Curated DE kits: groups of real catalog items, priced as the sum of their parts. No kit discount. */
export const KITS: Record<KitId, { name: string; skus: { sku: string; perPerson: boolean }[] }> = {
  new_hire: {
    name: "DE New Hire Kit",
    skus: [
      { sku: "DE-HW-ENDPOINT-LT-BASE-OT", perPerson: false },
      { sku: "DE-HW-PROV-ENDPOINT-OT", perPerson: false },
      { sku: "DE-HW-UC-HDST-STD-OT", perPerson: false },
      { sku: "DE-DIG-TRN-ONBOARD-OT", perPerson: false },
    ],
  },
  security_starter: {
    name: "DE Security Starter Kit",
    skus: [
      { sku: "DE-DIG-ASMT-QUICK-OT", perPerson: false },
      { sku: "DE-DIG-ASMT-DMARC-OT", perPerson: false },
      { sku: "DE-DIG-TRN-AWARE-BASIC-YR", perPerson: true },
      { sku: "DE-DIG-TPL-IR-RUNBOOK-OT", perPerson: false },
    ],
  },
  audit_ready: {
    name: "DE Audit-Ready Kit",
    skus: [
      { sku: "DE-DIG-TPL-POLICY-ADV-OT", perPerson: false },
      { sku: "DE-DIG-TPL-IR-RUNBOOK-OT", perPerson: false },
      { sku: "DE-DIG-TPL-BCP-OT", perPerson: false },
      { sku: "DE-DIG-ASMT-QUICK-OT", perPerson: false },
    ],
  },
};

export type Suggestion = {
  /** "mdr", "kit:<id>" or "sku:<sku>". */
  id: string;
  title: string;
  costLabel: string;
  why: string;
};

export function kitCostLabel(kit: KitId, counts: GuideCounts): string {
  const def = KITS[kit];
  let oneTime = 0;
  let yearly = 0;
  for (const part of def.skus) {
    const item = catalogItem(part.sku);
    if (!isPricedItem(item)) return QUOTED_AFTER_REVIEW;
    const qty = part.perPerson ? counts.users : 1;
    if (cadenceFor(item) === "yearly") yearly += item.basePrice * qty;
    else if (cadenceFor(item) === "one_time") oneTime += item.basePrice * qty;
    else return QUOTED_AFTER_REVIEW;
  }
  const parts = [oneTime ? `${formatMoney(oneTime)} one-time` : "", yearly ? `${formatMoney(yearly)} / yr` : ""].filter(Boolean);
  return parts.join(" + ");
}

function skuSuggestion(sku: string, why: string): Suggestion {
  const item = catalogItem(sku);
  return { id: `sku:${sku}`, title: item.name, costLabel: itemCostLabel(item), why };
}

/** Optional extras that fit the answers, most relevant first, at most three. */
export function suggestionsFor(answers: BuildAnswers, cart: GuideCart, added: readonly string[]): Suggestion[] {
  const path = buildPath(answers);
  const goals = answers.goals ?? [];
  const counts = buildCounts(answers);
  const inCart = new Set(cart.lines.map((line) => line.id));
  const out: Suggestion[] = [];

  if ((path === "managed" || path === "co_managed") && answers.mdr !== "yes" && !(cart.tier && mdrIncluded(cart.tier))) {
    out.push({
      id: "mdr",
      title: "Managed detection and response (MDR) add-on",
      costLabel: MDR_ADDON_LABEL,
      why: goals.includes("threats")
        ? `You said stopping threats matters most. ${MDR_TIER_LINE}`
        : MDR_TIER_LINE,
    });
  }
  if (goals.includes("onboarding")) {
    out.push({ id: "kit:new_hire", title: KITS.new_hire.name, costLabel: `${kitCostLabel("new_hire", counts)} per person`, why: "A laptop, setup, a headset and security onboarding for each new person." });
  }
  if (path !== "managed") {
    if (goals.includes("audit") || answers.situation === "auditor-evidence" || answers.situation === "insurance-questionnaire") {
      out.push({ id: "kit:audit_ready", title: KITS.audit_ready.name, costLabel: kitCostLabel("audit_ready", counts), why: "Written policies, an incident runbook and a continuity plan you can show an auditor or insurer." });
    }
    if (goals.includes("threats") || (path === "standalone" && !(answers.services ?? []).length)) {
      out.push({ id: "kit:security_starter", title: KITS.security_starter.name, costLabel: kitCostLabel("security_starter", counts), why: "A quick posture check, an email authentication check, awareness training and an incident runbook." });
    }
    if (goals.includes("help")) {
      if (path === "co_managed" && !inCart.has("DE-SVC-CM-HELPDESK-ASSIST-MO")) {
        out.push(skuSuggestion("DE-SVC-CM-HELPDESK-ASSIST-MO", "Extra hands for tickets your team can't get to."));
      } else if (path !== "co_managed" && !inCart.has("DE-SVC-BLK-5HR-OT")) {
        out.push(skuSuggestion("DE-SVC-BLK-5HR-OT", "Prepaid hours for when something breaks."));
      }
    }
    if (["healthcare", "finance", "professional"].includes(answers.industry ?? "") && !out.some((s) => s.id === "kit:audit_ready")) {
      out.push(skuSuggestion("DE-DIG-TPL-POLICY-ADV-OT", "Regulated work usually needs written security policies."));
    }
  }
  return out.filter((s) => !added.includes(s.id) && !(s.id.startsWith("sku:") && inCart.has(s.id.slice(4)))).slice(0, 3);
}

/* ------------------------------------------------------------------------ */
/* The build (cart)                                                          */
/* ------------------------------------------------------------------------ */

/** Same-family alternatives a line can be swapped for. */
export const SWAPS: Record<string, string[]> = {
  "DE-DIG-TRN-AWARE-BASIC-YR": ["DE-DIG-TRN-AWARE-PRO-YR"],
  "DE-DIG-TRN-AWARE-PRO-YR": ["DE-DIG-TRN-AWARE-BASIC-YR"],
  "DE-DIG-TPL-POLICY-CORE-OT": ["DE-DIG-TPL-POLICY-ADV-OT"],
  "DE-DIG-TPL-POLICY-ADV-OT": ["DE-DIG-TPL-POLICY-CORE-OT"],
  "DE-HW-ENDPOINT-LT-BASE-OT": ["DE-HW-ENDPOINT-PC-BASE-OT"],
  "DE-HW-ENDPOINT-PC-BASE-OT": ["DE-HW-ENDPOINT-LT-BASE-OT"],
  "DE-HW-UC-PHONE-STD-OT": ["DE-HW-UC-PHONE-EXEC-OT"],
  "DE-HW-UC-PHONE-EXEC-OT": ["DE-HW-UC-PHONE-STD-OT"],
  "DE-SVC-UC-SEAT-STD-MO": ["DE-SVC-UC-SEAT-PRO-MO"],
  "DE-SVC-UC-SEAT-PRO-MO": ["DE-SVC-UC-SEAT-STD-MO"],
  "DE-SVC-BLK-5HR-OT": ["DE-SVC-BLK-10HR-OT", "DE-SVC-BLK-20HR-OT"],
  "DE-SVC-BLK-10HR-OT": ["DE-SVC-BLK-5HR-OT", "DE-SVC-BLK-20HR-OT"],
  "DE-SVC-BLK-20HR-OT": ["DE-SVC-BLK-5HR-OT", "DE-SVC-BLK-10HR-OT"],
  "DE-SVC-NET-MANAGED-CORE-MO": ["DE-SVC-NET-MANAGED-ADV-MO"],
  "DE-SVC-NET-MANAGED-ADV-MO": ["DE-SVC-NET-MANAGED-CORE-MO"],
};

export type BuildEdits = CartEdits & {
  /** Line id → the SKU it was swapped to. */
  swaps?: Record<string, string>;
};

function qtyFor(sku: string, counts: GuideCounts): number {
  const unit = unitFor(catalogItem(sku));
  if (unit === "endpoint") return counts.computers || counts.users;
  if (unit === "user") return counts.users;
  if (unit === "location") return counts.sites;
  if (unit === "hour") return 2;
  return 1;
}

export function lineForSku(sku: string, qty: number, extra: Partial<GuideLine> = {}): GuideLine {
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

/** The recommended build: the store guide's cart for these answers plus anything the buyer added. */
export function buildCart(answers: BuildAnswers, added: readonly string[], tierOverride?: GuideTier): GuideCart {
  const guide = toGuideAnswers(answers);
  // Co-managed areas not chosen yet: the panel shows the suggested start so "See my build" is never empty.
  if (buildPath(answers) === "co_managed" && guide.coverage === undefined) guide.coverage = suggestedCoverage(answers);
  if (added.includes("mdr")) guide.mdr = "yes";
  const cart = buildStoreGuideCart(guide, tierOverride);
  const lines = [...cart.lines];
  const counts = buildCounts(answers);
  const have = new Set(lines.map((line) => line.id));
  for (const id of added) {
    if (id.startsWith("sku:")) {
      const sku = id.slice(4);
      if (!have.has(sku)) {
        lines.push(lineForSku(sku, qtyFor(sku, counts)));
        have.add(sku);
      }
    } else if (id.startsWith("kit:")) {
      const kit = KITS[id.slice(4) as KitId];
      if (!kit) continue;
      for (const part of kit.skus) {
        if (have.has(part.sku)) continue;
        lines.push(lineForSku(part.sku, part.perPerson ? counts.users : 1, { detail: `Part of the ${kit.name}.` }));
        have.add(part.sku);
      }
    }
  }
  return { ...cart, lines };
}

/** The assessment that starts every fully managed or co-managed plan can't be removed. */
export function isRequiredLine(line: GuideLine, cart: GuideCart): boolean {
  return line.sku === GUIDE_CSRA.sku && (cart.path === "managed" || cart.path === "co_managed");
}

export const REQUIRED_LINE_NOTE = "Required. Fully managed and co-managed plans start with this assessment.";

/** Apply quantity, remove and swap edits. Swapped lines keep their place and quantity. */
export function applyBuildEdits(cart: GuideCart, edits: BuildEdits | undefined): GuideLine[] {
  if (edits?.removed?.length) {
    const required = new Set(cart.lines.filter((line) => isRequiredLine(line, cart)).map((line) => line.id));
    edits = { ...edits, removed: edits.removed.filter((id) => !required.has(id)) };
  }
  const swaps = edits?.swaps ?? {};
  const swapped: GuideCart = {
    ...cart,
    lines: cart.lines.map((line) => {
      const to = swaps[line.id];
      if (!to || !line.sku || !(SWAPS[line.sku] ?? []).includes(to)) return line;
      return { ...lineForSku(to, line.qty, { detail: line.detail }), id: line.id };
    }),
  };
  return applyCartEdits(swapped, edits);
}

/* ------------------------------------------------------------------------ */
/* Why each line fits                                                        */
/* ------------------------------------------------------------------------ */

function peopleWords(counts: GuideCounts): string {
  return `${counts.users} ${counts.users === 1 ? "person" : "people"}`;
}

function planWhy(answers: BuildAnswers, tier: GuideTier, recommended: GuideTier): string {
  if (tier !== recommended) return "You picked this plan. The suggested one is still a tap away.";
  const counts = buildCounts(answers);
  const base: ProActiveTierKey = commercialBase(tier);
  const gcch = isGcchTier(tier) ? " You need Microsoft GCC High licensing, so this is the GCC High plan." : "";
  if (cmmcApplies(answers)) return `Defense work points to the plan with the greatest operating depth.${gcch}`;
  switch (base) {
    case "enterprise":
      return `For ${peopleWords(counts)}, this is the starting fit.${gcch}`;
    case "business":
      return `About ${peopleWords(counts)} working remotely or across sites.${gcch}`;
    case "office":
      return `A managed workplace for about ${peopleWords(counts)}.${gcch}`;
    default:
      return `Essential managed IT for a team of about ${peopleWords(counts)}.${gcch}`;
  }
}

const COVERAGE_WHY: Record<string, (answers: BuildAnswers) => string> = {
  "DE-SVC-CM-ENDPOINT-CORE-MO": () => "Patching and device management for each computer.",
  "DE-SVC-CM-ENDPOINT-EDR-MO": (a) => ((a.tools ?? []).includes("endpoint") ? "You picked it, even with your current endpoint tool." : "You don't have endpoint security today."),
  "DE-SVC-CM-EMAIL-SEC-MO": (a) => ((a.tools ?? []).includes("email_filter") ? "You picked it alongside your current filter." : "You don't filter email for phishing today."),
  "DE-SVC-CM-IDENTITY-CORE-MO": (a) => ((a.tools ?? []).includes("mfa") ? "You picked it alongside your current MFA." : "Adds MFA and account protection."),
  "DE-SVC-CM-HELPDESK-ASSIST-MO": () => "DE takes the tickets your team can't get to.",
};

/** A one-line reason for each line, from the answers. */
export function whyFor(line: GuideLine, answers: BuildAnswers, cart: GuideCart): string {
  const counts = buildCounts(answers);
  if (line.id === "plan" && cart.tier) return planWhy(answers, cart.tier, recommendedGuideTier(toGuideAnswers(answers)));
  if (line.id === "mdr") return cart.tier && mdrIncluded(cart.tier) ? `Included in ${tierLabel(cart.tier)}.` : "You added it. DE quotes it as a paid add-on.";
  if (line.sku === GUIDE_CSRA.sku) return `Every fully managed or co-managed plan starts here. ${formatMoney(GUIDE_CSRA.oneTime)} one-time, not credited toward a later agreement.`;
  if (line.sku && COVERAGE_WHY[line.sku]) return COVERAGE_WHY[line.sku](answers);
  if (line.sku?.startsWith("DE-SVC-CM-ONBOARD") || line.id === "onboarding") return `One-time setup, sized for about ${peopleWords(counts)}.`;
  if (line.detail?.startsWith("Part of the")) return line.detail;
  if (line.linkedTo) return "Set up and ready before it reaches your team.";
  if (line.sku === "DE-HW-SHIP-HANDLE-OT") return "Packing and shipping to your office.";
  if (line.sku && (EQUIPMENT_SKUS as readonly string[]).includes(line.sku)) return line.qty > 1 ? "One per person to start. Change the number anytime." : "One to start. Change the number anytime.";
  if (line.sku && (answers.services ?? []).includes(line.sku)) {
    const scenario = solutionScenarios.find((entry) => entry.id === answers.situation);
    return scenario ? `Fits what you told us: ${lowerFirst(scenario.title)}.` : "You picked it.";
  }
  return "You added it.";
}

/** Short notes about what DE assumed from "Not sure" answers. */
export function assumptionNotes(answers: BuildAnswers): string[] {
  return (answers.assumed ?? [])
    .map((id) => getBuildQuestion(id, answers).assumedLabel)
    .filter(Boolean)
    .map((label) => `${label}. ${NOT_SURE_NOTE}`);
}

/** "Sam's DE build for Acme", "Your DE build for Acme", or "Your DE build". */
export function buildTitle(answers: BuildAnswers): string {
  const name = answers.firstName?.trim();
  const company = answers.company?.trim();
  const owner = name ? `${name}'s` : "Your";
  return company ? `${owner} DE build for ${company}` : `${owner} DE build`;
}

/** The one-sentence summary at the top of the reveal. */
export function buildSummary(answers: BuildAnswers, cart: GuideCart): string {
  const counts = buildCounts(answers);
  const path = buildPath(answers);
  if (path === "managed" && cart.tier) return `${tierLabel(cart.tier)} for about ${peopleWords(counts)}, starting with the Cybersecurity Risk Assessment.`;
  if (path === "co_managed") return `DE alongside your IT team for about ${peopleWords(counts)}, starting with the Cybersecurity Risk Assessment.`;
  if (path === "ready") return `Equipment and setup for a team of about ${peopleWords(counts)}.`;
  return "A focused start on what you told us, with room to add more later.";
}

/* ------------------------------------------------------------------------ */
/* Coverage in your build (not a security score)                             */
/* ------------------------------------------------------------------------ */

export type CoverageArea = "know" | "protect" | "watch" | "respond" | "recover";
export const COVERAGE_AREAS: { id: CoverageArea; label: string; hint: string }[] = [
  { id: "know", label: "Know", hint: "What you have and where you stand" },
  { id: "protect", label: "Protect", hint: "Devices, accounts, email and people" },
  { id: "watch", label: "Watch", hint: "Monitoring for trouble" },
  { id: "respond", label: "Respond", hint: "Acting when something happens" },
  { id: "recover", label: "Recover", hint: "Getting back to work" },
];

const TIER_COVERAGE: Record<ProActiveTierKey, CoverageArea[]> = {
  it: ["know", "protect", "watch"],
  office: ["know", "protect", "watch", "recover"],
  business: ["know", "protect", "watch", "respond", "recover"],
  enterprise: ["know", "protect", "watch", "respond", "recover"],
};

const SKU_COVERAGE: Record<string, CoverageArea[]> = {
  "DE-SVC-CM-ENDPOINT-CORE-MO": ["protect"],
  "DE-SVC-CM-ENDPOINT-EDR-MO": ["protect", "watch"],
  "DE-SVC-CM-EMAIL-SEC-MO": ["protect"],
  "DE-SVC-CM-IDENTITY-CORE-MO": ["protect"],
  "DE-SVC-CM-SAAS-MGMT-MO": ["know"],
  "DE-SVC-CM-SERVER-MON-MO": ["watch"],
  "DE-SVC-CM-DOC-PACK-OT": ["know"],
  "DE-DIG-ASMT-QUICK-OT": ["know"],
  "DE-DIG-ASMT-DMARC-OT": ["know", "protect"],
  "DE-DIG-ASMT-PHISH-MO": ["protect"],
  "DE-DIG-TPL-POLICY-CORE-OT": ["know"],
  "DE-DIG-TPL-POLICY-ADV-OT": ["know"],
  "DE-DIG-TPL-IR-RUNBOOK-OT": ["respond"],
  "DE-DIG-TPL-BCP-OT": ["recover"],
  "DE-DIG-TRN-AWARE-BASIC-YR": ["protect"],
  "DE-DIG-TRN-AWARE-PRO-YR": ["protect"],
  "DE-DIG-TRN-ONBOARD-OT": ["protect"],
  "DE-SVC-NET-MANAGED-CORE-MO": ["protect"],
  "DE-SVC-NET-MANAGED-ADV-MO": ["protect", "watch"],
  "DE-HW-NET-FW-SMB-OT": ["protect"],
};

/** For each area, the build's lines that cover it. Business covers Respond with business-hours triage only. */
export function coverageFor(lines: GuideLine[], tier: GuideTier | null): Record<CoverageArea, string[]> {
  const out: Record<CoverageArea, string[]> = { know: [], protect: [], watch: [], respond: [], recover: [] };
  for (const line of lines) {
    let areas: CoverageArea[] = [];
    let label = line.label;
    if (line.id === "plan" && tier) {
      areas = TIER_COVERAGE[commercialBase(tier)];
    } else if (line.id === "mdr") {
      areas = ["watch", "respond"];
      label = "MDR add-on";
    } else if (line.sku === GUIDE_CSRA.sku) {
      areas = ["know"];
    } else if (line.sku) {
      areas = SKU_COVERAGE[line.sku] ?? [];
    }
    for (const area of areas) {
      let name = label;
      if (line.id === "plan" && tier && area === "respond" && commercialBase(tier) === "business" && !lines.some((l) => l.id === "mdr")) {
        name = `${label} (business-hours triage)`;
      }
      if (!out[area].includes(name)) out[area].push(name);
    }
  }
  return out;
}

export const COVERAGE_NOTE =
  "Shows which areas the services in your build cover. It is not a security score or an assessment, and buying a service does not by itself make you compliant with any rule.";

/* ------------------------------------------------------------------------ */
/* Saved progress                                                            */
/* ------------------------------------------------------------------------ */

export type BuildStep = BuildQuestionId | "reveal" | "build" | "agree" | "done";

export function isBuildQuestion(step: BuildStep): step is BuildQuestionId {
  return step !== "reveal" && step !== "build" && step !== "agree" && step !== "done";
}

export type BuildState = {
  version: 1;
  answers: BuildAnswers;
  step: BuildStep;
  /** Steps visited, for Back. */
  history: BuildStep[];
  /** "core" until the first recommendation, then "fine" while fine-tuning. */
  mode: "core" | "fine";
  edits: BuildEdits;
  /** Optional suggestions the buyer added ("mdr", "kit:…", "sku:…"). */
  added: string[];
  acknowledgements: { version: string; accepted: AcknowledgementId[]; acceptedAt: string } | null;
  updatedAt: string;
};

export function emptyBuildState(): BuildState {
  return { version: 1, answers: {}, step: "intro", history: [], mode: "core", edits: {}, added: [], acknowledgements: null, updatedAt: "" };
}

const STEPS = new Set<string>([
  "intro", "path", "itToday", "people", "industry", "governmentSkus", "remote", "goals", "tools", "coverage", "equipment",
  "situationGroup", "situation", "services", "counts", "ownership", "frameworks", "reveal", "build", "agree", "done",
]);

export function parseBuildState(raw: unknown): BuildState | null {
  if (!raw || typeof raw !== "object") return null;
  const value = raw as Partial<BuildState>;
  if (value.version !== 1 || typeof value.answers !== "object" || value.answers === null) return null;
  const base = emptyBuildState();
  const step = typeof value.step === "string" && STEPS.has(value.step) ? (value.step as BuildStep) : base.step;
  return {
    ...base,
    answers: value.answers as BuildAnswers,
    // A reload mid-reveal lands on the build itself.
    step: step === "reveal" ? "build" : step,
    history: Array.isArray(value.history) ? (value.history.filter((s) => typeof s === "string" && STEPS.has(s)) as BuildStep[]) : [],
    mode: value.mode === "fine" ? "fine" : "core",
    edits: value.edits && typeof value.edits === "object" ? value.edits : {},
    added: Array.isArray(value.added) ? value.added.filter((s): s is string => typeof s === "string") : [],
    acknowledgements: value.acknowledgements && value.acknowledgements.version === ACKNOWLEDGEMENTS_VERSION ? value.acknowledgements : null,
    updatedAt: typeof value.updatedAt === "string" ? value.updatedAt : "",
  };
}

function safeStorage(kind: "local" | "session"): Storage | undefined {
  try {
    if (typeof window === "undefined") return undefined;
    return kind === "local" ? window.localStorage : window.sessionStorage;
  } catch {
    return undefined;
  }
}

export function readBuildState(storage: Pick<Storage, "getItem"> | undefined = safeStorage("local")): BuildState | null {
  try {
    const raw = storage?.getItem(STORE_BUILDOUT_STORAGE_KEY);
    return raw ? parseBuildState(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

/*
 * Saved on this device after every answer. Contact details are never part of
 * this record (first name and company only, both optional).
 *
 * TODO(hub): save partial builds to the Hub once it exposes a guest-session
 * endpoint for store answers (answer ids, counts and cart SKUs only), so a
 * build can resume on another device. Until then nothing leaves the browser
 * before the buyer sends the request. An optional "email me a link" also
 * waits on that endpoint and on an approved send path; nothing is emailed.
 */
export function writeBuildState(state: BuildState, storage: Pick<Storage, "setItem"> | undefined = safeStorage("local")): BuildState {
  const next = { ...state, updatedAt: new Date().toISOString() };
  try {
    storage?.setItem(STORE_BUILDOUT_STORAGE_KEY, JSON.stringify(next));
  } catch {
    /* Private mode or a full store: the build still works, it just won't resume. */
  }
  return next;
}

export function clearBuildState(storage: Pick<Storage, "removeItem"> | undefined = safeStorage("local")): void {
  try {
    storage?.removeItem(STORE_BUILDOUT_STORAGE_KEY);
  } catch {
    /* ignore */
  }
}

export function revealSeen(storage: Pick<Storage, "getItem"> | undefined = safeStorage("session")): boolean {
  try {
    return storage?.getItem(STORE_BUILDOUT_REVEAL_KEY) === "1";
  } catch {
    return false;
  }
}

export function markRevealSeen(storage: Pick<Storage, "setItem"> | undefined = safeStorage("session")): void {
  try {
    storage?.setItem(STORE_BUILDOUT_REVEAL_KEY, "1");
  } catch {
    /* ignore */
  }
}

/* ------------------------------------------------------------------------ */
/* Handoff                                                                   */
/* ------------------------------------------------------------------------ */

const INDUSTRY_WORDS: Record<Industry, string> = {
  healthcare: "Healthcare or dental",
  finance: "Finance, insurance or accounting",
  defense: "Defense or government contracting",
  retail: "Retail or card payments",
  professional: "Legal or professional services",
  other: "Other",
};

/** Notes for the solution request: the build-out answers, then the guide's cart summary. */
export function buildHandoffNotes(state: BuildState, cart: GuideCart, lines: GuideLine[]): string {
  const a = state.answers;
  const head: string[] = ["Built with the store build-out."];
  if (a.industry) head.push(`Industry: ${INDUSTRY_WORDS[a.industry]}`);
  if (a.goals?.length) head.push(`Goals: ${a.goals.map((g) => GOAL_OPTIONS.find((o) => o.value === g)?.label ?? g).join("; ")}`);
  if (a.tools?.length) head.push(`Already has: ${a.tools.map((t) => TOOL_OPTIONS.find((o) => o.value === t)?.label ?? t).join("; ")}`);
  const skipped = new Set(a.skipped ?? []);
  const notSure = (a.assumed ?? []).filter((id) => !skipped.has(id));
  if (notSure.length) head.push(`Answered "Not sure": ${notSure.join(", ")}`);
  if (skipped.size) head.push(`Skipped (default assumed): ${[...skipped].join(", ")}`);
  if (state.added.length) head.push(`Optional extras added: ${state.added.join(", ")}`);
  const guideState: GuideState = {
    version: 1,
    answers: toGuideAnswers(a),
    step: "agree",
    history: [],
    edits: state.edits,
    acknowledgements: state.acknowledgements,
    updatedAt: state.updatedAt,
  };
  const body = handoffNotes(guideState, cart, lines).replace(/^Built with the store guide\.\n?/, "");
  const text = [...head, body].join("\n");
  return text.length > GUIDE_NOTES_LIMIT ? `${text.slice(0, GUIDE_NOTES_LIMIT - 1)}…` : text;
}

export { COVERAGE_SKUS, EQUIPMENT_SKUS, QUOTED_AFTER_REVIEW, MDR_ADDON_LABEL };
