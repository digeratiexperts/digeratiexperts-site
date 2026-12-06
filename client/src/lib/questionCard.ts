/*
 * Selection rules for QuestionCard, kept apart from the component so they are
 * pinned by unit tests.
 *
 * - Single mode: a pick replaces the previous pick. Nothing advances on its own;
 *   the buyer presses Done (or Enter).
 * - Multi mode: picks toggle. "None for now" clears the others, and any other
 *   pick clears "None for now".
 * - Letters run A, B, C… in option order, with "None for now" last.
 */

export const QUESTION_NONE = "__none";

export type QuestionCardMode = "single" | "multi";

export function letterFor(index: number): string {
  return String.fromCharCode(65 + index);
}

/** The option index a key press points to, or -1. Only plain letter keys count. */
export function indexForKey(event: { key: string; altKey?: boolean; ctrlKey?: boolean; metaKey?: boolean }, count: number): number {
  if (event.altKey || event.ctrlKey || event.metaKey) return -1;
  if (event.key.length !== 1) return -1;
  const index = event.key.toUpperCase().charCodeAt(0) - 65;
  return index >= 0 && index < Math.min(count, 26) ? index : -1;
}

export function nextSelection(mode: QuestionCardMode, current: readonly string[], value: string): string[] {
  if (mode === "single") return [value];
  if (value === QUESTION_NONE) return current.includes(QUESTION_NONE) ? [] : [QUESTION_NONE];
  const withoutNone = current.filter((entry) => entry !== QUESTION_NONE);
  return withoutNone.includes(value) ? withoutNone.filter((entry) => entry !== value) : [...withoutNone, value];
}

/** Whether a key event came from somewhere typing should win (a field, or an editable region). */
export function isTypingTarget(target: EventTarget | null): boolean {
  if (!target || typeof target !== "object") return false;
  const element = target as { tagName?: string; isContentEditable?: boolean };
  const tag = (element.tagName ?? "").toUpperCase();
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || element.isContentEditable === true;
}
