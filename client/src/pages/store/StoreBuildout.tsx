import { useEffect, useMemo, useRef, useState, type ReactNode, type Ref } from "react";
import { useLocation } from "wouter";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, Check, ChevronUp, Minus, Phone, Plus, RotateCcw, Repeat, X } from "lucide-react";
import { QuestionCard } from "@/components/question/QuestionCard";
import { PhoneLink } from "@/components/PhoneLink";
import { useSEO } from "@/hooks/useSEO";
import { useAnnouncer } from "@/components/AccessibleAnnouncer";
import { DE_LOGO_REVERSE } from "@/lib/brandAssets";
import { PRIMARY_PHONE } from "@/data/companyContact";
import { PRICING_SCOPE_NOTE } from "@/data/pricing";
import { SOLUTION_REQUEST_PATH } from "@/lib/businessNeeds";
import { hubCatalogWanted, loadHubCatalog, payableGuideLines } from "@/lib/guideCatalog";
import { storeGuidePayEnabled } from "@/lib/storeGuideFlag";
import { writeStoreCart } from "@/lib/storeCart";
import { FAMILY_IDS, readSolutionDraft, upsertNeed, writeSolutionDraft, type SolutionDraftNeed } from "@/lib/solutionDraft";
import {
  ACKNOWLEDGEMENTS_VERSION,
  acknowledgementsFor,
  cartFamilies,
  cartTotals,
  clampQty,
  catalogItem,
  formatMoney,
  guideEnvironmentPatch,
  lineTotal,
  recommendedGuideTier,
  tierCostLabel,
  tierLabel,
  visibleGuideTiers,
  writeGuideHandoff,
  type AcknowledgementId,
  type GuideCart,
  type GuideCounts,
  type GuideLine,
  type GuideTier,
} from "@/lib/storeGuide";
import {
  BUILD_NONE,
  COVERAGE_AREAS,
  COVERAGE_NOTE,
  ESTIMATE_NOTE,
  NOT_SURE_NOTE,
  STAGES,
  SWAPS,
  answerBuild,
  answerIntro,
  applyBuildEdits,
  assumptionNotes,
  buildCart,
  buildCounts,
  buildHandoffNotes,
  buildPath,
  buildSelected,
  buildSummary,
  buildTitle,
  canSeeBuild,
  clearBuildState,
  confirmBuildCounts,
  coverageFor,
  emptyBuildState,
  fineTuneOrder,
  firstOpenCore,
  getBuildQuestion,
  introProblem,
  isBuildQuestion,
  markRevealSeen,
  nextCoreStep,
  nextFineStep,
  questionsLeft,
  questionsLeftLabel,
  readBuildState,
  revealSeen,
  stageFor,
  suggestionsFor,
  toGuideAnswers,
  whyFor,
  writeBuildState,
  type BuildAnswers,
  type BuildQuestionId,
  type BuildState,
  type BuildStep,
  type Suggestion,
} from "@/lib/storeBuildout";

/*
 * /store/build: the store as a short conversation (behind VITE_STORE_BUILDOUT).
 *
 * One question per screen, a build that takes shape beside it (a bottom bar
 * on phones), an honest short reveal, then a build the buyer edits. Every
 * question has "Not sure" and "Skip to cart". Saved on this device after
 * every answer. Nothing is charged here: the build ends in the same solution
 * request as the rest of the store, after the acknowledgements.
 */

const ACCENT = "249 115 22";
const CANVAS_BOTTOM_CLEARANCE = "var(--de-unified-bar-h) - var(--de-sticky-cta-h) - var(--de-cookie-h) - var(--de-chrome-inset)";
const PAY_ENABLED = storeGuidePayEnabled(import.meta.env);
const HUB_CATALOG = hubCatalogWanted(import.meta.env);
const STORE_PAY_PATH = "/store/pay";
const CADENCE_LABEL = { monthly: "/ mo", yearly: "/ yr", one_time: "one-time" } as const;
const REVEAL_STEPS = ["Matching your answers to DE services", "Checking compliance needs", "Estimating monthly cost"];
const REVEAL_STEP_MS = 650;

const focusRing = "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ec4899]";
const textLink = `inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-sm font-medium text-white/65 hover:text-white disabled:cursor-not-allowed disabled:opacity-40 ${focusRing}`;
const primaryButton = `min-h-[48px] rounded-xl bg-white px-7 text-base font-semibold text-[#141218] hover:bg-white/90 disabled:cursor-not-allowed disabled:opacity-40 ${focusRing}`;
const secondaryButton = `min-h-[48px] rounded-xl border border-white/20 px-6 text-base font-semibold text-white hover:bg-white/[0.07] ${focusRing}`;

function linePrice(line: GuideLine): ReactNode {
  if (line.unitPrice === null) return <span className="font-normal text-white/60">{line.costLabel}</span>;
  if (line.unitPrice === 0) return "Included";
  return `${formatMoney(lineTotal(line))} ${CADENCE_LABEL[line.cadence]}`;
}

