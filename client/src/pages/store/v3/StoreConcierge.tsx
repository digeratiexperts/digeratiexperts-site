import { useEffect, useMemo, useRef, useState } from "react";
import { formatPrice } from "@/data/pricing";
import {
  calculateStoreEstimate,
  clampUsers,
  getStorePlan,
  recommendedPlanFor,
  syncPlanWithGcch,
  type StoreAppState,
  type StoreGoalId,
} from "./storeAppModel";
import "./storeConcierge.css";

/**
 * Tactile card-stack concierge for the Store v3 review copy (Joseph, Dec 23:
 * Version C card stack as the main flow, with the Version B intent doorway and
 * one-line helper whispers). Five quick questions, then Review & Request Quote.
 */

type Headache = "support" | "security" | "scaling" | "provider";
type SitesBand = "1" | "2-3" | "4+";
type Compliance = "standard" | "regulated" | "gov";
type KitsAnswer = "no" | "yes" | "unsure";

export type ConciergeAnswers = {
  headache: Headache | null;
  users: number | null;
  sites: SitesBand | null;
  compliance: Compliance | null;
  kits: KitsAnswer | null;
};

const EMPTY: ConciergeAnswers = { headache: null, users: null, sites: null, compliance: null, kits: null };
const STORAGE_KEY = "de_store_concierge_v3";

type Option = { id: string; label: string };
type Question = { key: keyof ConciergeAnswers; title: string; whisper: string; options: Option[] };

const QUESTIONS: Question[] = [
  {
    key: "headache",
    title: "What's your biggest IT headache right now?",
    whisper: "Pick the one that slows your team down most.",
    options: [
      { id: "support", label: "Slow support and downtime" },
      { id: "security", label: "Security and compliance gaps" },
      { id: "scaling", label: "Scaling and onboarding" },
      { id: "provider", label: "Replacing our current IT provider" },
    ],
  },
  {
    key: "users",
    title: "How many people are on your team?",
    whisper: "Most 15–30 person teams start with Business.",
    options: [],
  },
  {
    key: "sites",
    title: "How many office locations?",
    whisper: "Each site carries its own monthly minimum.",
    options: [
      { id: "1", label: "1 office" },
      { id: "2-3", label: "2–3 sites" },
      { id: "4+", label: "4+ / hybrid" },
    ],
  },
  {
    key: "compliance",
    title: "Any compliance or 24/7 security requirements?",
    whisper: "We'll match coverage to what you actually need.",
    options: [
      { id: "standard", label: "Standard business baseline" },
      { id: "regulated", label: "HIPAA / SOC 2 / Cyber Insurance" },
      { id: "gov", label: "Government / CMMC / GCC High" },
    ],
  },
  {
    key: "kits",
    title: "Do you need pre-configured hardware or ready-to-work kits?",
    whisper: "Kits arrive configured and ready on day one.",
    options: [
      { id: "no", label: "No, managed IT only" },
      { id: "yes", label: "Yes, add Ready-to-Work Kits" },
      { id: "unsure", label: "Not sure yet — include in review" },
    ],
  },
];

const LETTERS = ["A", "B", "C", "D"];
const PRESETS = [10, 20, 35, 60];
const SITE_COUNT: Record<SitesBand, number> = { "1": 1, "2-3": 2, "4+": 4 };
const HEADACHE_GOAL: Record<Headache, StoreGoalId> = {
  support: "downtime",
  security: "compliance",
  scaling: "onboarding",
  provider: "replace_provider",
};
const HEADACHE_LABEL: Record<Headache, string> = {
  support: "Slow support and downtime",
  security: "Security and compliance gaps",
  scaling: "Scaling and onboarding",
  provider: "Replacing our current IT provider",
};
const KITS_LABEL: Record<KitsAnswer, string> = {
  no: "Managed IT only",
  yes: "Ready-to-Work Kits requested",
  unsure: "Kits: not sure yet, include in review",
};

