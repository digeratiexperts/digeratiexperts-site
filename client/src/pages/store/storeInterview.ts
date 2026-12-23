import {
  getStorePlan,
  isBlockedStoreState,
  type StoreAppState,
  type StoreQuoteContact,
} from "@/lib/storeAppModel";

/**
 * The Store's conversational interview (Joe, 2026-12-23): one question per screen, Typeform style,
 * drawn from the five Guided Build steps. This file holds the order and the rules; the screen lives
 * in StoreInterview.tsx. The full five-step builder stays one tap away ("Fine-tune every detail").
 */
export type InterviewQuestionId =
  | "goals"
  | "industry"
  | "users"
  | "sites"
  | "gcch"
  | "plan"
  | "mdr"
  | "name"
  | "company"
  | "email"
  | "phone"
  | "review";

export type InterviewScreen = "welcome" | InterviewQuestionId | "done";

/** Choice questions a visitor must tap at least once (a saved answer counts). */
export type PickedQuestion = "industry" | "sites" | "gcch" | "plan" | "mdr";

export const INTERVIEW_STORAGE_KEY = "de_store_interview_v1";

const BASE_ORDER: readonly InterviewQuestionId[] = [
  "goals",
  "industry",
  "users",
  "sites",
  "gcch",
  "plan",
  "mdr",
  "name",
  "company",
  "email",
  "phone",
  "review",
];

/** The questions on this visitor's path. MDR is skipped when the chosen plan already includes it. */
export function interviewOrder(state: Pick<StoreAppState, "planId">): InterviewQuestionId[] {
  const mdrIncluded = getStorePlan(state.planId).mdrIncluded;
  return BASE_ORDER.filter((id) => !(id === "mdr" && mdrIncluded));
}

/** Counted questions (the review screen is the finish line, not a question). */
export function interviewProgress(state: Pick<StoreAppState, "planId">, screen: InterviewScreen) {
  const order = interviewOrder(state).filter((id) => id !== "review");
  if (screen === "welcome") return { index: 0, total: order.length, ratio: 0 };
  if (screen === "review" || screen === "done") return { index: order.length, total: order.length, ratio: 1 };
  const i = Math.max(0, order.indexOf(screen));
  return { index: i + 1, total: order.length, ratio: i / order.length };
}

export function nextScreen(state: Pick<StoreAppState, "planId">, screen: InterviewScreen): InterviewScreen {
  const order = interviewOrder(state);
  if (screen === "welcome") return order[0];
  if (screen === "done") return "done";
  const i = order.indexOf(screen);
  if (i < 0) return order[0];
  return order[i + 1] ?? "review";
}

export function previousScreen(state: Pick<StoreAppState, "planId">, screen: InterviewScreen): InterviewScreen | null {
  const order = interviewOrder(state);
  if (screen === "welcome") return null;
  if (screen === "done") return "review";
  const i = order.indexOf(screen);
  if (i <= 0) return "welcome";
  return order[i - 1];
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Why the visitor can't move on yet, in plain words, or null when they can. */
export function interviewBlocker(
  id: InterviewQuestionId,
  state: StoreAppState,
  contact: StoreQuoteContact,
  picked: ReadonlySet<PickedQuestion>,
): string | null {
  switch (id) {
    case "goals":
      return state.goals.length > 0 ? null : "Choose at least one.";
    case "industry":
    case "sites":
    case "gcch":
    case "mdr":
      return picked.has(id) ? null : "Choose an answer.";
    case "plan":
    case "users":
      return null;
    case "name":
      return contact.fullName.trim().length >= 2 ? null : "Please enter your full name.";
    case "company":
      return contact.company.trim().length >= 2 ? null : "Please enter your company name.";
    case "email":
      return EMAIL_RE.test(contact.email.trim()) ? null : "Please enter a valid work email address.";
    case "phone":
      return contact.phone.replace(/\D/g, "").length >= 7 ? null : "Please enter a valid phone number.";
    case "review":
      if (!contact.serviceState.trim()) return "Please select your state.";
      return isBlockedStoreState(contact.serviceState) ? "blocked-state" : null;
    default:
      return null;
  }
}

/** The answer key that picks choice `index` (0-based): A, B, C… as Typeform shows them. */
export function choiceKeyLabel(index: number): string {
  return String.fromCharCode(65 + index);
}

/**
 * Which choice a key press picks: letters A-Z by position, or digits 1-9.
 * Returns -1 when the key does not pick a choice.
 */
export function choiceIndexForKey(key: string, count: number): number {
  if (key.length !== 1) return -1;
  const upper = key.toUpperCase();
  let i = -1;
  if (upper >= "A" && upper <= "Z") i = upper.charCodeAt(0) - 65;
  else if (key >= "1" && key <= "9") i = Number(key) - 1;
  return i >= 0 && i < count ? i : -1;
}

/** Quick picks for team size; the stepper and the number box cover every other count. */
export const TEAM_SIZE_CHIPS: readonly { label: string; value: number }[] = [
  { label: "1–5", value: 5 },
  { label: "6–10", value: 10 },
  { label: "11–20", value: 20 },
  { label: "21–40", value: 40 },
  { label: "41–75", value: 75 },
  { label: "75+", value: 100 },
];

export const SITE_CHOICES: readonly { label: string; hint: string; value: number }[] = [
  { label: "One location", hint: "A single office or clinic", value: 1 },
  { label: "Two locations", hint: "", value: 2 },
  { label: "Three locations", hint: "", value: 3 },
  { label: "Four or more", hint: "We confirm the exact count with you", value: 4 },
];

interface SavedInterview {
  picked: PickedQuestion[];
}

const PICKABLE: readonly PickedQuestion[] = ["industry", "sites", "gcch", "plan", "mdr"];

export function readInterviewPicked(): Set<PickedQuestion> | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(INTERVIEW_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SavedInterview>;
    const picked = Array.isArray(parsed.picked) ? parsed.picked.filter((p) => PICKABLE.includes(p)) : [];
    return new Set(picked);
  } catch {
    return null;
  }
}

export function writeInterviewPicked(picked: ReadonlySet<PickedQuestion>): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(INTERVIEW_STORAGE_KEY, JSON.stringify({ picked: Array.from(picked) }));
  } catch {
    // Private mode or storage full: the interview still works for this visit.
  }
}

/** First name for a friendly follow-up question ("And your company, Jordan?"). */
export function firstNameOf(fullName: string): string {
  const first = fullName.trim().split(/\s+/)[0] ?? "";
  return first.length >= 2 ? first : "";
}

/** One plain line on why the recommended plan fits, mirroring recommendedPlanFor's own rule. */
export function recommendationReason(input: {
  users: number;
  sites: number;
  regulated: boolean;
  wantsCompliance: boolean;
}): string {
  if (input.users >= 40 || input.sites >= 3) return "Sized for 40 or more people, or three or more locations.";
  if (input.regulated) return "Your industry carries privacy and compliance expectations.";
  if (input.wantsCompliance) return "You asked to lock down compliance and security.";
  if (input.users >= 15) return "Sized for a team of 15 or more.";
  return "Right-sized for a smaller team.";
}