export default function StoreBuildout() {
  useSEO({
    title: "Build your IT plan | Digerati Experts",
    description: "Answer a few short questions and watch your DE build take shape, with estimates you can change. Nothing is charged here.",
    canonical: "/store/build",
    noIndex: true,
  });

  const [, navigate] = useLocation();
  const { announce } = useAnnouncer();
  const reduceMotion = useReducedMotion();
  const saved = useMemo(() => readBuildState(), []);
  const [state, setState] = useState<BuildState>(() => saved ?? emptyBuildState());
  const [welcomeBack, setWelcomeBack] = useState(() => Boolean(saved && saved.step !== "intro" && saved.step !== "done"));
  const [direction, setDirection] = useState<1 | -1>(1);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [undo, setUndo] = useState<{ label: string; restore: BuildState } | null>(null);
  const [catalogRevision, setCatalogRevision] = useState(0);
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (!HUB_CATALOG) return;
    let live = true;
    void loadHubCatalog().then((applied) => {
      if (live && applied) setCatalogRevision((n) => n + 1);
    });
    return () => {
      live = false;
    };
  }, []);

  useEffect(() => {
    const canvas = document.getElementById("app-canvas");
    if (!canvas) return;
    const previous = canvas.style.backgroundColor;
    canvas.style.backgroundColor = "#0b0a0f";
    return () => {
      canvas.style.backgroundColor = previous;
    };
  }, []);

  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
    setSheetOpen(false);
  }, [state.step]);

  const save = (next: BuildState) => setState(writeBuildState(next));
  const go = (step: BuildStep, from: BuildState = state) => {
    setDirection(1);
    setWelcomeBack(false);
    save({ ...from, step, history: [...from.history, from.step] });
  };
  const back = () => {
    const history = [...state.history];
    const previous = history.pop();
    if (!previous) return;
    setDirection(-1);
    save({ ...state, step: previous === "reveal" ? "build" : previous, history });
  };
  const toBuild = (from: BuildState = state) => go(revealSeen() || reduceMotion ? "build" : "reveal", from);
  const startOver = () => {
    clearBuildState();
    setDirection(-1);
    setState(emptyBuildState());
    setWelcomeBack(false);
    announce("Started over");
  };

  /* ------------------------------- the build ------------------------------ */
  // catalogRevision: re-price when the Hub catalog arrives.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const cart = useMemo(() => buildCart(state.answers, state.added, state.edits.tier), [state.answers, state.added, state.edits.tier, catalogRevision]);
  const lines = useMemo(() => applyBuildEdits(cart, state.edits), [cart, state.edits]);
  const totals = cartTotals(lines);
  const hasBuild = Boolean(state.answers.path);
  const payable = PAY_ENABLED ? payableGuideLines(lines) : null;

  const editLines = (edits: BuildState["edits"]) => save({ ...state, edits });
  const removeLine = (line: GuideLine) => {
    setUndo({ label: line.label, restore: state });
    editLines({ ...state.edits, removed: [...(state.edits.removed ?? []), line.id] });
    announce(`Removed ${line.label}. Undo is available.`);
  };
  const addSuggestion = (suggestion: Suggestion) => {
    save({ ...state, added: [...state.added, suggestion.id] });
    announce(`Added ${suggestion.title}`);
  };
  const removeAdded = (id: string, label: string) => {
    setUndo({ label, restore: state });
    save({ ...state, added: state.added.filter((entry) => entry !== id) });
  };
  const undoLast = () => {
    if (!undo) return;
    save({ ...undo.restore, step: state.step, history: state.history });
    announce(`Restored ${undo.label}`);
    setUndo(null);
  };

  const sendToDe = () => {
    let draft = readSolutionDraft();
    for (const familyId of cartFamilies(lines, toGuideAnswers(state.answers))) {
      if (FAMILY_IDS.has(familyId)) draft = upsertNeed(draft, { familyId } as SolutionDraftNeed);
    }
    draft = {
      ...draft,
      deliveryPreference: cart.deliveryPreference,
      environment: {
        ...draft.environment,
        ...guideEnvironmentPatch(toGuideAnswers(state.answers)),
        ...(state.answers.firstName ? { firstName: state.answers.firstName } : {}),
        ...(state.answers.company ? { businessName: state.answers.company } : {}),
      },
    };
    writeSolutionDraft(draft);
    writeGuideHandoff(buildHandoffNotes(state, cart, lines));
    navigate(SOLUTION_REQUEST_PATH);
  };

  const payOnline = () => {
    if (!payable) return;
    writeStoreCart(payable, { path: cart.path ?? null, kit: null });
    navigate(STORE_PAY_PATH);
  };

  /* ------------------------------- the screen ----------------------------- */
  const step = state.step;
  const showPanel = hasBuild && step !== "build" && step !== "reveal" && step !== "done";
  let body: ReactNode;

  if (step === "intro") {
    body = (
      <IntroScreen
        answers={state.answers}
        headingRef={headingRef}
        onDone={(firstName, company) => {
          const answers = answerIntro(state.answers, firstName, company);
          go(nextCoreStep("intro", answers), { ...state, answers });
        }}
        onSkip={() => {
          const answers = { ...state.answers, introDone: true };
          go(nextCoreStep("intro", answers), { ...state, answers });
        }}
      />
    );
  } else if (isBuildQuestion(step)) {
    const fine = state.mode === "fine";
    const advance = (answers: BuildAnswers) => {
      const next = fine ? nextFineStep(step, answers) : nextCoreStep(step, answers);
      const target = next === "reveal" ? (revealSeen() || reduceMotion ? "build" : "reveal") : next;
      go(target, { ...state, answers });
    };
    body = (
      <QuestionScreen
        key={step}
        id={step}
        answers={state.answers}
        headingRef={headingRef}
        canGoBack={state.history.length > 0}
        canSeeBuild={canSeeBuild(state.answers)}
        onAnswer={(picked) => advance(answerBuild(state.answers, step, picked))}
        onNotSure={() => advance(answerBuild(state.answers, step, [], { notSure: true }))}
        onCounts={(counts) => advance(confirmBuildCounts(state.answers, counts))}
        onBack={back}
        onSkipToCart={() => toBuild()}
      />
    );
  } else if (step === "reveal") {
    body = (
      <RevealScreen
        headingRef={headingRef}
        reduceMotion={Boolean(reduceMotion)}
        onDone={() => {
          markRevealSeen();
          setDirection(1);
          save({ ...state, step: "build" });
        }}
      />
    );
  } else if (step === "build") {
    const open = firstOpenCore(state.answers);
    body = (
      <BuildScreen
        state={state}
        cart={cart}
        lines={lines}
        totals={totals}
        headingRef={headingRef}
        undo={undo}
        onUndo={undoLast}
        onDismissUndo={() => setUndo(null)}
        onEdits={editLines}
        onRemove={removeLine}
        onAdd={addSuggestion}
        onRemoveAdded={removeAdded}
        openQuestion={open}
        onKeepAnswering={() => open && go(open, { ...state, mode: "core" })}
        onFineTune={() => go(fineTuneOrder(state.answers)[0] ?? "build", { ...state, mode: "fine" })}
        onContinue={() => go("agree")}
        onPayOnline={payable ? payOnline : undefined}
      />
    );
  } else if (step === "agree") {
    body = (
      <AgreeScreen
        acks={acknowledgementsFor(cart, lines)}
        initial={state.acknowledgements?.accepted ?? []}
        headingRef={headingRef}
        onBack={back}
        onContinue={(accepted) => {
          const acknowledgements = { version: ACKNOWLEDGEMENTS_VERSION, accepted, acceptedAt: new Date().toISOString() };
          go("done", { ...state, acknowledgements });
        }}
      />
    );
  } else {
    body = <DoneScreen headingRef={headingRef} answers={state.answers} reduceMotion={Boolean(reduceMotion)} onSend={sendToDe} onReview={() => go("build")} />;
  }

  const variants = {
    enter: (dir: number) => (reduceMotion ? { opacity: 0 } : { opacity: 0, x: dir * 28 }),
    center: { opacity: 1, x: 0 },
    exit: (dir: number) => (reduceMotion ? { opacity: 0 } : { opacity: 0, x: dir * -20 }),
  };

  return (
    <div className="flex flex-col bg-[#0b0a0f] text-white" style={{ minHeight: `calc(100dvh - ${CANVAS_BOTTOM_CLEARANCE})` }} data-testid="store-buildout">
      <header className="border-b border-white/[0.08]">
        <div className="mx-auto flex h-16 w-full max-w-[1120px] items-center justify-between gap-3 px-4 md:px-6">
          <a href="/" aria-label="Digerati Experts home" className={`inline-flex min-h-11 items-center rounded ${focusRing}`}>
            <img src={DE_LOGO_REVERSE} alt="Digerati Experts" width={300} height={72} className="h-8 w-auto" />
          </a>
          <nav aria-label="Build" className="flex items-center gap-1 md:gap-2">
            <span className="hidden text-xs text-white/45 md:inline" data-testid="buildout-saved">
              {state.updatedAt ? "Saved on this device" : ""}
            </span>
            <PhoneLink className={textLink} aria-label={`Talk to a DE expert, ${PRIMARY_PHONE.display}`}>
              <Phone className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Talk to a DE expert</span>
            </PhoneLink>
            <a href="/store" className={textLink} data-testid="buildout-exit">
              <X className="h-4 w-4" aria-hidden="true" />
              Exit
            </a>
          </nav>
        </div>
        <StageRail step={step} answers={state.answers} />
      </header>

      <div className={`mx-auto grid w-full max-w-[1120px] flex-1 gap-8 px-4 py-6 md:px-6 md:py-10 ${showPanel ? "lg:grid-cols-[minmax(0,1fr)_360px]" : ""} ${showPanel ? "pb-28 lg:pb-10" : ""}`}>
        <main id="main-content" tabIndex={-1} className="mx-auto w-full max-w-[680px] outline-none">
          {welcomeBack ? (
            <div className="mb-5 flex flex-col gap-2 rounded-2xl border border-white/10 bg-white/[0.03] p-4 sm:flex-row sm:items-center sm:justify-between" role="status" data-testid="buildout-welcome">
              <p className="text-sm text-white/80">
                Welcome back.{" "}
                {questionsLeft(state.answers) > 0 && isBuildQuestion(step)
                  ? `You were ${questionsLeft(state.answers)} ${questionsLeft(state.answers) === 1 ? "question" : "questions"} from your recommendation.`
                  : "Your build is right where you left it."}
              </p>
              <div className="flex gap-1">
                <button type="button" className={textLink} onClick={() => setWelcomeBack(false)}>
                  Keep going
                </button>
                <button type="button" className={textLink} onClick={startOver} data-testid="buildout-start-over">
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  Start over
                </button>
              </div>
            </div>
          ) : null}
          <AnimatePresence mode="wait" custom={direction} initial={false}>
            <motion.div
              key={step}
              custom={direction}
              variants={variants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: reduceMotion ? 0.12 : 0.24, ease: [0.16, 1, 0.3, 1] }}
            >
              {body}
            </motion.div>
          </AnimatePresence>
        </main>

        {showPanel ? (
          <aside className="hidden lg:block" aria-label="Your build">
            <div className="sticky top-6">
              <BuildPanel answers={state.answers} cart={cart} lines={lines} totals={totals} reduceMotion={Boolean(reduceMotion)} onOpen={() => toBuild()} canOpen={canSeeBuild(state.answers)} />
            </div>
          </aside>
        ) : null}
      </div>

      {showPanel ? (
        <MobileBuildBar
          open={sheetOpen}
          onToggle={() => setSheetOpen((open) => !open)}
          lines={lines}
          totals={totals}
          panel={<BuildPanel answers={state.answers} cart={cart} lines={lines} totals={totals} reduceMotion={Boolean(reduceMotion)} onOpen={() => toBuild()} canOpen={canSeeBuild(state.answers)} bare />}
        />
      ) : null}
    </div>
  );
}