function readSaved(): ConciergeAnswers {
  if (typeof window === "undefined") return EMPTY;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY;
    const parsed = JSON.parse(raw) as Partial<ConciergeAnswers>;
    return { ...EMPTY, ...parsed };
  } catch {
    return EMPTY;
  }
}

function save(answers: ConciergeAnswers) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(answers));
  } catch {
    // Private mode: the concierge still works for this visit.
  }
}

/** Fold the concierge answers into the live Store state so the rail, review and quote request all match. */
export function applyConciergeToStoreState(state: StoreAppState, a: ConciergeAnswers): StoreAppState {
  let next: StoreAppState = { ...state };
  if (a.users !== null) next.users = clampUsers(a.users);
  if (a.sites !== null) next.sites = SITE_COUNT[a.sites];
  if (a.headache !== null) {
    const goals = new Set<StoreGoalId>([HEADACHE_GOAL[a.headache]]);
    if (a.compliance === "regulated" || a.compliance === "gov") goals.add("compliance");
    next.goals = Array.from(goals);
    // The review lists reasons by id when it does not know them, so the picked headache shows as written.
    const kept = state.reasons.filter((r) => !Object.values(HEADACHE_LABEL).includes(r) && !Object.values(KITS_LABEL).includes(r));
    const added: string[] = [HEADACHE_LABEL[a.headache]];
    if (a.kits === "yes" || a.kits === "unsure") added.push(KITS_LABEL[a.kits]);
    next.reasons = [...kept, ...added];
  }
  if (a.compliance !== null) {
    next = syncPlanWithGcch(next, a.compliance === "gov");
  }
  if (!next.planManuallyPicked) {
    next.planId = recommendedPlanFor({
      users: next.users,
      sites: next.sites,
      industry: next.industry,
      goals: next.goals,
      gcchEnabled: next.gcchEnabled,
    });
  }
  return next;
}

function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReduced(e.matches);
    mq.addEventListener?.("change", onChange);
    return () => mq.removeEventListener?.("change", onChange);
  }, []);
  return reduced;
}

