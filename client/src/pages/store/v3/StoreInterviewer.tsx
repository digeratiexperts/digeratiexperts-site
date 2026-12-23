import { useEffect, useMemo, useState, type ReactNode } from "react";
import {
  NONE_VALUE,
  answerQuestion,
  confirmCounts,
  getQuestion,
  guideCounts,
  isAnswered,
  questionOrder,
  recommendedGuideTier,
  selectedValues,
  type GuideAnswers,
  type GuideCounts,
  type QuestionId,
} from "@/lib/storeGuide";
import { getStorePlan } from "./storeAppModel";
import { curatedSolutionFamilies } from "@/data/curatedSolutions";
import {
  canContinue,
  familiesForAnswers,
  storePlanForGuideTier,
  firstQuestion,
  nextQuestionAfter,
  previousQuestionBefore,
  readInterviewerAnswers,
  writeInterviewerAnswers,
} from "./storeInterviewer";

/** Buyer-centered wording for Question 1 (Joseph, Dec 21: what they want, need, or are solving). */
const Q1_TITLE = "What are you trying to solve right now?";
const Q1_OPTIONS: Record<string, { label: string; hint: string; costLabel?: string }> = {
  managed: {
    label: "Take IT and security off our plate completely",
    hint: "Fully managed ProActive plans",
    costLabel: "$165/user est. Office · $245/user est. Business",
  },
  co_managed: { label: "Back up our internal IT team", hint: "Co-managed tools and engineering support" },
  ready: { label: "Get a small team set up with ready-to-work gear", hint: "Ready-to-Work IT, for teams under 30" },
  standalone: { label: "Solve a specific problem or project", hint: "Pick a reason below or a standalone service" },
  unsure: { label: "Not sure yet", hint: "Answer a few questions and DE suggests a fit" },
};
const KEY_LETTERS = ["A", "B", "C", "D", "E", "F", "G", "H"];

type Props = {
  /** The horizontal white reason-card rail, shown under Question 1. */
  reasonRail?: ReactNode;
  /** True when the buyer added a reason card, which is enough to continue from Question 1. */
  reasonChosen?: boolean;
  onAnswersChange: (answers: GuideAnswers) => void;
  onReview: () => void;
  onBrowseServices: () => void;
  onBrowseKits: () => void;
};

const COUNT_FIELDS: { key: keyof GuideCounts; label: string; min: number }[] = [
  { key: "users", label: "People", min: 1 },
  { key: "computers", label: "Computers", min: 0 },
  { key: "mobile", label: "Phones & tablets", min: 0 },
  { key: "sites", label: "Locations", min: 1 },
];