/* ------------------------------------------------------------------------ */
/* Progress                                                                  */
/* ------------------------------------------------------------------------ */

function StageRail({ step, answers }: { step: BuildStep; answers: BuildAnswers }) {
  const current = stageFor(step);
  const at = STAGES.findIndex((stage) => stage.id === current);
  const left = isBuildQuestion(step) ? questionsLeftLabel(answers) : step === "agree" ? "Almost done" : step === "done" ? "Saved" : "Your recommendation";
  return (
    <div className="mx-auto w-full max-w-[1120px] px-4 pb-3 md:px-6">
      <ol className="flex items-center gap-2 text-xs sm:gap-3" aria-label="Progress" data-testid="buildout-stages">
        {STAGES.map((stage, index) => {
          const done = index < at;
          const active = index === at;
          return (
            <li key={stage.id} className="flex min-w-0 items-center gap-2 sm:gap-3" aria-current={active ? "step" : undefined}>
              <span className={`inline-flex items-center gap-1.5 whitespace-nowrap ${active ? "font-semibold text-white" : done ? "text-white/70" : "text-white/40"}`}>
                <span
                  className={`grid h-4 w-4 place-items-center rounded-full border text-[9px] ${
                    done ? "border-transparent bg-[rgb(249_115_22)] text-[#141218]" : active ? "border-[rgb(249_115_22)]" : "border-white/25"
                  }`}
                  aria-hidden="true"
                >
                  {done ? <Check className="h-2.5 w-2.5" strokeWidth={3} /> : null}
                </span>
                <span className={active ? "" : "hidden sm:inline"}>{stage.label}</span>
                <span className="sr-only">{done ? "(done)" : active ? "(current)" : ""}</span>
              </span>
              {index < STAGES.length - 1 ? <span className="h-px w-4 bg-white/15 sm:w-8" aria-hidden="true" /> : null}
            </li>
          );
        })}
      </ol>
      <p className="mt-2 text-xs text-white/55" data-testid="buildout-left" aria-live="polite">
        {left}
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------------ */
/* Intro                                                                     */
/* ------------------------------------------------------------------------ */

function IntroScreen({
  answers,
  headingRef,
  onDone,
  onSkip,
}: {
  answers: BuildAnswers;
  headingRef: Ref<HTMLHeadingElement>;
  onDone: (firstName: string, company: string) => void;
  onSkip: () => void;
}) {
  const question = getBuildQuestion("intro", answers);
  const [firstName, setFirstName] = useState(answers.firstName ?? "");
  const [company, setCompany] = useState(answers.company ?? "");
  const [touched, setTouched] = useState({ firstName: false, company: false });
  const nameRef = useRef<HTMLInputElement>(null);
  const nameProblem = touched.firstName ? introProblem("firstName", firstName) : null;
  const companyProblem = touched.company ? introProblem("company", company) : null;
  const blocked = Boolean(introProblem("firstName", firstName) || introProblem("company", company));

  useEffect(() => {
    // Only put the cursor in the field where there's a real keyboard; on phones it would cover the screen.
    if (window.matchMedia?.("(pointer: fine)").matches) nameRef.current?.focus({ preventScroll: true });
  }, []);

  return (
    <section className="rounded-3xl border border-white/10 bg-[#141218] p-5 shadow-[0_24px_60px_-30px_rgba(0,0,0,0.8)] sm:p-8" aria-labelledby="buildout-intro-heading" data-testid="buildout-intro">
      <h2 id="buildout-intro-heading" ref={headingRef} tabIndex={-1} className="text-2xl font-semibold leading-tight tracking-tight outline-none sm:text-[1.875rem]">
        {question.title}
      </h2>
      <p className="mt-2 text-sm text-white/60 sm:text-base">{question.subline}</p>
      <form
        className="mt-7 grid gap-5"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          setTouched({ firstName: true, company: true });
          if (!blocked) onDone(firstName, company);
        }}
      >
        <IntroField
          id="buildout-first-name"
          label="Your first name"
          optional
          value={firstName}
          inputRef={nameRef}
          autoComplete="given-name"
          enterKeyHint="next"
          problem={nameProblem}
          onChange={setFirstName}
          onBlur={() => setTouched((t) => ({ ...t, firstName: true }))}
        />
        <IntroField
          id="buildout-company"
          label="Company name"
          optional
          value={company}
          autoComplete="organization"
          enterKeyHint="go"
          problem={companyProblem}
          onChange={setCompany}
          onBlur={() => setTouched((t) => ({ ...t, company: true }))}
        />
        <p className="text-xs text-white/45">Used only to personalize this build. Saved on this device, not sent anywhere until you choose to send your build.</p>
        <div className="mt-1 flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
          <button type="button" className={textLink} onClick={onSkip} data-testid="buildout-intro-skip">
            Skip this
          </button>
          <button type="submit" className={primaryButton} disabled={blocked} data-testid="buildout-intro-start">
            Start
          </button>
        </div>
      </form>
    </section>
  );
}

