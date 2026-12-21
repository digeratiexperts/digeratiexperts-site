import {
  firstOpenQuestion,
  getQuestion,
  guideCounts,
  isAnswered,
  needsGovernmentSkus,
  questionOrder,
  recommendedGuideTier,
  type GuideAnswers,
  type GuideTier,
  type QuestionId,
} from "@/lib/storeGuide";
import { getScenarioById } from "@/data/solutionScenarios";
import type { StoreAppState, StorePlanId } from "./storeAppModel";

/**
 * Interviewer session for the Store App's Guided Build. Answers are kept so a
 * returning visitor keeps what they told us, but every fresh page load opens on
 * Question 1.
 */
export const STORE_INTERVIEWER_STORAGE_KEY = "de_store_interviewer_v3";

export function readInterviewerAnswers(): GuideAnswers {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(STORE_INTERVIEWER_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as { answers?: GuideAnswers };
    return parsed && typeof parsed.answers === "object" && parsed.answers !== null ? parsed.answers : {};
  } catch {
    return {};
  }
}

export function writeInterviewerAnswers(answers: GuideAnswers): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORE_INTERVIEWER_STORAGE_KEY, JSON.stringify({ answers }));
  } catch {
    // Private mode or storage full: the interview still works for this visit.
  }
}

/** Questions on the current path, in order, plus how far the visitor has answered. */
export function interviewerProgress(answers: GuideAnswers, current: QuestionId | "done") {
  const order = questionOrder(answers);
  const index = current === "done" ? order.length : Math.max(0, order.indexOf(current));
  return { order, index, total: order.length };
}

/** Where a fresh visit starts: always the first question of the path. */
export function firstQuestion(): QuestionId {
  return questionOrder({})[0] ?? "path";
}

export function nextQuestionAfter(answers: GuideAnswers, current: QuestionId): QuestionId | "done" {
  const order = questionOrder(answers);
  const i = order.indexOf(current);
  if (i < 0) return firstOpenQuestion(answers) ?? "done";
  return order[i + 1] ?? "done";
}

export function previousQuestionBefore(answers: GuideAnswers, current: QuestionId | "done"): QuestionId | null {
  const order = questionOrder(answers);
  if (current === "done") return order[order.length - 1] ?? null;
  const i = order.indexOf(current);
  return i > 0 ? order[i - 1] : null;
}

export function canContinue(id: QuestionId, answers: GuideAnswers): boolean {
  return isAnswered(id, answers);
}

export function questionTitle(id: QuestionId, answers: GuideAnswers): string {
  return getQuestion(id, answers).title;
}

/** Map the Interviewer's recommended tier onto the Store App plan ids. */
export function storePlanForGuideTier(tier: GuideTier): StorePlanId {
  switch (tier) {
    case "it":
    case "office":
      return "office";
    case "business":
      return "business";
    case "enterprise":
      return "enterprise";
    case "it_gcch":
    case "office_gcch":
      return "office_gcch";
    case "business_gcch":
      return "business_gcch";
    case "enterprise_gcch":
      return "enterprise_gcch";
    default:
      return "business";
  }
}

/** Solution families the chosen situation composes, for the recommendation. */
export function familiesForAnswers(answers: GuideAnswers): string[] {
  const scenario = answers.situation ? getScenarioById(answers.situation) : null;
  return scenario ? [...scenario.familyIds] : [];
}

/**
 * Fold interview answers into the live Store App estimate. Team size and sites
 * follow the confirmed counts, GCC High follows the licensing answer, MDR follows
 * the MDR answer, and the plan follows the recommendation unless the visitor
 * picked a plan by hand in the rail.
 */
export function applyInterviewToStoreState(state: StoreAppState, answers: GuideAnswers): StoreAppState {
  const next: StoreAppState = { ...state };
  if (answers.people || answers.counts) {
    const counts = guideCounts(answers);
    next.users = Math.min(500, Math.max(1, Math.round(counts.users)));
    next.sites = Math.min(50, Math.max(1, Math.round(counts.sites)));
  }
  if (answers.governmentSkus !== undefined) {
    next.gcchEnabled = needsGovernmentSkus(answers);
  }
  if (answers.mdr !== undefined) {
    next.mdrAddon = answers.mdr === "yes";
  }
  const gcch = next.gcchEnabled;
  const base = (id: StorePlanId) => id.replace(/_gcch$/, "") as "office" | "business" | "enterprise";
  if (!state.planManuallyPicked) {
    const tier = recommendedGuideTier(answers);
    const mapped = storePlanForGuideTier(tier);
    next.planId = gcch ? ((base(mapped) + "_gcch") as StorePlanId) : base(mapped);
  } else {
    const b = base(state.planId);
    next.planId = gcch ? ((b + "_gcch") as StorePlanId) : b;
  }
  return next;
}
