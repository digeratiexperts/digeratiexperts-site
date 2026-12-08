import { useEffect, useId, useRef, type CSSProperties, type ReactNode, type Ref } from "react";
import { QUESTION_NONE, indexForKey, isTypingTarget, letterFor, nextSelection, type QuestionCardMode } from "@/lib/questionCard";

/*
 * QuestionCard: one short question on a dark rounded card, big tappable
 * options with letter badges that fill when picked, an inline cost on each
 * option, an optional "None for now" as the last letter, and a single Done.
 *
 * Nothing advances on a pick. Keyboard: press a letter to pick, Enter for
 * Done. Letters are ignored while the buyer is typing in a field.
 */

export type QuestionCardOption = {
  value: string;
  label: string;
  hint?: string;
  /** Inline cost such as "$39 / endpoint / mo" or "Quoted after review". */
  costLabel?: string;
  /** A quiet tag such as "Suggested". It marks an option; it never picks it. */
  badge?: string;
};

export type QuestionCardProps = {
  title: string;
  subline?: string;
  mode: QuestionCardMode;
  options: QuestionCardOption[];
  /** When set, a last lettered option that clears the others. */
  noneLabel?: string;
  value: readonly string[];
  onChange: (value: string[]) => void;
  onDone: () => void;
  doneLabel?: string;
  /** Shown under Done when it can't be pressed yet. */
  doneHint?: string;
  /** Extra content between the options and Done (for example a numbers form). */
  children?: ReactNode;
  /** Done is enabled even with no pick (used when children hold the answer). */
  allowEmpty?: boolean;
  /** "R G B" for the picked fill. Defaults to the store's electric blue. */
  accentRgb?: string;
  /** A quiet text action beside Done, such as "Skip this question". */
  secondaryAction?: { label: string; onClick: () => void; testId?: string };
  /** Keep Done (and the secondary action) in a sticky bottom area on phones. */
  stickyActions?: boolean;
  headingRef?: Ref<HTMLHeadingElement>;
  /** Turn the document-level letter keys off (e.g. when two cards share a page). */
  keyboard?: boolean;
  className?: string;
  testId?: string;
};

// Store color lock: electric for selection, one magenta primary.
const DEFAULT_ACCENT = "29 111 242";