function IntroField({
  id,
  label,
  optional,
  value,
  inputRef,
  autoComplete,
  enterKeyHint,
  problem,
  onChange,
  onBlur,
}: {
  id: string;
  label: string;
  optional?: boolean;
  value: string;
  inputRef?: Ref<HTMLInputElement>;
  autoComplete: string;
  enterKeyHint: "next" | "go";
  problem: string | null;
  onChange: (value: string) => void;
  onBlur: () => void;
}) {
  const errorId = `${id}-error`;
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-white/80">
        {label} {optional ? <span className="font-normal text-white/45">(optional)</span> : null}
      </label>
      <input
        id={id}
        ref={inputRef}
        value={value}
        autoComplete={autoComplete}
        enterKeyHint={enterKeyHint}
        maxLength={90}
        aria-invalid={problem ? true : undefined}
        aria-describedby={problem ? errorId : undefined}
        onChange={(event) => onChange(event.target.value)}
        onBlur={onBlur}
        className={`mt-2 h-12 w-full rounded-xl border bg-white/[0.04] px-4 text-base text-white placeholder:text-white/30 focus:outline-none focus:ring-2 focus:ring-[#ec4899] ${
          problem ? "border-red-400/70" : "border-white/15 focus:border-white/40"
        }`}
      />
      {problem ? (
        <p id={errorId} className="mt-1.5 text-sm text-red-300">
          {problem}
        </p>
      ) : null}
    </div>
  );
}

/* ------------------------------------------------------------------------ */
/* One question                                                              */
/* ------------------------------------------------------------------------ */

function QuestionScreen({
  id,
  answers,
  headingRef,
  canGoBack,
  canSeeBuild: seeBuild,
  onAnswer,
  onNotSure,
  onCounts,
  onBack,
  onSkipToCart,
}: {
  id: BuildQuestionId;
  answers: BuildAnswers;
  headingRef: Ref<HTMLHeadingElement>;
  canGoBack: boolean;
  canSeeBuild: boolean;
  onAnswer: (picked: string[]) => void;
  onNotSure: () => void;
  onCounts: (counts: GuideCounts) => void;
  onBack: () => void;
  onSkipToCart: () => void;
}) {
  const question = getBuildQuestion(id, answers);
  const [picked, setPicked] = useState<string[]>(() => buildSelected(id, answers));
  const [counts, setCounts] = useState<GuideCounts>(() => buildCounts(answers));
  const advancing = useRef<number | null>(null);

  useEffect(() => () => {
    if (advancing.current) window.clearTimeout(advancing.current);
  }, []);

  const links = (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
      <button type="button" className={textLink} onClick={onBack} disabled={!canGoBack} data-testid="buildout-back">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back
      </button>
      <div className="flex flex-wrap items-center gap-x-1">
        {question.kind !== "counts" ? (
          <button type="button" className={textLink} onClick={onNotSure} data-testid="buildout-not-sure" title={NOT_SURE_NOTE}>
            Not sure
          </button>
        ) : null}
        <button type="button" className={textLink} onClick={onSkipToCart} disabled={!answers.path} data-testid="buildout-skip">
          {seeBuild ? "See my build" : "Skip to cart"}
        </button>
      </div>
    </div>
  );

  if (question.kind === "counts") {
    return (
      <div>
        <QuestionCard
          title={question.title}
          subline={question.subline}
          mode="single"
          options={[]}
          value={[]}
          onChange={() => undefined}
          allowEmpty
          accentRgb={ACCENT}
          headingRef={headingRef}
          doneLabel="Continue"
          onDone={() => onCounts(counts)}
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <CountField label="People" value={counts.users} min={1} onChange={(users) => setCounts({ ...counts, users })} />
            <CountField label="Computers" value={counts.computers} min={0} onChange={(computers) => setCounts({ ...counts, computers })} />
            <CountField label="Work phones and tablets" value={counts.mobile} min={0} onChange={(mobile) => setCounts({ ...counts, mobile })} />
            <CountField label="Offices or sites" value={counts.sites} min={1} onChange={(sites) => setCounts({ ...counts, sites })} />
          </div>
        </QuestionCard>
        {links}
      </div>
    );
  }

  const single = question.kind === "single";
  return (
    <div>
      <QuestionCard
        title={question.title}
        subline={question.subline}
        mode={single ? "single" : "multi"}
        options={question.options}
        noneLabel={question.noneLabel}
        value={picked}
        onChange={(next) => {
          setPicked(next);
          // One tap answers a single-choice question; the pick stays visible for a beat first.
          if (single && next.length) {
            if (advancing.current) window.clearTimeout(advancing.current);
            advancing.current = window.setTimeout(() => onAnswer(next), 260);
          }
        }}
        accentRgb={ACCENT}
        headingRef={headingRef}
        doneLabel={single ? "Continue" : "Done"}
        doneHint={single ? "Pick an answer, or choose Not sure" : "Pick any that apply, or the last option"}
        onDone={() => onAnswer(picked.length ? picked : [BUILD_NONE])}
        allowEmpty={false}
      />
      {links}
    </div>
  );
}