export default function StoreInterviewer({ reasonRail, reasonChosen = false, onAnswersChange, onReview, onBrowseServices, onBrowseKits }: Props) {
  const [answers, setAnswers] = useState<GuideAnswers>(() => readInterviewerAnswers());
  // Every fresh page load opens on Question 1.
  const [current, setCurrent] = useState<QuestionId | "done">(() => firstQuestion());
  const [draftCounts, setDraftCounts] = useState<GuideCounts>(() => guideCounts(readInterviewerAnswers()));

  useEffect(() => {
    writeInterviewerAnswers(answers);
    onAnswersChange(answers);
  }, [answers, onAnswersChange]);

  useEffect(() => {
    if (current === "done") return;
    const order = questionOrder(answers);
    if (!order.includes(current)) setCurrent(order[0] ?? firstQuestion());
  }, [answers, current]);

  const order = questionOrder(answers);
  const index = current === "done" ? order.length : Math.max(0, order.indexOf(current));
  const rawQuestion = current === "done" ? null : getQuestion(current, answers);
  const question =
    rawQuestion && rawQuestion.id === "path"
      ? {
          ...rawQuestion,
          title: Q1_TITLE,
          subline: "Pick what you need handled, or scroll the reasons below.",
          options: rawQuestion.options.map((o) => ({ ...o, ...(Q1_OPTIONS[o.value] ?? {}) })),
        }
      : rawQuestion;
  const isQ1 = current === "path";
  const picked = current === "done" ? [] : selectedValues(current, answers);

  const goNext = () => {
    if (current === "done") return;
    let nextAnswers = answers;
    if (current === "counts") {
      nextAnswers = confirmCounts(answers, draftCounts);
      setAnswers(nextAnswers);
    }
    if (current === "path" && reasonChosen && !canContinue(current, nextAnswers)) {
      onReview();
      return;
    }
    setCurrent(nextQuestionAfter(nextAnswers, current));
  };

  const goPrev = () => {
    const prev = previousQuestionBefore(answers, current);
    if (prev) {
      if (prev === "counts") setDraftCounts(guideCounts(answers));
      setCurrent(prev);
    }
  };

  const pick = (value: string) => {
    if (!question || current === "done") return;
    if (question.kind === "multi") {
      const now = selectedValues(current, answers).filter((v) => v !== NONE_VALUE);
      const next = value === NONE_VALUE ? [NONE_VALUE] : now.includes(value) ? now.filter((v) => v !== value) : [...now, value];
      setAnswers(answerQuestion(answers, current, next));
      return;
    }
    const nextAnswers = answerQuestion(answers, current, [value]);
    setAnswers(nextAnswers);
    if (current === "people") setDraftCounts(guideCounts(nextAnswers));
    window.setTimeout(() => setCurrent(nextQuestionAfter(nextAnswers, current)), 180);
  };

  const jumpTo = (id: QuestionId, i: number) => {
    // Only answered questions or the next open one can be jumped to.
    const reachable = i <= order.findIndex((q) => !isAnswered(q, answers)) || order.every((q) => isAnswered(q, answers));
    if (!reachable && i > index) return;
    if (id === "counts") setDraftCounts(guideCounts(answers));
    setCurrent(id);
  };

  const families = useMemo(() => familiesForAnswers(answers), [answers]);
  const tier = recommendedGuideTier(answers);
  const reasonOnlyNext = current === "path" && reasonChosen && !canContinue(current, answers);
  const canGoNext =
    current !== "done" &&
    (current === "counts" || canContinue(current, answers) || reasonOnlyNext || (question?.kind === "multi" && false));

  // Keyboard shortcuts: A–H pick an option, Enter continues (from the earlier build-out Store).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable)) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "Enter") {
        if (t && t.tagName === "BUTTON") return;
        if (current === "done") onReview();
        else if (canGoNext) goNext();
        return;
      }
      if (!question || question.kind === "counts") return;
      const idx = KEY_LETTERS.indexOf(e.key.toUpperCase());
      if (idx >= 0 && idx < question.options.length) {
        e.preventDefault();
        pick(question.options[idx].value);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current, question, answers, canGoNext]);


  return (
    <div className={"de-iv" + (isQ1 ? " is-q1" : "")} data-testid="store-interviewer">
      <div className="de-iv-head">
        <div>
          <p className="de-store-eyebrow">
            Interviewer · {current === "done" ? "Your recommendation" :  (order.length > 1 ? `Question ${index + 1} of ${order.length}` : `Question ${index + 1}`)}
          </p>
          <h1 className="de-store-heading">{current === "done" ? "Here's what fits your team." : question?.title}</h1>
          <p className="de-store-sub">
            {current === "done"
              ? "Your live estimate updates with every answer. Review it, adjust anything, and request final pricing."
              : question?.subline}
          </p>
          <span className="de-iv-saved">Saved on this device</span>
        </div>
        {order.length > 1 ? <div className="de-iv-dots" aria-label="Interview progress">
          {order.map((id, i) => (
            <button
              key={id}
              type="button"
              className={"de-iv-dot" + (i === index ? " is-current" : isAnswered(id, answers) ? " is-done" : "")}
              aria-label={`Question ${i + 1}: ${getQuestion(id, answers).title}`}
              aria-current={i === index ? "step" : undefined}
              onClick={() => jumpTo(id, i)}
            />
          ))}
        </div> : null}
      </div>

      <div className="de-iv-body">
        {question && question.kind !== "counts" && (
          <div
            className={"de-iv-grid" + (question.options.length > 4 ? " is-dense" : "")}
            role={question.kind === "multi" ? "group" : "radiogroup"}
            aria-label={question.title}
          >
            {question.options.map((opt, oi) => {
              const selected = picked.includes(opt.value);
              return (
                <button
                  key={opt.value}
                  type="button"
                  className={"de-white-card de-iv-option" + (selected ? " is-selected" : "")}
                  aria-pressed={selected}
                  onClick={() => pick(opt.value)}
                  data-testid={`iv-option-${question.id}-${opt.value}`}
                >
                  <span className="de-iv-option-text">
                    <span className="de-iv-option-label">
                      <span className="de-iv-kbd" aria-hidden="true">{KEY_LETTERS[oi]}</span>
                      {opt.label}
                    </span>
                    {opt.hint && <span className="de-iv-option-hint">{opt.hint}</span>}
                    {opt.costLabel && (
                      <span className="de-iv-option-cost">
                        {opt.costLabel.split(" · ").map((part, i, all) => (
                          <span key={part} className="de-iv-option-cost-line">
                            {part}{i < all.length - 1 ? "" : ""}
                          </span>
                        ))}
                      </span>
                    )}
                  </span>
                  <span className="de-white-check" aria-hidden="true">
                    {selected ? "✓" : ""}
                  </span>
                </button>
              );
            })}
            {question.kind === "multi" && question.noneLabel && (
              <button
                type="button"
                className={"de-white-card de-iv-option is-none" + (picked.includes(NONE_VALUE) ? " is-selected" : "")}
                aria-pressed={picked.includes(NONE_VALUE)}
                onClick={() => pick(NONE_VALUE)}
              >
                <span className="de-iv-option-text">
                  <span className="de-iv-option-label">{question.noneLabel}</span>
                </span>
                <span className="de-white-check" aria-hidden="true">
                  {picked.includes(NONE_VALUE) ? "✓" : ""}
                </span>
              </button>
            )}
          </div>
        )}

        {question && question.kind === "counts" && (
          <div className="de-white-card de-iv-counts">
            {COUNT_FIELDS.map((f) => (
              <div key={f.key} className="de-iv-count-row">
                <span className="de-iv-option-label">{f.label}</span>
                <span className="de-iv-count-stepper">
                  <button
                    type="button"
                    aria-label={`Decrease ${f.label}`}
                    onClick={() => setDraftCounts((c) => ({ ...c, [f.key]: Math.max(f.min, c[f.key] - 1) }))}
                  >
                    −
                  </button>
                  <input
                    type="number"
                    inputMode="numeric"
                    aria-label={f.label}
                    value={draftCounts[f.key]}
                    min={f.min}
                    onChange={(e) =>
                      setDraftCounts((c) => ({ ...c, [f.key]: Math.max(f.min, Math.round(Number(e.target.value) || f.min)) }))
                    }
                  />
                  <button
                    type="button"
                    aria-label={`Increase ${f.label}`}
                    onClick={() => setDraftCounts((c) => ({ ...c, [f.key]: c[f.key] + 1 }))}
                  >
                    +
                  </button>
                </span>
              </div>
            ))}
          </div>
        )}

        {current === "done" && (
          <div className="de-iv-done">
            <div className="de-white-card de-iv-reco is-selected">
              <span className="de-iv-reco-kicker">Recommended for you</span>
              <span className="de-iv-reco-title">{getStorePlan(storePlanForGuideTier(tier)).label}</span>
              <span className="de-iv-option-hint">
                Sized for {guideCounts(answers).users} people across {guideCounts(answers).sites}{" "}
                {guideCounts(answers).sites === 1 ? "location" : "locations"}. Estimates only; DE confirms final pricing.
              </span>
              <span className="de-white-check" aria-hidden="true">✓</span>
            </div>
            {families.length > 0 && (
              <div className="de-iv-families">
                {families.map((id) => {
                  const fam = curatedSolutionFamilies.find((f) => f.id === id);
                  if (!fam) return null;
                  return (
                    <div key={id} className="de-white-card de-iv-family">
                      <span className="de-iv-option-label">{fam.label}</span>
                      <span className="de-iv-option-hint">{fam.description}</span>
                    </div>
                  );
                })}
              </div>
            )}
            <div className="de-iv-done-links">
              <button type="button" className="de-iv-link" onClick={onBrowseServices}>See all managed services</button>
              <button type="button" className="de-iv-link" onClick={onBrowseKits}>See kits &amp; gear</button>
            </div>
          </div>
        )}
        {isQ1 && reasonRail}
      </div>

      <div className="de-iv-nav">
        <button type="button" className="de-iv-back" onClick={goPrev} disabled={index === 0 && current !== "done"} data-testid="iv-back">
          ← Back
        </button>
        {current === "done" ? (
          <button type="button" className="de-iv-continue" onClick={onReview} data-testid="iv-review">
            Review &amp; Request Quote →
          </button>
        ) : (
          <button type="button" className="de-iv-continue" onClick={goNext} disabled={!canGoNext} data-testid="iv-continue">
            Continue →
          </button>
        )}
      </div>
    </div>
  );
}