export function QuestionCard({
  title,
  subline,
  mode,
  options,
  noneLabel,
  value,
  onChange,
  onDone,
  doneLabel = "Done",
  doneHint = "Pick an answer first",
  children,
  allowEmpty = false,
  accentRgb = DEFAULT_ACCENT,
  secondaryAction,
  stickyActions = false,
  headingRef,
  keyboard = true,
  className = "",
  testId = "question-card",
}: QuestionCardProps) {
  const headingId = useId();
  const sublineId = useId();
  const all: QuestionCardOption[] = noneLabel ? [...options, { value: QUESTION_NONE, label: noneLabel }] : options;
  const canFinish = allowEmpty || value.length > 0;

  // Read the latest props from the key handler without re-binding it on every render.
  const latest = useRef({ all, value, mode, canFinish, onChange, onDone });
  latest.current = { all, value, mode, canFinish, onChange, onDone };

  useEffect(() => {
    if (!keyboard) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || isTypingTarget(event.target)) return;
      const state = latest.current;
      if (event.key === "Enter") {
        const tag = (event.target as HTMLElement | null)?.tagName;
        if (tag === "BUTTON" || tag === "A") return;
        if (state.canFinish) {
          event.preventDefault();
          state.onDone();
        }
        return;
      }
      const index = indexForKey(event, state.all.length);
      if (index < 0) return;
      event.preventDefault();
      state.onChange(nextSelection(state.mode, state.value, state.all[index].value));
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [keyboard]);

  const style = { "--qc-pick": accentRgb } as CSSProperties;

  return (
    <section
      className={`rounded-3xl border border-white/10 bg-[#141218] p-5 text-white shadow-[0_24px_60px_-30px_rgba(0,0,0,0.8)] sm:p-8 ${className}`}
      style={style}
      aria-labelledby={headingId}
      data-testid={testId}
    >
      <h2 id={headingId} ref={headingRef} tabIndex={-1} className="text-2xl font-semibold leading-[1.15] tracking-[-0.02em] outline-none sm:text-[2rem]">
        {title}
      </h2>
      {subline ? (
        <p id={sublineId} className="mt-2 text-base leading-normal text-white/[0.72] sm:text-[17px]">
          {subline}
        </p>
      ) : null}

      {all.length ? (
        <div role="group" aria-labelledby={headingId} aria-describedby={subline ? sublineId : undefined} className="mt-6 grid gap-3">
          {all.map((option, index) => {
            const letter = letterFor(index);
            const picked = value.includes(option.value);
            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={picked}
                onClick={() => onChange(nextSelection(mode, value, option.value))}
                data-testid={`question-option-${letter.toLowerCase()}`}
                className={`group flex min-h-[60px] w-full items-center gap-4 rounded-2xl border px-4 py-3 text-left motion-safe:transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ec4899] ${
                  picked
                    ? "border-[rgb(var(--qc-pick))] bg-[rgb(var(--qc-pick)/0.10)]"
                    : "border-white/10 bg-white/[0.04] hover:border-white/25 hover:bg-white/[0.07]"
                }`}
              >
                <span
                  className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg border text-sm font-bold motion-safe:transition-colors ${
                    picked ? "border-transparent bg-[rgb(var(--qc-pick))] text-white" : "border-white/25 text-white/75"
                  }`}
                >
                  {letter}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[17px] font-medium leading-snug sm:text-lg">
                    {option.label}
                    {option.costLabel ? <span className="ml-2 whitespace-nowrap text-[15px] font-normal tabular-nums text-white/[0.62]">({option.costLabel})</span> : null}
                    {option.badge ? <span className="ml-2 whitespace-nowrap rounded-lg bg-white/10 px-1.5 py-0.5 align-middle text-xs font-normal text-white/75">{option.badge}</span> : null}
                  </span>
                  {option.hint ? <span className="mt-0.5 block text-[15px] leading-snug text-white/[0.62]">{option.hint}</span> : null}
                </span>
                {picked ? (
                  <svg viewBox="0 0 20 20" className="h-5 w-5 shrink-0 text-[rgb(111_179_255)]" aria-hidden="true">
                    <path d="M4 10.5l4 4 8-9" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                ) : null}
              </button>
            );
          })}
        </div>
      ) : null}

      {children ? <div className="mt-6">{children}</div> : null}

      <div
        className={`mt-7 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between ${
          stickyActions
            ? "max-sm:sticky max-sm:z-10 max-sm:-mx-5 max-sm:-mb-5 max-sm:border-t max-sm:border-white/10 max-sm:bg-[#141218] max-sm:px-5 max-sm:pt-3 max-sm:pb-[calc(12px+env(safe-area-inset-bottom))]"
            : ""
        }`}
        style={stickyActions ? { bottom: "var(--de-cookie-h, 0px)" } : undefined}
        data-testid="question-actions"
      >
        <p className="hidden text-xs text-white/[0.62] sm:block [@media(pointer:coarse)]:!hidden" aria-hidden="true">
          {all.length ? `Press ${letterFor(0)}–${letterFor(all.length - 1)} to pick, Enter for ${doneLabel}` : `Press Enter for ${doneLabel}`}
        </p>
        <div className="flex flex-col items-stretch gap-1 sm:items-end">
          <div className="flex items-center gap-2 max-sm:flex-row-reverse">
            <button
              type="button"
              onClick={onDone}
              disabled={!canFinish}
              data-testid="question-done"
              className="min-h-[48px] rounded-xl bg-[#D3126A] px-8 text-base font-semibold text-white motion-safe:transition-colors motion-safe:duration-150 hover:bg-[#e01874] disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ec4899] max-sm:flex-1"
            >
              {doneLabel}
            </button>
            {secondaryAction ? (
              <button
                type="button"
                onClick={secondaryAction.onClick}
                data-testid={secondaryAction.testId ?? "question-secondary"}
                className="inline-flex min-h-[48px] items-center rounded-xl px-3 text-base font-medium text-white/[0.72] hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ec4899] sm:order-first"
              >
                {secondaryAction.label}
              </button>
            ) : null}
          </div>
          {!canFinish ? <span className="text-xs text-white/[0.62]">{doneHint}</span> : null}
        </div>
      </div>
    </section>
  );
}

export default QuestionCard;