function CountField({ label, value, min, onChange }: { label: string; value: number; min: number; onChange: (value: number) => void }) {
  const id = `buildout-count-${label.toLowerCase().replace(/[^a-z]+/g, "-")}`;
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-3">
      <label htmlFor={id} className="block text-sm text-white/65">
        {label}
      </label>
      <div className="mt-2 flex items-center gap-2">
        <button type="button" aria-label={`Fewer ${label.toLowerCase()}`} className={`grid h-12 w-12 place-items-center rounded-xl border border-white/15 hover:bg-white/10 ${focusRing}`} onClick={() => onChange(Math.max(min, value - 1))}>
          <Minus className="h-4 w-4" aria-hidden="true" />
        </button>
        <input
          id={id}
          inputMode="numeric"
          pattern="[0-9]*"
          enterKeyHint="done"
          value={String(value)}
          onChange={(event) => {
            const digits = event.target.value.replace(/\D/g, "").slice(0, 4);
            onChange(digits === "" ? min : Math.max(min, Number(digits)));
          }}
          className="h-12 w-full min-w-0 rounded-xl border border-white/15 bg-transparent text-center text-lg font-semibold tabular-nums text-white focus:border-white/40 focus:outline-none focus:ring-2 focus:ring-[#ec4899]"
        />
        <button type="button" aria-label={`More ${label.toLowerCase()}`} className={`grid h-12 w-12 place-items-center rounded-xl border border-white/15 hover:bg-white/10 ${focusRing}`} onClick={() => onChange(Math.min(9999, value + 1))}>
          <Plus className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------------ */
/* Build panel (beside the questions) and the phone bar                      */
/* ------------------------------------------------------------------------ */

function BuildPanel({
  answers,
  cart,
  lines,
  totals,
  reduceMotion,
  onOpen,
  canOpen,
  bare = false,
}: {
  answers: BuildAnswers;
  cart: GuideCart;
  lines: GuideLine[];
  totals: ReturnType<typeof cartTotals>;
  reduceMotion: boolean;
  onOpen: () => void;
  canOpen: boolean;
  bare?: boolean;
}) {
  const coverage = coverageFor(lines, cart.tier);
  return (
    <section className={bare ? "" : "rounded-3xl border border-white/10 bg-[#121016] p-5"} data-testid="buildout-panel">
      <h2 className="text-base font-semibold">Your build is taking shape</h2>
      <p className="mt-1 text-xs text-white/50">Each answer adds to it. Every price comes from DE's catalog.</p>
      <ul className="mt-4 grid gap-3" data-testid="buildout-panel-lines">
        <AnimatePresence initial={false}>
          {lines.map((line) => (
            <motion.li
              key={line.id}
              layout={!reduceMotion}
              initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25, ease: "easeOut" }}
              className="rounded-xl border border-white/[0.07] bg-white/[0.025] px-3 py-2.5"
            >
              <div className="flex items-start justify-between gap-3 text-sm">
                <span className="font-medium leading-snug">{line.label}</span>
                <span className="shrink-0 text-right tabular-nums text-white/85">{linePrice(line)}</span>
              </div>
              <p className="mt-0.5 text-xs leading-snug text-white/50">{whyFor(line, answers, cart)}</p>
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
      <Totals totals={totals} label="Estimate so far" compact />
      <p className="mt-2 text-[11px] leading-snug text-white/45">{ESTIMATE_NOTE}</p>
      <CoverageView coverage={coverage} compact />
      {canOpen ? (
        <button type="button" onClick={onOpen} className={`mt-4 w-full ${secondaryButton}`} data-testid="buildout-see-build">
          See my build
        </button>
      ) : null}
    </section>
  );
}

function MobileBuildBar({
  open,
  onToggle,
  lines,
  totals,
  panel,
}: {
  open: boolean;
  onToggle: () => void;
  lines: GuideLine[];
  totals: ReturnType<typeof cartTotals>;
  panel: ReactNode;
}) {
  const summary = totals.monthly ? `est. ${formatMoney(totals.monthly)}/mo` : totals.oneTime ? `est. ${formatMoney(totals.oneTime)} one-time` : "estimate pending";
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onToggle();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onToggle]);
  return (
    <div
      className="fixed inset-x-0 z-40 lg:hidden"
      // Sits above the cookie notice while it is open, and clear of the home indicator.
      style={{ bottom: "var(--de-cookie-h, 0px)", paddingBottom: "env(safe-area-inset-bottom)" }}
      data-testid="buildout-mobile-bar"
    >
      {open ? (
        <div id="buildout-sheet" className="max-h-[70dvh] overflow-y-auto border-t border-white/10 bg-[#121016] px-4 pb-4 pt-5">
          {panel}
        </div>
      ) : null}
      <button
        type="button"
        aria-expanded={open}
        aria-controls="buildout-sheet"
        onClick={onToggle}
        className={`flex min-h-[56px] w-full items-center justify-between gap-3 border-t border-white/10 bg-[#17141c] pl-4 pr-24 text-left text-sm ${focusRing}`}
      >
        <span>
          <span className="font-semibold">Your build</span>
          <span className="text-white/60">
            {" "}
            · {lines.length} {lines.length === 1 ? "item" : "items"} · <span className="tabular-nums">{summary}</span>
          </span>
        </span>
        <ChevronUp className={`h-5 w-5 text-white/60 motion-safe:transition-transform ${open ? "rotate-180" : ""}`} aria-hidden="true" />
      </button>
    </div>
  );
}