/** Counts smoothly from the previous value to the new one. */
function useTick(target: number, reduced: boolean): number {
  const [n, setN] = useState(target);
  const cur = useRef(target);
  useEffect(() => {
    if (reduced) {
      cur.current = target;
      setN(target);
      return;
    }
    const from = cur.current;
    if (from === target) return;
    const t0 = performance.now();
    let raf = 0;
    const step = (t: number) => {
      const p = Math.min(1, (t - t0) / 550);
      const e = 1 - Math.pow(1 - p, 3);
      const v = Math.round(from + (target - from) * e);
      cur.current = v;
      setN(v);
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, reduced]);
  return n;
}

function Check({ on }: { on: boolean }) {
  return (
    <span className={"de-cc-check" + (on ? " is-on" : "")} aria-hidden="true">
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none">
        <path d="M5 12.5l4.5 4.5L19 7.5" stroke="#0b0b0d" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}

function TapCue({ label }: { label: string }) {
  return (
    <div className="de-cc-tapcue">
      <span className="de-cc-tapdot"><i /></span>
      <span>{label}</span>
      <svg className="de-cc-finger" width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M9 11V5.5a1.5 1.5 0 013 0V11m0-1.5a1.5 1.5 0 013 0V12m0-1a1.5 1.5 0 013 0v4.5a5 5 0 01-5 5h-1a5 5 0 01-4.2-2.3L5.3 14.4a1.5 1.5 0 012.3-1.9L9 14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </div>
  );
}

type Props = {
  state: StoreAppState;
  active: boolean;
  onAnswersChange: (answers: ConciergeAnswers) => void;
  onFinish: () => void;
  onBrowsePlans: () => void;
};

export default function StoreConcierge({ state, active, onAnswersChange, onFinish, onBrowsePlans }: Props) {
  const reduced = useReducedMotion();
  const [answers, setAnswers] = useState<ConciergeAnswers>(() => readSaved());
  // Every fresh visit opens on the intent doorway.
  const [view, setView] = useState<"door" | "flow">("door");
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState<"fwd" | "back">("fwd");
  const [pending, setPending] = useState<string | null>(null);
  const [touched, setTouched] = useState(false);
  const [slider, setSlider] = useState<number | null>(null);
  const [burst, setBurst] = useState(0);
  const [idle, setIdle] = useState(false);
  const timer = useRef<number | null>(null);

  useEffect(() => () => { if (timer.current) window.clearTimeout(timer.current); }, []);

  useEffect(() => {
    save(answers);
    onAnswersChange(answers);
  }, [answers, onAnswersChange]);

  // Subtle pulsing tap cue when the visitor pauses.
  useEffect(() => {
    setIdle(false);
    if (!active || pending) return;
    const t = window.setTimeout(() => setIdle(true), 3200);
    return () => window.clearTimeout(t);
  }, [active, view, step, pending, answers]);

  const q = QUESTIONS[step];
  const projected = useMemo(() => applyConciergeToStoreState(state, answers), [state, answers]);
  const unlocked = answers.users !== null;
  const estimate = calculateStoreEstimate(projected);
  const monthly = estimate.monthlyEstimate;
  const tick = useTick(monthly ?? 0, reduced);

  const previewUsers = slider ?? answers.users;
  const previewState = useMemo(
    () => (previewUsers ? applyConciergeToStoreState(state, { ...answers, users: previewUsers }) : null),
    [state, answers, previewUsers],
  );
  const previewEstimate = previewState ? calculateStoreEstimate(previewState) : null;
  const previewTick = useTick(previewEstimate?.monthlyEstimate ?? 0, reduced);

  const go = (next: number, d: "fwd" | "back") => {
    setDir(d);
    setPending(null);
    if (next >= QUESTIONS.length) {
      onFinish();
      setStep(QUESTIONS.length - 1);
      return;
    }
    setStep(Math.max(0, next));
  };

  const choose = (key: keyof ConciergeAnswers, id: string) => {
    if (pending) return;
    setTouched(true);
    setPending(id);
    setBurst((b) => b + 1);
    setAnswers((p) => ({ ...p, [key]: id }));
    timer.current = window.setTimeout(() => go(step + 1, "fwd"), reduced ? 80 : 520);
  };

  const pickUsers = (n: number, advance: boolean) => {
    setTouched(true);
    const v = clampUsers(n);
    setSlider(v);
    setAnswers((p) => ({ ...p, users: v }));
    if (advance && !pending) {
      setPending(String(v));
      setBurst((b) => b + 1);
      timer.current = window.setTimeout(() => go(step + 1, "fwd"), reduced ? 80 : 520);
    }
  };

  const confirmUsers = () => {
    const n = slider ?? answers.users;
    if (!n || pending) return;
    setAnswers((p) => ({ ...p, users: n }));
    setPending(String(n));
    setBurst((b) => b + 1);
    timer.current = window.setTimeout(() => go(step + 1, "fwd"), reduced ? 80 : 520);
  };

  const back = () => {
    if (timer.current) window.clearTimeout(timer.current);
    setPending(null);
    if (view === "flow" && step === 0) {
      setView("door");
      return;
    }
    if (step > 0) {
      setDir("back");
      setStep(step - 1);
    }
  };

  const startFlow = () => {
    const firstOpen = QUESTIONS.findIndex((qq) => answers[qq.key] === null);
    setDir("fwd");
    setPending(null);
    setStep(firstOpen < 0 ? 0 : firstOpen);
    setView("flow");
  };

  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT")) return;
      if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
      if (view !== "flow") return;
      if (q.key === "users") {
        if (e.key === "Enter") {
          e.preventDefault();
          confirmUsers();
        }
        const idx = ["1", "2", "3", "4"].indexOf(e.key);
        if (idx >= 0) pickUsers(PRESETS[idx], true);
        return;
      }
      const li = LETTERS.map((l) => l.toLowerCase()).indexOf(e.key.toLowerCase());
      if (li >= 0 && li < q.options.length) choose(q.key, q.options[li].id);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, view, step, pending, slider, answers]);

  const selectedId = (key: keyof ConciergeAnswers): string | null => {
    const v = answers[key];
    return v === null ? null : String(v);
  };

  const hintFirst = step === 0 && (!touched || idle) && !pending;
  const planName = getStorePlan(projected.planId).label;
  const gcchQuote = projected.gcchEnabled || monthly === null;

  const pill = (
    <div className={"de-cc-estpill" + (unlocked ? " on" : "")} data-testid="concierge-estimate-pill" aria-live="polite">
      {unlocked ? (
        <>
          <small>EST.</small>
          <b>{gcchQuote ? "After review" : formatPrice(tick) + "/mo"}</b>
        </>
      ) : (
        <>
          <span className="de-cc-lockdot" />
          <span>Estimate unlocks at Q2</span>
        </>
      )}
    </div>
  );

  return (
    <div className="de-cc" data-testid="store-concierge" data-view={view}>
      {view === "door" && (
        <div className="de-cc-door" data-testid="concierge-door">
          <div className="de-cc-orb" aria-hidden="true" />
          <div className="de-cc-kicker">DIGERATI EXPERTS STORE</div>
          <h1 className="de-cc-door-title">What would you like to do?</h1>
          <p className="de-cc-door-sub">Tap a path to begin.</p>
          <button type="button" className="de-cc-path is-primary" onClick={startFlow} data-testid="door-build-plan">
            <span className="de-cc-hint-ring is-door" aria-hidden="true" />
            <span className="de-cc-path-k">60 SEC</span>
            <span className="de-cc-path-t">Build My IT Plan</span>
            <span className="de-cc-path-s">5 quick taps · Live estimate</span>
            <span className="de-cc-path-arrow" aria-hidden="true">→</span>
          </button>
          <button type="button" className="de-cc-path" onClick={onBrowsePlans} data-testid="door-browse-plans">
            <span className="de-cc-path-t">Browse Plans &amp; Kits</span>
            <span className="de-cc-path-s">Compare Office, Business, and Enterprise</span>
            <span className="de-cc-path-arrow is-dim" aria-hidden="true">→</span>
          </button>
          <TapCue label="Tap a path" />
        </div>
      )}

      {view === "flow" && (
        <div className="de-cc-flow">
          <div className="de-cc-top">
            <button type="button" className="de-cc-back" onClick={back} data-testid="concierge-back">← Back</button>
            <div className="de-cc-dots" aria-label={"Question " + (step + 1) + " of " + QUESTIONS.length}>
              {QUESTIONS.map((qq, i) => {
                const done = i < step || (i === step && pending !== null);
                return (
                  <span key={qq.key} className={"de-cc-dot" + (done ? " done" : i === step ? " now" : "")} aria-current={i === step ? "step" : undefined}>
                    {done ? "✓" : i + 1}
                  </span>
                );
              })}
            </div>
            {pill}
          </div>

          <div className="de-cc-stage">
            <div className="de-cc-stack">
              {step < QUESTIONS.length - 2 && <div className="de-cc-stackcard s2" aria-hidden="true" />}
              {step < QUESTIONS.length - 1 && <div className="de-cc-stackcard s1" aria-hidden="true" />}
              <div
                key={step}
                className={"de-cc-qcard" + (dir === "back" ? " back" : "") + (pending ? " lift" : "")}
                data-testid={"concierge-q" + (step + 1)}
              >
                <div className="de-cc-step">
                  <span>{step + 1}</span>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <path d="M5 12h14M13 6l6 6-6 6" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  <span className="de-cc-step-of">of {QUESTIONS.length}</span>
                </div>
                <h1 className="de-cc-title">{q.title}</h1>
                <p className="de-cc-whisper">
                  <span className="de-cc-whisper-dot" aria-hidden="true" />
                  {q.key === "users" && previewUsers && previewState
                    ? "For " + previewUsers + " people, " + getStorePlan(previewState.planId).label + " is a common fit."
                    : q.whisper}
                </p>

                {q.key !== "users" && (
                  <div className="de-cc-opts">
                    {q.options.map((o, i) => {
                      const sel = pending === o.id || (pending === null && selectedId(q.key) === o.id);
                      return (
                        <button
                          key={o.id}
                          type="button"
                          className={"de-cc-opt" + (sel ? " is-sel" : "")}
                          onClick={() => choose(q.key, o.id)}
                          aria-pressed={sel}
                          data-testid={"concierge-opt-" + o.id}
                        >
                          {hintFirst && i === 0 && <span className="de-cc-hint-ring" aria-hidden="true" />}
                          {idle && i === 0 && !hintFirst && !pending && <span className="de-cc-hint-ring is-soft" aria-hidden="true" />}
                          <span className="de-cc-key">{LETTERS[i]}</span>
                          <span className="de-cc-opt-label">{o.label}</span>
                          <Check on={sel} />
                        </button>
                      );
                    })}
                  </div>
                )}

                {q.key === "users" && (
                  <div>
                    <div className="de-cc-pills">
                      {PRESETS.map((n) => {
                        const sel = previewUsers === n || (n === 60 && (previewUsers ?? 0) > 60);
                        return (
                          <button
                            key={n}
                            type="button"
                            className={"de-cc-pill" + (sel ? " is-sel" : "")}
                            onClick={() => pickUsers(n, true)}
                            data-testid={"concierge-users-" + n}
                          >
                            {n === 60 ? "60+" : n}
                          </button>
                        );
                      })}
                    </div>
                    <div className="de-cc-slider">
                      <div className="de-cc-count">
                        <b style={previewUsers ? undefined : { opacity: 0.6, fontSize: 20 }}>{previewUsers ?? "Pick a size"}</b>
                        <span>people · slide to fine-tune</span>
                      </div>
                      <input
                        type="range"
                        min={1}
                        max={150}
                        step={1}
                        value={previewUsers ?? 15}
                        aria-label="Team size"
                        onChange={(e) => pickUsers(Number(e.target.value), false)}
                      />
                    </div>
                    {previewUsers ? (
                      <div className="de-cc-live">
                        <div>
                          <small>LIVE MONTHLY ESTIMATE · {getStorePlan(previewState?.planId ?? projected.planId).label.replace("ProActive ", "").toUpperCase()}</small>
                          <b>{previewEstimate?.monthlyEstimate != null ? formatPrice(previewTick) + "/mo est." : "Estimate after review"}</b>
                        </div>
                        <span className="de-cc-live-note">Estimate only</span>
                      </div>
                    ) : null}
                    {previewUsers && pending === null ? (
                      <button type="button" className="de-cc-ok" onClick={confirmUsers} data-testid="concierge-users-ok">
                        OK <span aria-hidden="true">✓</span>
                      </button>
                    ) : null}
                  </div>
                )}

                {pending && (
                  <div key={burst} className="de-cc-burst" aria-hidden="true">
                    <span className="de-cc-burst-core">
                      <svg width="30" height="30" viewBox="0 0 24 24" fill="none">
                        <path d="M5 12.5l4.5 4.5L19 7.5" stroke="#0b0b0d" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </span>
                    {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
                      <i key={i} style={{ transform: "rotate(" + i * 45 + "deg)" }} />
                    ))}
                  </div>
                )}

                {step === 0 && !touched && <TapCue label="Tap an option" />}
              </div>
            </div>
          </div>
          <p className="de-cc-foot">
            {unlocked && !gcchQuote ? planName + " · " : ""}Estimates only. Digerati Experts confirms final pricing before anything is billed.
          </p>
        </div>
      )}
    </div>
  );
}
