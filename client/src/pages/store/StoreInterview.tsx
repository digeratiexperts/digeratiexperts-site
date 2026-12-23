import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type Dispatch,
  type FormEvent,
  type ReactNode,
  type SetStateAction,
  type TouchEvent,
} from "react";
import { Link } from "wouter";
import { MAIN_CONTENT_FALLBACK_ID } from "@/components/SkipToContent";
import { DexMark, type DexMode, type DexState } from "@/components/mascots/Mascots";
import { formatPrice } from "@/data/pricing";
import {
  STORE_GOALS,
  STORE_INDUSTRIES,
  STORE_STATE_BLOCKLIST_NOTICE,
  STORE_STATE_OPTIONS,
  clampUsers,
  getStoreIndustry,
  type GuidedStep,
  type StoreAppState,
  type StoreEstimate,
  type StoreGoalId,
  type StoreIndustryId,
  type StorePlanId,
  type StorePlanOption,
  type StoreQuoteContact,
} from "@/lib/storeAppModel";
import {
  SITE_CHOICES,
  TEAM_SIZE_CHIPS,
  choiceIndexForKey,
  choiceKeyLabel,
  firstNameOf,
  interviewBlocker,
  interviewProgress,
  nextScreen,
  previousScreen,
  readInterviewPicked,
  recommendationReason,
  writeInterviewPicked,
  type InterviewQuestionId,
  type InterviewScreen,
  type PickedQuestion,
} from "./storeInterview";
import "./storeInterview.css";

const DE_PHONE_DISPLAY = "(480) 896-0033";
const DE_PHONE_HREF = "tel:+14808960033";
const TYPE_MS_PER_CHAR = 18;
const HINT_AFTER_MS = 1800;
const AUTO_ADVANCE_MS = 520;

type Props = {
  state: StoreAppState;
  estimate: StoreEstimate;
  plans: readonly StorePlanOption[];
  recommendedId: StorePlanId;
  contact: StoreQuoteContact;
  setContact: Dispatch<SetStateAction<StoreQuoteContact>>;
  onToggleGoal: (id: StoreGoalId) => void;
  onClearGoals: () => void;
  onSelectIndustry: (id: StoreIndustryId) => void;
  onSetUsers: (users: number) => void;
  onSetSites: (sites: number) => void;
  onSetGcch: (on: boolean) => void;
  onSelectPlan: (id: StorePlanId, manual: boolean) => void;
  onSetMdr: (on: boolean) => void;
  submitting: boolean;
  submitError: string | null;
  submittedRef: string | null;
  onSubmit: () => void;
  onRestart: () => void;
  /** The Cloudflare security check, rendered on the review screen. */
  turnstile: ReactNode;
  onBrowse: (mode: "services" | "kits") => void;
  onOpenBuilder: (step: GuidedStep) => void;
};

type Choice = {
  key: string;
  label: string;
  hint?: string;
  selected: boolean;
  image?: string;
  badge?: string;
  meta?: string;
  onPick: () => void;
};

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(() =>
    typeof window !== "undefined" && typeof window.matchMedia === "function"
      ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
      : false,
  );
  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const on = () => setReduced(mq.matches);
    mq.addEventListener?.("change", on);
    return () => mq.removeEventListener?.("change", on);
  }, []);
  return reduced;
}

function useCoarsePointer(): boolean {
  const [coarse] = useState(() =>
    typeof window !== "undefined" && typeof window.matchMedia === "function"
      ? window.matchMedia("(pointer: coarse)").matches
      : false,
  );
  return coarse;
}

/** Types the question out, letter by letter. Reduced motion shows it whole. */
function useTypewriter(text: string, reduced: boolean) {
  const [count, setCount] = useState(reduced ? text.length : 0);
  useEffect(() => {
    if (reduced) {
      setCount(text.length);
      return;
    }
    setCount(0);
    let i = 0;
    const id = window.setInterval(() => {
      i += 1;
      setCount(i);
      if (i >= text.length) window.clearInterval(id);
    }, TYPE_MS_PER_CHAR);
    return () => window.clearInterval(id);
  }, [text, reduced]);
  const finish = useCallback(() => setCount(text.length), [text.length]);
  return { shown: text.slice(0, count), done: count >= text.length, finish };
}