function Totals({ totals, label, compact = false }: { totals: ReturnType<typeof cartTotals>; label: string; compact?: boolean }) {
  const rows: [string, string][] = [];
  if (totals.monthly) rows.push(["Monthly", `${formatMoney(totals.monthly)} / mo`]);
  if (totals.yearly) rows.push(["Yearly", `${formatMoney(totals.yearly)} / yr`]);
  if (totals.oneTime) rows.push(["One-time", formatMoney(totals.oneTime)]);
  if (totals.quoted) rows.push(["Priced by DE after review", `${totals.quoted} ${totals.quoted === 1 ? "item" : "items"}`]);
  return (
    <div className={`mt-4 rounded-2xl bg-white/[0.04] ${compact ? "p-3" : "p-4"}`} data-testid="buildout-totals">
      <p className="text-xs font-semibold uppercase tracking-wide text-white/55">{label}</p>
      {rows.length ? (
        <dl className="mt-2 grid gap-1.5 text-sm">
          {rows.map(([name, value]) => (
            <div key={name} className="flex items-center justify-between gap-4">
              <dt className="text-white/65">{name}</dt>
              <dd className="font-semibold tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
      ) : (
        <p className="mt-2 text-sm text-white/55">Answer a question to start your estimate.</p>
      )}
    </div>
  );
}

function CoverageView({ coverage, compact = false }: { coverage: ReturnType<typeof coverageFor>; compact?: boolean }) {
  return (
    <section className={compact ? "mt-4" : "mt-8"} aria-labelledby={compact ? undefined : "buildout-coverage-heading"} data-testid="buildout-coverage">
      <h3 id={compact ? undefined : "buildout-coverage-heading"} className="text-xs font-semibold uppercase tracking-wide text-white/55">
        Coverage in your build
      </h3>
      <ul className="mt-2 grid gap-1.5">
        {COVERAGE_AREAS.map((area) => {
          const by = coverage[area.id];
          const covered = by.length > 0;
          return (
            <li key={area.id} className="flex items-start gap-2.5 text-sm">
              <span
                className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full motion-safe:transition-colors motion-safe:duration-300 ${covered ? "bg-[rgb(110_190_150)]" : "border border-white/25"}`}
                aria-hidden="true"
              />
              <span className="min-w-0">
                <span className={covered ? "font-medium text-white" : "text-white/50"}>{area.label}</span>
                <span className="text-white/45"> · {covered ? by.join(", ") : compact ? "Not in your build yet" : `${area.hint}. Not in your build yet.`}</span>
              </span>
            </li>
          );
        })}
      </ul>
      {!compact ? <p className="mt-3 text-xs leading-snug text-white/45">{COVERAGE_NOTE}</p> : null}
    </section>
  );
}

/* ------------------------------------------------------------------------ */
/* The reveal                                                                */
/* ------------------------------------------------------------------------ */

function RevealScreen({ headingRef, reduceMotion, onDone }: { headingRef: Ref<HTMLHeadingElement>; reduceMotion: boolean; onDone: () => void }) {
  const [ticked, setTicked] = useState(0);
  const done = useRef(onDone);
  done.current = onDone;
  useEffect(() => {
    if (reduceMotion) {
      done.current();
      return;
    }
    const timers = REVEAL_STEPS.map((_, index) => window.setTimeout(() => setTicked(index + 1), REVEAL_STEP_MS * (index + 1)));
    timers.push(window.setTimeout(() => done.current(), REVEAL_STEP_MS * REVEAL_STEPS.length + 300));
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [reduceMotion]);

  return (
    <section className="rounded-3xl border border-white/10 bg-[#141218] p-6 sm:p-10" aria-labelledby="buildout-reveal-heading" data-testid="buildout-reveal">
      <h2 id="buildout-reveal-heading" ref={headingRef} tabIndex={-1} className="text-2xl font-semibold tracking-tight outline-none sm:text-[1.875rem]">
        Building your plan
      </h2>
      <ol className="mt-7 grid gap-4" aria-live="polite">
        {REVEAL_STEPS.map((label, index) => {
          const isDone = ticked > index;
          return (
            <li key={label} className={`flex items-center gap-3 text-base ${isDone ? "text-white" : "text-white/45"}`}>
              <span className={`grid h-6 w-6 place-items-center rounded-full border motion-safe:transition-colors ${isDone ? "border-transparent bg-[rgb(110_190_150)] text-[#0b0a0f]" : "border-white/25"}`} aria-hidden="true">
                {isDone ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : null}
              </span>
              {label}
              <span className="sr-only">{isDone ? ", done" : ""}</span>
            </li>
          );
        })}
      </ol>
      <div className="mt-8 flex justify-end">
        <button type="button" className={textLink} onClick={() => done.current()} data-testid="buildout-reveal-skip">
          Skip
        </button>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------------ */
/* Your build                                                                */
/* ------------------------------------------------------------------------ */

const GROUPS: { cadence: GuideLine["cadence"]; label: string }[] = [
  { cadence: "monthly", label: "Monthly services" },
  { cadence: "yearly", label: "Yearly services" },
  { cadence: "one_time", label: "One-time" },
];

function BuildScreen({
  state,
  cart,
  lines,
  totals,
  headingRef,
  undo,
  onUndo,
  onDismissUndo,
  onEdits,
  onRemove,
  onAdd,
  onRemoveAdded,
  openQuestion,
  onKeepAnswering,
  onFineTune,
  onContinue,
  onPayOnline,
}: {
  state: BuildState;
  cart: GuideCart;
  lines: GuideLine[];
  totals: ReturnType<typeof cartTotals>;
  headingRef: Ref<HTMLHeadingElement>;
  undo: { label: string } | null;
  onUndo: () => void;
  onDismissUndo: () => void;
  onEdits: (edits: BuildState["edits"]) => void;
  onRemove: (line: GuideLine) => void;
  onAdd: (suggestion: Suggestion) => void;
  onRemoveAdded: (id: string, label: string) => void;
  openQuestion: BuildQuestionId | null;
  onKeepAnswering: () => void;
  onFineTune: () => void;
  onContinue: () => void;
  onPayOnline?: () => void;
}) {
  const { answers, edits } = state;
  const path = buildPath(answers);
  const suggested = path === "managed" ? recommendedGuideTier(toGuideAnswers(answers)) : null;
  const tiers = visibleGuideTiers(toGuideAnswers(answers));
  const removed = cart.lines.filter((line) => line.removable && (edits.removed ?? []).includes(line.id));
  const suggestions = suggestionsFor(answers, cart, state.added);
  const assumptions = assumptionNotes(answers);
  const coverage = coverageFor(lines, cart.tier);

  const setQty = (line: GuideLine, qty: number) => onEdits({ ...edits, qty: { ...(edits.qty ?? {}), [line.id]: clampQty(qty) } });
  const swap = (line: GuideLine, to: string) => onEdits({ ...edits, swaps: { ...(edits.swaps ?? {}), [line.id]: to } });
  const restore = (line: GuideLine) => onEdits({ ...edits, removed: (edits.removed ?? []).filter((id) => id !== line.id) });

  return (
    <section aria-labelledby="buildout-build-heading" data-testid="buildout-build">
      <p className="text-xs font-semibold uppercase tracking-wide text-[rgb(249_115_22)]">Based on your answers</p>
      <h2 id="buildout-build-heading" ref={headingRef} tabIndex={-1} className="mt-1 text-[1.75rem] font-semibold leading-tight tracking-tight outline-none sm:text-[2rem]">
        {buildTitle(answers)}
      </h2>
      <p className="mt-2 text-base text-white/65">{buildSummary(answers, cart)}</p>

      {openQuestion ? (
        <div className="mt-5 flex flex-col gap-2 rounded-2xl border border-white/10 bg-white/[0.03] p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-white/75">{questionsLeftLabel(answers)}. Answering them sharpens this build.</p>
          <button type="button" className={textLink} onClick={onKeepAnswering} data-testid="buildout-keep-answering">
            Keep answering
          </button>
        </div>
      ) : null}

      {cart.tier ? (
        <fieldset className="mt-7">
          <legend className="text-sm font-semibold text-white/80">Plan</legend>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            {tiers.map((key: GuideTier) => {
              const active = cart.tier === key;
              return (
                <button
                  key={key}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onEdits({ ...edits, tier: key })}
                  className={`flex min-h-[64px] flex-col items-start justify-center gap-0.5 rounded-xl border px-4 py-2.5 text-left text-sm motion-safe:transition-colors ${focusRing} ${
                    active ? "border-[rgb(249_115_22)] bg-[rgb(249_115_22/0.10)]" : "border-white/10 bg-white/[0.03] hover:bg-white/[0.06]"
                  }`}
                >
                  <span className="font-medium">
                    {tierLabel(key)}
                    {key === suggested ? <span className="ml-2 rounded bg-white/10 px-1.5 py-0.5 text-[11px] font-normal text-white/75">Recommended</span> : null}
                  </span>
                  <span className="text-xs tabular-nums text-white/55">{tierCostLabel(key)}</span>
                </button>
              );
            })}
          </div>
        </fieldset>
      ) : null}

      {undo ? (
        <div className="mt-5 flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2 text-sm" role="status" data-testid="buildout-undo">
          <span className="text-white/75">Removed {undo.label}.</span>
          <span className="flex items-center gap-1">
            <button type="button" className={textLink} onClick={onUndo}>
              Undo
            </button>
            <button type="button" className={textLink} onClick={onDismissUndo} aria-label="Dismiss">
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </span>
        </div>
      ) : null}

      {GROUPS.map((group) => {
        const groupLines = lines.filter((line) => line.cadence === group.cadence);
        if (!groupLines.length) return null;
        return (
          <div key={group.cadence} className="mt-7">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-white/55">{group.label}</h3>
            <ul className="mt-2 divide-y divide-white/[0.07] rounded-2xl border border-white/10 bg-[#141218]" data-testid={`buildout-lines-${group.cadence}`}>
              {groupLines.map((line) => {
                // Lines that came from an optional extra are removed by taking the extra back out.
                const addedId = state.added.find((id) => id === `sku:${line.id}` || (id === "mdr" && line.id === "mdr"));
                const original = cart.lines.find((l) => l.id === line.id)?.sku;
                const swapOptions = original ? [original, ...(SWAPS[original] ?? [])].filter((sku) => sku !== line.sku) : [];
                return (
                  <li key={line.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                      <p className="font-medium">{line.label}</p>
                      <p className="text-sm text-white/55">{line.costLabel}</p>
                      <p className="mt-1 text-xs leading-snug text-white/50">
                        <span className="text-white/35">Why: </span>
                        {whyFor(line, answers, cart)}
                      </p>
                      {swapOptions.length ? (
                        <div className="mt-2 flex flex-wrap gap-1">
                          {swapOptions.map((sku) => (
                            <button key={sku} type="button" className={`${textLink} min-h-9 border border-white/10 text-xs`} onClick={() => swap(line, sku)}>
                              <Repeat className="h-3.5 w-3.5" aria-hidden="true" />
                              Swap for {catalogItem(sku).name}
                            </button>
                          ))}
                        </div>
                      ) : null}
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      {line.qtyEditable ? (
                        <div className="flex items-center gap-1" role="group" aria-label={`${line.label} quantity`}>
                          <button type="button" aria-label={`Fewer ${line.unit || "items"}`} className={`grid h-11 w-11 place-items-center rounded-xl border border-white/15 hover:bg-white/10 ${focusRing}`} onClick={() => setQty(line, line.qty - 1)}>
                            <Minus className="h-4 w-4" aria-hidden="true" />
                          </button>
                          <span className="min-w-[4.5rem] text-center text-sm tabular-nums" aria-live="polite">
                            {line.qty} {line.unit ? `${line.unit}${line.qty === 1 ? "" : "s"}` : ""}
                          </span>
                          <button type="button" aria-label={`More ${line.unit || "items"}`} className={`grid h-11 w-11 place-items-center rounded-xl border border-white/15 hover:bg-white/10 ${focusRing}`} onClick={() => setQty(line, line.qty + 1)}>
                            <Plus className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </div>
                      ) : null}
                      <span className="min-w-[7rem] text-right text-sm font-semibold tabular-nums" data-testid={`buildout-line-${line.id}`}>
                        {linePrice(line)}
                      </span>
                      {line.removable ? (
                        <button
                          type="button"
                          aria-label={`Remove ${line.label}`}
                          className={`grid h-11 w-11 place-items-center rounded-xl text-white/50 hover:bg-white/10 hover:text-white ${focusRing}`}
                          onClick={() => (addedId ? onRemoveAdded(addedId, line.label) : onRemove(line))}
                        >
                          <X className="h-4 w-4" aria-hidden="true" />
                        </button>
                      ) : (
                        <span className="w-11" aria-hidden="true" />
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}

      {!lines.length ? <p className="mt-7 rounded-2xl border border-white/10 p-4 text-sm text-white/60">Nothing in your build yet. Add an optional item below, or answer a few more questions.</p> : null}

      {removed.length ? (
        <div className="mt-3 flex flex-wrap gap-2">
          {removed.map((line) => (
            <button key={line.id} type="button" className={textLink} onClick={() => restore(line)}>
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Add back {line.label}
            </button>
          ))}
        </div>
      ) : null}

      {suggestions.length || state.added.some((id) => id === "mdr" || id.startsWith("kit:")) ? (
        <div className="mt-8" data-testid="buildout-suggestions">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-white/55">Optional, if it fits</h3>
          <ul className="mt-2 grid gap-2">
            {suggestions.map((suggestion) => (
              <li key={suggestion.id} className="flex flex-col gap-3 rounded-2xl border border-dashed border-white/15 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="font-medium">
                    {suggestion.title} <span className="ml-1 rounded bg-white/[0.08] px-1.5 py-0.5 text-[11px] font-normal text-white/60">Optional</span>
                  </p>
                  <p className="text-sm tabular-nums text-white/55">{suggestion.costLabel}</p>
                  <p className="mt-1 text-xs leading-snug text-white/50">{suggestion.why}</p>
                </div>
                <button type="button" className={`${secondaryButton} shrink-0`} onClick={() => onAdd(suggestion)} data-testid={`buildout-add-${suggestion.id}`}>
                  Add
                </button>
              </li>
            ))}
            {state.added
              .filter((id) => id === "mdr" || id.startsWith("kit:"))
              .map((id) => (
                <li key={id} className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 px-4 py-2 text-sm">
                  <span className="text-white/75">
                    <Check className="mr-1.5 inline h-4 w-4 text-[rgb(110_190_150)]" aria-hidden="true" />
                    Added {id === "mdr" ? "MDR add-on (quoted)" : id.slice(4).replace(/_/g, " ") + " kit"}
                  </span>
                  <button type="button" className={textLink} onClick={() => onRemoveAdded(id, id === "mdr" ? "the MDR add-on" : "the kit")}>
                    Remove
                  </button>
                </li>
              ))}
          </ul>
        </div>
      ) : null}

      <Totals totals={totals} label="Estimate" />
      <ul className="mt-3 space-y-1 text-xs leading-relaxed text-white/50">
        <li>{ESTIMATE_NOTE}</li>
        {cart.notes.map((note) => (
          <li key={note}>{note}</li>
        ))}
        {assumptions.map((note) => (
          <li key={note}>{note}</li>
        ))}
        {path === "managed" || path === "co_managed" ? <li>{PRICING_SCOPE_NOTE}</li> : null}
      </ul>

      <CoverageView coverage={coverage} />

      <div className="mt-9 flex flex-col-reverse items-stretch gap-3 sm:flex-row sm:items-center sm:justify-between">
        <button type="button" className={textLink} onClick={onFineTune} data-testid="buildout-fine-tune">
          Fine-tune this (about a minute)
        </button>
        <div className="flex flex-col-reverse gap-3 sm:flex-row">
          {onPayOnline ? (
            <button type="button" className={secondaryButton} onClick={onPayOnline} data-testid="buildout-pay-online">
              Pay online instead
            </button>
          ) : null}
          <button type="button" className={primaryButton} onClick={onContinue} disabled={!lines.length && !answers.situation && !answers.path} data-testid="buildout-continue">
            Review my build
          </button>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------------ */
/* Acknowledgements                                                          */
/* ------------------------------------------------------------------------ */

function AgreeScreen({
  acks,
  initial,
  headingRef,
  onBack,
  onContinue,
}: {
  acks: { id: AcknowledgementId; text: string }[];
  initial: AcknowledgementId[];
  headingRef: Ref<HTMLHeadingElement>;
  onBack: () => void;
  onContinue: (accepted: AcknowledgementId[]) => void;
}) {
  const [accepted, setAccepted] = useState<AcknowledgementId[]>(() => initial.filter((id) => acks.some((ack) => ack.id === id)));
  const [tried, setTried] = useState(false);
  const ready = acks.every((ack) => accepted.includes(ack.id));
  const toggle = (id: AcknowledgementId) => setAccepted((current) => (current.includes(id) ? current.filter((entry) => entry !== id) : [...current, id]));

  return (
    <section className="rounded-3xl border border-white/10 bg-[#141218] p-5 sm:p-8" aria-labelledby="buildout-agree-heading" data-testid="buildout-agree">
      <h2 id="buildout-agree-heading" ref={headingRef} tabIndex={-1} className="text-2xl font-semibold tracking-tight outline-none sm:text-[1.875rem]">
        Before you save and send
      </h2>
      <p className="mt-2 text-sm text-white/60 sm:text-base">Plain terms, nothing hidden. Check each one to continue.</p>
      <ul className="mt-6 grid gap-3">
        {acks.map((ack) => {
          const checked = accepted.includes(ack.id);
          return (
            <li key={ack.id}>
              <label className={`flex min-h-[48px] cursor-pointer items-start gap-3 rounded-2xl border p-4 ${checked ? "border-[rgb(249_115_22)] bg-[rgb(249_115_22/0.07)]" : tried ? "border-red-400/50 bg-white/[0.03]" : "border-white/10 bg-white/[0.03]"}`}>
                <input type="checkbox" className="mt-1 h-5 w-5 shrink-0 accent-[rgb(249_115_22)]" checked={checked} onChange={() => toggle(ack.id)} data-testid={`buildout-ack-${ack.id}`} />
                <span className="text-sm leading-relaxed text-white/85">
                  {ack.id === "terms" ? (
                    <>
                      I have read the{" "}
                      <a href="/legal/terms-of-use" target="_blank" rel="noopener" className="underline underline-offset-2 hover:text-white">
                        Terms of Use
                      </a>{" "}
                      and the{" "}
                      <a href="/legal/privacy-policy" target="_blank" rel="noopener" className="underline underline-offset-2 hover:text-white">
                        Privacy Policy
                      </a>
                      .
                    </>
                  ) : (
                    ack.text
                  )}
                </span>
              </label>
            </li>
          );
        })}
      </ul>
      {tried && !ready ? (
        <p className="mt-3 text-sm text-red-300" role="alert">
          Check each box to continue.
        </p>
      ) : null}
      <div className="mt-7 flex flex-col-reverse items-stretch gap-2 sm:flex-row sm:items-center sm:justify-between">
        <button type="button" className={textLink} onClick={onBack}>
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to my build
        </button>
        <button
          type="button"
          onClick={() => (ready ? onContinue(accepted) : setTried(true))}
          aria-disabled={!ready}
          data-testid="buildout-agree-continue"
          className={`min-h-[48px] rounded-xl bg-[#D3126A] px-8 text-base font-semibold text-white hover:bg-[#b80f5c] ${ready ? "" : "opacity-60"} ${focusRing}`}
        >
          Save my build
        </button>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------------ */
/* Finish                                                                    */
/* ------------------------------------------------------------------------ */

function DoneScreen({
  headingRef,
  answers,
  reduceMotion,
  onSend,
  onReview,
}: {
  headingRef: Ref<HTMLHeadingElement>;
  answers: BuildAnswers;
  reduceMotion: boolean;
  onSend: () => void;
  onReview: () => void;
}) {
  const managed = ["managed", "co_managed"].includes(buildPath(answers) ?? "");
  const steps = [
    { title: "Send it to DE", text: "Four short contact fields. No payment is taken." },
    {
      title: "DE confirms scope and price with you",
      text: managed ? "Fully managed and co-managed plans start with the Cybersecurity Risk Assessment." : "We check the details and confirm the price, tax and any shipping.",
    },
    { title: "You review and sign", text: "Nothing is billed until you sign an agreement with Digerati Experts." },
  ];
  return (
    <section className="rounded-3xl border border-white/10 bg-[#141218] p-6 sm:p-10" aria-labelledby="buildout-done-heading" data-testid="buildout-done">
      <svg viewBox="0 0 52 52" className="h-14 w-14" aria-hidden="true">
        <circle cx="26" cy="26" r="24" fill="none" stroke="rgb(110 190 150)" strokeOpacity="0.35" strokeWidth="2" />
        <motion.path
          d="M15 27 l7 7 l15 -16"
          fill="none"
          stroke="rgb(110 190 150)"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={reduceMotion ? false : { pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.5, ease: "easeOut", delay: 0.1 }}
        />
      </svg>
      <h2 id="buildout-done-heading" ref={headingRef} tabIndex={-1} className="mt-5 text-[1.75rem] font-semibold tracking-tight outline-none sm:text-[2rem]">
        Your DE build is saved
      </h2>
      <p className="mt-2 text-base text-white/65">{buildTitle(answers)} is saved on this device. Here's what happens next.</p>
      <ol className="mt-7 grid gap-4">
        {steps.map((entry, index) => (
          <li key={entry.title} className="flex gap-4">
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-white/20 text-sm font-semibold tabular-nums">{index + 1}</span>
            <span>
              <span className="block font-medium">{entry.title}</span>
              <span className="block text-sm text-white/60">{entry.text}</span>
            </span>
          </li>
        ))}
      </ol>
      <div className="mt-9 flex flex-col-reverse items-stretch gap-3 sm:flex-row sm:items-center sm:justify-between">
        <span className="flex flex-col items-start gap-0">
          <button type="button" className={textLink} onClick={onReview}>
            Review my build
          </button>
          <PhoneLink className={textLink} aria-label={`Talk to a DE expert, ${PRIMARY_PHONE.display}`}>
            Talk to a DE expert · {PRIMARY_PHONE.display}
          </PhoneLink>
        </span>
        <button type="button" className={`${primaryButton} whitespace-nowrap`} onClick={onSend} data-testid="buildout-send">
          Send my build to DE
        </button>
      </div>
    </section>
  );
}