/** Rolls the estimate from the old number to the new one, so a change is easy to see. */
function useRollingNumber(value: number | null, reduced: boolean): number | null {
  const [shown, setShown] = useState(value);
  const fromRef = useRef(value);
  useEffect(() => {
    if (value === null || reduced || fromRef.current === null) {
      fromRef.current = value;
      setShown(value);
      return;
    }
    const from = fromRef.current;
    const start = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / 600);
      const eased = 1 - Math.pow(1 - t, 3);
      setShown(Math.round(from + (value - from) * eased));
      if (t < 1) raf = requestAnimationFrame(tick);
      else fromRef.current = value;
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      fromRef.current = value;
    };
  }, [value, reduced]);
  return shown;
}

export default function StoreInterview(props: Props) {
  const {
    state,
    estimate,
    plans,
    recommendedId,
    contact,
    setContact,
    submitting,
    submitError,
    submittedRef,
  } = props;
  const reduced = usePrefersReducedMotion();
  const coarse = useCoarsePointer();
  const [screen, setScreen] = useState<InterviewScreen>(() => (submittedRef ? "done" : "welcome"));
  const [direction, setDirection] = useState<"forward" | "back">("forward");
  const [picked, setPicked] = useState<Set<PickedQuestion>>(() => readInterviewPicked() ?? new Set());
  const returning = useMemo(() => readInterviewPicked() !== null, []);
  const [interacted, setInteracted] = useState(false);
  const [hinting, setHinting] = useState(false);
  const [flashKey, setFlashKey] = useState<string | null>(null);
  const [showBlocker, setShowBlocker] = useState(false);
  const advanceTimer = useRef<number | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const touchStart = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => writeInterviewPicked(picked), [picked]);
  useEffect(() => {
    if (submittedRef) setScreen("done");
  }, [submittedRef]);

  const markPicked = useCallback((id: PickedQuestion) => {
    setPicked((prev) => (prev.has(id) ? prev : new Set(prev).add(id)));
  }, []);

  const firstName = firstNameOf(contact.fullName);
  const industry = getStoreIndustry(state.industry);
  const progress = interviewProgress(state, screen);
  const questionId: InterviewQuestionId | null = screen === "welcome" || screen === "done" ? null : screen;
  const blocker = questionId ? interviewBlocker(questionId, state, contact, picked) : null;

  const go = useCallback((to: InterviewScreen, dir: "forward" | "back") => {
    if (advanceTimer.current) window.clearTimeout(advanceTimer.current);
    advanceTimer.current = null;
    setDirection(dir);
    setScreen(to);
    setInteracted(false);
    setHinting(false);
    setFlashKey(null);
    setShowBlocker(false);
  }, []);

  const start = useCallback(() => {
    // A first visit starts with no goals picked, so the visitor chooses their own.
    if (!returning && picked.size === 0) props.onClearGoals();
    go(nextScreen(state, "welcome"), "forward");
  }, [go, picked.size, props, returning, state]);

  const advance = useCallback(() => {
    if (screen === "welcome") {
      start();
      return;
    }
    if (screen === "done" || screen === "review") return;
    if (blocker) {
      setShowBlocker(true);
      setInteracted(true);
      return;
    }
    if (screen === "plan") markPicked("plan");
    go(nextScreen(state, screen), "forward");
  }, [blocker, go, markPicked, screen, start, state]);

  const back = useCallback(() => {
    const prev = previousScreen(state, screen);
    if (prev) go(prev, "back");
  }, [go, screen, state]);

  // The latest answers and screen, read when a delayed auto-advance fires, so the next
  // question follows the answer just given (for example, MDR is skipped on Enterprise).
  const stateRef = useRef(state);
  stateRef.current = state;
  const screenRef = useRef(screen);
  screenRef.current = screen;

  /** A single choice: flash it, then move on, the way Typeform confirms a pick. */
  const pickAndAdvance = useCallback(
    (key: string, apply: () => void) => {
      apply();
      setInteracted(true);
      setHinting(false);
      setShowBlocker(false);
      setFlashKey(key);
      if (advanceTimer.current) window.clearTimeout(advanceTimer.current);
      const from = screen;
      advanceTimer.current = window.setTimeout(
        () => {
          advanceTimer.current = null;
          if (screenRef.current !== from) return;
          go(nextScreen(stateRef.current, from), "forward");
        },
        reduced ? 120 : AUTO_ADVANCE_MS,
      );
    },
    [go, reduced, screen],
  );

  const questionText = useMemo(() => {
    switch (screen) {
      case "welcome":
        return returning ? "Welcome back. Let's finish your IT plan." : "Let's build your IT plan together.";
      case "goals":
        return "What do you want fixed first?";
      case "industry":
        return "What kind of business are you?";
      case "users":
        return "How many people need IT support?";
      case "sites":
        return "How many locations do you work from?";
      case "gcch":
        return "Do your contracts require Microsoft GCC High?";
      case "plan":
        return "Here's the plan we'd recommend.";
      case "mdr":
        return "Add managed detection and response?";
      case "name":
        return "Nice. What's your name?";
      case "company":
        return firstName ? "And your company's name, " + firstName + "?" : "And your company's name?";
      case "email":
        return "Where should we send your quote?";
      case "phone":
        return "Best number to reach you?";
      case "review":
        return firstName ? "Here's your build, " + firstName + "." : "Here's your build.";
      case "done":
        return "Your build is with Digerati Experts.";
      default:
        return "";
    }
  }, [firstName, returning, screen]);

  const typed = useTypewriter(questionText, reduced);

  // After the question finishes typing, wait a moment; if nothing is touched, show where to tap.
  useEffect(() => {
    if (!typed.done || interacted) return;
    const id = window.setTimeout(() => setHinting(true), HINT_AFTER_MS);
    return () => window.clearTimeout(id);
  }, [typed.done, interacted, screen]);

  // Put focus on the new question so screen readers announce it and Enter works at once.
  useEffect(() => {
    const field = document.querySelector<HTMLElement>("[data-interview-autofocus]");
    if (field && !coarse) field.focus({ preventScroll: true });
    else headingRef.current?.focus({ preventScroll: true });
  }, [screen, coarse]);

  useEffect(() => () => {
    if (advanceTimer.current) window.clearTimeout(advanceTimer.current);
  }, []);

  const choices: Choice[] = useMemo(() => {
    switch (screen) {
      case "goals":
        return STORE_GOALS.map((g) => ({
          key: g.id,
          label: g.title,
          hint: g.subtitle,
          selected: state.goals.includes(g.id),
          onPick: () => props.onToggleGoal(g.id),
        }));
      case "industry":
        return STORE_INDUSTRIES.map((ind) => ({
          key: ind.id,
          label: ind.label,
          hint: ind.tagline,
          image: ind.id === "other" ? undefined : ind.image,
          selected: picked.has("industry") && state.industry === ind.id,
          onPick: () => {
            props.onSelectIndustry(ind.id);
            markPicked("industry");
          },
        }));
      case "sites":
        return SITE_CHOICES.map((c) => ({
          key: "sites-" + c.value,
          label: c.label,
          hint: c.hint || undefined,
          selected: picked.has("sites") && Math.min(state.sites, 4) === c.value,
          onPick: () => {
            props.onSetSites(c.value);
            markPicked("sites");
          },
        }));
      case "gcch":
        return [
          {
            key: "gcch-no",
            label: "No, standard Microsoft 365",
            hint: "Most businesses",
            selected: picked.has("gcch") && !state.gcchEnabled,
            onPick: () => {
              props.onSetGcch(false);
              markPicked("gcch");
            },
          },
          {
            key: "gcch-yes",
            label: "Yes, we need GCC High",
            hint: "Government or defense contract work",
            selected: picked.has("gcch") && state.gcchEnabled,
            onPick: () => {
              props.onSetGcch(true);
              markPicked("gcch");
            },
          },
        ];
      case "plan":
        return plans.map((p) => ({
          key: p.id,
          label: p.label,
          hint: p.summary,
          badge: p.id === recommendedId ? "Recommended" : undefined,
          meta:
            p.userRate !== null && p.siteMinimum !== null
              ? formatPrice(p.userRate) + "/user est. · " + formatPrice(p.siteMinimum) + "/site min"
              : "Estimate after review",
          selected: state.planId === p.id,
          onPick: () => {
            props.onSelectPlan(p.id, p.id !== recommendedId);
            markPicked("plan");
          },
        }));
      case "mdr":
        return [
          {
            key: "mdr-yes",
            label: "Yes, add MDR",
            hint: "Paid add-on, estimate after review",
            selected: picked.has("mdr") && state.mdrAddon,
            onPick: () => {
              props.onSetMdr(true);
              markPicked("mdr");
            },
          },
          {
            key: "mdr-no",
            label: "Not now",
            hint: "You can add it later",
            selected: picked.has("mdr") && !state.mdrAddon,
            onPick: () => {
              props.onSetMdr(false);
              markPicked("mdr");
            },
          },
        ];
      default:
        return [];
    }
  }, [markPicked, picked, plans, props, recommendedId, screen, state]);

  const isMulti = screen === "goals";
  const autoAdvances = screen === "industry" || screen === "sites" || screen === "gcch" || screen === "mdr";

  const pickChoice = useCallback(
    (c: Choice) => {
      if (!typed.done) typed.finish();
      if (autoAdvances) {
        pickAndAdvance(c.key, c.onPick);
        return;
      }
      c.onPick();
      setInteracted(true);
      setHinting(false);
      setShowBlocker(false);
      setFlashKey(c.key);
      window.setTimeout(() => setFlashKey((k) => (k === c.key ? null : k)), 360);
    },
    [autoAdvances, pickAndAdvance, typed],
  );

  // Keyboard: Enter moves on; letters or numbers pick a choice; arrows step back and forth.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      const typing =
        !!target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable);
      if (e.key === "Enter" && !typing) {
        if (screen === "review" || screen === "done") return;
        if (target && (target.tagName === "BUTTON" || target.tagName === "A") && screen !== "welcome") {
          // A focused choice button handles its own Enter; the OK button too.
          if (target.dataset.interviewChoice !== undefined || target.dataset.interviewOk !== undefined) return;
        }
        e.preventDefault();
        if (!typed.done) typed.finish();
        advance();
        return;
      }
      if (typing) return;
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        back();
        return;
      }
      if (e.key === "ArrowRight" && screen !== "review" && screen !== "done") {
        e.preventDefault();
        advance();
        return;
      }
      if (choices.length > 0) {
        const i = choiceIndexForKey(e.key, choices.length);
        if (i >= 0) {
          e.preventDefault();
          pickChoice(choices[i]);
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [advance, back, choices, pickChoice, screen, typed]);

  // Phones: swipe left for the next question, right to go back.
  const onTouchStart = (e: TouchEvent) => {
    const t = e.touches[0];
    touchStart.current = t ? { x: t.clientX, y: t.clientY } : null;
  };
  const onTouchEnd = (e: TouchEvent) => {
    const s = touchStart.current;
    touchStart.current = null;
    const t = e.changedTouches[0];
    if (!s || !t) return;
    const dx = t.clientX - s.x;
    const dy = t.clientY - s.y;
    if (Math.abs(dx) < 70 || Math.abs(dx) < Math.abs(dy) * 1.4) return;
    if (dx < 0 && screen !== "review" && screen !== "done") advance();
    else if (dx > 0) back();
  };

  const rolling = useRollingNumber(estimate.monthlyEstimate, reduced);
  const showEstimate = screen !== "welcome" && screen !== "goals" && screen !== "industry";

  const dex: { state: DexState; mode: DexMode } = (() => {
    if (screen === "done") return { state: "idle", mode: "done" };
    if (!typed.done) return { state: "speaking", mode: "normal" };
    if (submitting) return { state: "thinking", mode: "focused" };
    if (screen === "review") return { state: "idle", mode: "reassuring" };
    if (showBlocker) return { state: "idle", mode: "concerned" };
    if (flashKey) return { state: "idle", mode: "alert" };
    if (screen === "name" || screen === "company" || screen === "email" || screen === "phone")
      return { state: "listening", mode: "focused" };
    return { state: "idle", mode: "curious" };
  })();

  const okHint = coarse ? null : "press Enter ↵";
  const reveal = typed.done ? " is-revealed" : "";
  const animClass = reduced ? "" : direction === "forward" ? " enter-forward" : " enter-back";

  const textField = (
    field: "fullName" | "company" | "email" | "phone",
    opts: { type: string; autoComplete: string; placeholder: string; inputMode?: "email" | "tel" | "text" },
  ) => (
    <form
      noValidate
      className={"dei-field" + reveal}
      onSubmit={(e: FormEvent) => {
        e.preventDefault();
        advance();
      }}
    >
      <input
        data-interview-autofocus
        className="dei-input"
        type={opts.type}
        inputMode={opts.inputMode}
        autoComplete={opts.autoComplete}
        placeholder={opts.placeholder}
        aria-labelledby="dei-question"
        aria-describedby={showBlocker && blocker ? "dei-blocker" : undefined}
        aria-invalid={showBlocker && !!blocker}
        value={contact[field]}
        onChange={(e) => {
          const v = e.target.value;
          setContact((c) => ({ ...c, [field]: v }));
          setInteracted(true);
          setHinting(false);
          setShowBlocker(false);
        }}
      />
      <span className={"dei-input-line" + (hinting ? " is-hinting" : "")} aria-hidden="true" />
      {hinting && !contact[field] && (
        <span className="dei-type-hint" aria-hidden="true">
          {coarse ? "Tap here and type" : "Start typing"}
        </span>
      )}
    </form>
  );

  const okRow = (label = "OK") => (
    <div className={"dei-ok-row" + reveal}>
      <button
        type="button"
        data-interview-ok
        className={"dei-ok" + (!blocker ? " is-ready" : "") + (!blocker && hinting ? " is-hinting" : "")}
        onClick={advance}
      >
        {label} <span aria-hidden="true">✓</span>
      </button>
      {okHint && <span className="dei-ok-hint">{okHint}</span>}
      {showBlocker && blocker && (
        <span id="dei-blocker" className="dei-blocker" role="alert">
          {blocker}
        </span>
      )}
    </div>
  );

  const renderChoices = () => (
    <div
      className={
        "dei-choices" +
        reveal +
        (screen === "industry" ? " is-grid" : "") +
        (screen === "plan" ? " is-plans" : "") +
        (hinting ? " is-hinting" : "")
      }
      role={isMulti ? "group" : "radiogroup"}
      aria-labelledby="dei-question"
    >
      {choices.map((c, i) => (
        <button
          key={c.key}
          type="button"
          data-interview-choice
          role={isMulti ? "checkbox" : "radio"}
          aria-checked={c.selected}
          className={
            "dei-choice" +
            (c.selected ? " is-selected" : "") +
            (flashKey === c.key ? " is-flash" : "") +
            (c.badge ? " is-recommended" : "") +
            (c.image ? " has-image" : "")
          }
          style={{ ["--i" as string]: i }}
          onClick={() => pickChoice(c)}
        >
          {c.image && (
            <span className="dei-choice-thumb" aria-hidden="true">
              <img src={c.image} alt="" loading="lazy" />
            </span>
          )}
          {!coarse && (
            <span className="dei-key" aria-hidden="true">
              {choiceKeyLabel(i)}
            </span>
          )}
          <span className="dei-choice-text">
            <span className="dei-choice-label">
              {c.label}
              {c.badge && <span className="dei-badge">{c.badge}</span>}
            </span>
            {c.meta && <span className="dei-choice-meta">{c.meta}</span>}
            {c.hint && <span className="dei-choice-hint">{c.hint}</span>}
          </span>
          <span className="dei-check" aria-hidden="true">
            {c.selected ? "✓" : ""}
          </span>
          {i === 0 && hinting && !c.selected && (
            <span className="dei-tap-hint" aria-hidden="true">
              {coarse ? "Tap to choose" : "Click, or press A"}
            </span>
          )}
        </button>
      ))}
    </div>
  );

  const body = (() => {
    switch (screen) {
      case "welcome":
        return (
          <>
            <p className={"dei-sub" + reveal}>
              A few quick questions, about a minute. Your estimate builds as you answer, and nothing is billed.
            </p>
            <div className={"dei-ok-row" + reveal}>
              <button
                type="button"
                className={"dei-start" + (hinting ? " is-hinting" : "")}
                onClick={start}
                data-testid="store-interview-start"
              >
                {returning ? "Continue" : "Start"} <span aria-hidden="true">→</span>
              </button>
              {!coarse && <span className="dei-ok-hint">press Enter ↵</span>}
            </div>
            <p className={"dei-browse" + reveal}>
              Just browsing?{" "}
              <button type="button" onClick={() => props.onBrowse("services")}>
                See services
              </button>{" "}
              or{" "}
              <button type="button" onClick={() => props.onBrowse("kits")}>
                kits &amp; gear
              </button>
            </p>
          </>
        );
      case "goals":
        return (
          <>
            <p className={"dei-sub" + reveal}>Choose as many as you like.</p>
            {renderChoices()}
            {okRow()}
          </>
        );
      case "industry":
        return (
          <>
            <p className={"dei-sub" + reveal}>Every sector carries different uptime, privacy, and compliance expectations.</p>
            {renderChoices()}
          </>
        );
      case "users":
        return (
          <>
            <p className={"dei-sub" + reveal}>Count everyone who uses a computer, email, or a phone for work.</p>
            <div className={"dei-count" + reveal}>
              <button
                type="button"
                className="dei-count-btn"
                aria-label="One fewer person"
                onClick={() => {
                  props.onSetUsers(state.users - 1);
                  setInteracted(true);
                }}
              >
                −
              </button>
              <label className="dei-count-value">
                <span className="sr-only">Number of people</span>
                <input
                  data-interview-autofocus
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={500}
                  value={state.users}
                  aria-labelledby="dei-question"
                  onChange={(e) => {
                    props.onSetUsers(clampUsers(Number(e.target.value)));
                    setInteracted(true);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      advance();
                    }
                  }}
                />
                <span className="dei-count-unit">{state.users === 1 ? "person" : "people"}</span>
              </label>
              <button
                type="button"
                className={"dei-count-btn" + (hinting ? " is-hinting" : "")}
                aria-label="One more person"
                onClick={() => {
                  props.onSetUsers(state.users + 1);
                  setInteracted(true);
                }}
              >
                +
              </button>
            </div>
            <div className={"dei-chips" + reveal} role="group" aria-label="Quick team sizes">
              {TEAM_SIZE_CHIPS.map((chip, i) => (
                <button
                  key={chip.label}
                  type="button"
                  className={"dei-chip" + (state.users === chip.value ? " is-selected" : "")}
                  style={{ ["--i" as string]: i }}
                  onClick={() => {
                    props.onSetUsers(chip.value);
                    setInteracted(true);
                  }}
                >
                  {chip.label}
                </button>
              ))}
            </div>
            {okRow()}
          </>
        );
      case "sites":
        return (
          <>
            <p className={"dei-sub" + reveal}>Offices, clinics, or branches. Home offices don't count.</p>
            {renderChoices()}
          </>
        );
      case "gcch":
        return (
          <>
            <p className={"dei-sub" + reveal}>
              Only some government and defense work needs it. Not sure? Choose No and we'll check with you.
            </p>
            {renderChoices()}
          </>
        );
      case "plan":
        return (
          <>
            <p className={"dei-sub" + reveal}>
              {recommendationReason({
                users: state.users,
                sites: state.sites,
                regulated: industry.regulated,
                wantsCompliance: state.goals.includes("compliance"),
              })}{" "}
              Pick another if it fits better.
            </p>
            {renderChoices()}
            {okRow("Continue")}
          </>
        );
      case "mdr":
        return (
          <>
            <p className={"dei-sub" + reveal}>
              24/7 MDR is available as a paid add-on on {estimate.plan.label}.
            </p>
            {renderChoices()}
          </>
        );
      case "name":
        return (
          <>
            <p className={"dei-sub" + reveal}>So we know who to send your quote to.</p>
            {textField("fullName", { type: "text", autoComplete: "name", placeholder: "Jordan Rivera" })}
            {okRow()}
          </>
        );
      case "company":
        return (
          <>
            {textField("company", { type: "text", autoComplete: "organization", placeholder: "Desert Peak Law PLLC" })}
            {okRow()}
          </>
        );
      case "email":
        return (
          <>
            <p className={"dei-sub" + reveal}>Your work email works best.</p>
            {textField("email", {
              type: "email",
              autoComplete: "email",
              inputMode: "email",
              placeholder: "jordan@yourcompany.com",
            })}
            {okRow()}
          </>
        );
      case "phone":
        return (
          <>
            <p className={"dei-sub" + reveal}>Digerati Experts calls to confirm your scope before anything is final.</p>
            {textField("phone", { type: "tel", autoComplete: "tel", inputMode: "tel", placeholder: "(480) 555-0199" })}
            {okRow()}
          </>
        );
      case "review":
        return renderReview();
      case "done":
        return renderDone();
      default:
        return null;
    }
  })();

  function renderReview() {
    const goalLabels = STORE_GOALS.filter((g) => state.goals.includes(g.id)).map((g) => g.title);
    const blocked = blocker === "blocked-state";
    const rows: [string, string, InterviewScreen][] = [
      ["Plan", estimate.plan.label + (state.gcchEnabled ? " · GCC High" : ""), "plan"],
      ["Team", estimate.users + (estimate.users === 1 ? " person" : " people"), "users"],
      ["Locations", String(estimate.sites), "sites"],
      ["Industry", industry.label, "industry"],
      ["Goals", goalLabels.length > 0 ? goalLabels.join(", ") : "General managed IT", "goals"],
      [
        "MDR",
        estimate.mdrIncluded ? "Included" : estimate.mdrAddonSelected ? "Added, estimate after review" : "Not added",
        estimate.mdrIncluded ? "plan" : "mdr",
      ],
    ];
    return (
      <form
        className={"dei-review" + reveal}
        onSubmit={(e) => {
          e.preventDefault();
          if (blocked) return;
          props.onSubmit();
        }}
      >
        <div className="dei-summary">
          <div className="dei-summary-total">
            <span>Monthly estimate</span>
            <strong>{estimate.monthlyEstimate !== null ? formatPrice(estimate.monthlyEstimate) + "/mo est." : "Estimate after review"}</strong>
            {estimate.annualEstimate !== null && <em>{formatPrice(estimate.annualEstimate)}/yr est.</em>}
          </div>
          <dl className="dei-summary-rows">
            {rows.map(([k, v, target]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>
                  {v}
                  <button type="button" className="dei-edit" onClick={() => go(target, "back")} aria-label={"Change " + k}>
                    Change
                  </button>
                </dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="dei-review-fields">
          <label className="dei-small-field">
            <span>Which state is your business in?</span>
            <select
              value={contact.serviceState}
              autoComplete="address-level1"
              onChange={(e) => setContact((c) => ({ ...c, serviceState: e.target.value }))}
            >
              {STORE_STATE_OPTIONS.map((opt) => (
                <option key={opt.code} value={opt.code}>
                  {opt.name}
                </option>
              ))}
            </select>
          </label>
          <label className="dei-small-field">
            <span>Anything else we should know? (optional)</span>
            <input
              type="text"
              placeholder="e.g., Target start next month, 2 new hires joining"
              value={contact.notes}
              onChange={(e) => setContact((c) => ({ ...c, notes: e.target.value }))}
            />
          </label>
        </div>

        {blocked && <p className="dei-warn">{STORE_STATE_BLOCKLIST_NOTICE}</p>}
        {props.turnstile}
        {submitError && (
          <p className="dei-warn" role="alert">
            {submitError}
          </p>
        )}

        <div className="dei-ok-row is-revealed">
          <button type="submit" className="dei-send is-ready" disabled={submitting || blocked}>
            {submitting ? "Sending…" : "Send my quote request"} <span aria-hidden="true">→</span>
          </button>
        </div>
        <p className="dei-fine">
          No card required and nothing is billed today. Digerati Experts reviews your environment and confirms final pricing first.
        </p>
        <p className="dei-browse is-revealed">
          <button type="button" onClick={() => props.onOpenBuilder(3)}>
            Fine-tune every detail
          </button>{" "}
          ·{" "}
          <button type="button" onClick={() => props.onBrowse("kits")}>
            Add ready-to-work kits
          </button>
        </p>
      </form>
    );
  }

  function renderDone() {
    return (
      <div className={"dei-done" + reveal}>
        <p className="dei-sub is-revealed">
          We have received your build and will follow up directly with your confirmed scope and quote.
        </p>
        <div className="dei-summary">
          <div className="dei-summary-total">
            <span>Reference</span>
            <strong>{submittedRef}</strong>
          </div>
          <p className="dei-done-line">
            Your {estimate.plan.label} build for {estimate.users} users and {estimate.sites}{" "}
            {estimate.sites === 1 ? "site" : "sites"} ({industry.label}) has been logged for <strong>{contact.company}</strong>.
            Need to talk right away? Call us at <a href={DE_PHONE_HREF}>{DE_PHONE_DISPLAY}</a>.
          </p>
        </div>
        <p className="dei-browse is-revealed">
          <button type="button" onClick={() => props.onBrowse("kits")}>
            Add kits &amp; gear
          </button>{" "}
          ·{" "}
          <Link href="/">Back to the site</Link> ·{" "}
          <button
            type="button"
            onClick={() => {
              props.onRestart();
              go("welcome", "back");
            }}
          >
            Start a new build
          </button>
        </p>
      </div>
    );
  }

  const counted = questionId && questionId !== "review";

  return (
    <div className="dei" data-screen={screen} data-testid="store-interview">
      <header className="dei-top">
        <Link href="/" className="dei-brand" aria-label="Digerati Experts Home">
          <img src="/de-studio/digerati-wordmark-dark.svg" alt="Digerati Experts" />
          <span className="dei-brand-badge">Store</span>
        </Link>
        <div className="dei-top-right">
          {showEstimate && (
            <div className="dei-estimate" aria-live="polite" data-testid="store-interview-estimate">
              <span className="dei-estimate-label">{estimate.plan.label}</span>
              <strong>
                {rolling !== null ? formatPrice(rolling) + "/mo" : "After review"}
              </strong>
              <span className="dei-estimate-tail">est.</span>
            </div>
          )}
          <button type="button" className="dei-top-link dei-hide-sm" onClick={() => props.onBrowse("services")}>
            Just browse
          </button>
          <Link href="/" className="dei-top-link" aria-label="Exit to the site">
            <span className="dei-hide-sm">Exit</span> ✕
          </Link>
        </div>
        <div
          className="dei-progress"
          role="progressbar"
          aria-label="Interview progress"
          aria-valuemin={0}
          aria-valuemax={progress.total}
          aria-valuenow={progress.index}
        >
          <span style={{ transform: "scaleX(" + progress.ratio + ")" }} />
        </div>
      </header>

      <main
        id={MAIN_CONTENT_FALLBACK_ID}
        className="dei-stage"
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
      >
        <div className="dei-glow" aria-hidden="true" />
        <section key={screen} className={"dei-card" + animClass} aria-live="off">
          <div className="dei-speaker">
            <span className="dei-dex">
              <DexMark size={screen === "welcome" || screen === "done" ? 64 : 40} state={dex.state} mode={dex.mode} />
            </span>
            <span className="dei-qnum">
              {counted ? (
                <>
                  {progress.index} <span aria-hidden="true">→</span>
                  <span className="sr-only"> of {progress.total}</span>
                </>
              ) : screen === "welcome" ? (
                "Dex, from Digerati Experts"
              ) : screen === "review" ? (
                "Last step"
              ) : (
                "All set"
              )}
            </span>
          </div>
          <h1 id="dei-question" className="dei-question" ref={headingRef} tabIndex={-1}>
            <span className="sr-only">{questionText}</span>
            <span aria-hidden="true">
              {typed.shown}
              {!typed.done && <span className="dei-caret" />}
            </span>
          </h1>
          {body}
        </section>
      </main>

      <footer className="dei-foot">
        {screen !== "welcome" && (
          <button type="button" className="dei-nav" onClick={back} aria-label="Previous question">
            <span aria-hidden="true">←</span> <span className="dei-hide-sm">Back</span>
          </button>
        )}
        <span className="dei-foot-hint">
          {!counted ? "" : coarse ? "Swipe to move between questions" : choices.length > 0 ? "← → to move · letters to choose" : "Enter for OK · ← to go back"}
        </span>
        {counted && (
          <span className="dei-foot-count">
            {progress.index} of {progress.total}
          </span>
        )}
      </footer>
    </div>
  );
}
