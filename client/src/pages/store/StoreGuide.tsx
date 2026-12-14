import { useEffect, useMemo, useRef, useState, type ReactNode, type Ref } from "react";
import { useLocation } from "wouter";
import { ArrowLeft, Minus, Phone, Plus, RotateCcw, ShoppingCart, X } from "lucide-react";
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
import {
  FAMILY_IDS,
  readSolutionDraft,
  upsertNeed,
  writeSolutionDraft,
  type SolutionDraftNeed,
} from "@/lib/solutionDraft";
import {
  ACKNOWLEDGEMENTS_VERSION,
  acknowledgementsFor,
  answerQuestion,
  applyCartEdits,
  buildStoreGuideCart,
  cartFamilies,
  cartTotals,
  clampQty,
  clearGuideState,
  confirmCounts,
  emptyGuideState,
  formatMoney,
  getQuestion,
  guideCounts,
  guideEnvironmentPatch,
  handoffNotes,
  isAnswered,
  lineTotal,
  questionOrder,
  readGuideState,
  recommendedGuideTier,
  selectedValues,
  tierCostLabel,
  tierLabel,
  visibleGuideTiers,
  writeGuideHandoff,
  writeGuideState,
  type AcknowledgementId,
  type GuideCounts,
  type GuideLine,
  type GuideState,
  type GuideStep,
  type GuideTier,
  type QuestionId,
} from "@/lib/storeGuide";

/*
 * /store/guide: the question-led store (behind VITE_STORE_GUIDE, not linked
 * from the public store yet). One question per screen, saved after every
 * Done so the buyer can leave and come back, with Back and Skip to cart on
 * every question. The cart is a recommendation the buyer edits; the
 * acknowledgements come before the contact form. Nothing is charged here.
 */

const PICK = "249 115 22";
const CANVAS_BOTTOM_CLEARANCE = "var(--de-unified-bar-h) - var(--de-sticky-cta-h) - var(--de-cookie-h) - var(--de-chrome-inset)";
const chromeLink =
  "inline-flex min-h-11 items-center gap-2 rounded-lg px-2 text-sm font-semibold text-white/70 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ec4899]";
const ghostButton =
  "inline-flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-semibold text-white/70 hover:bg-white/5 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ec4899]";
const PROFILE_STEPS: QuestionId[] = ["itToday", "people", "counts", "ownership"];
const STORE_PAY_PATH = "/store/pay";
const PAY_ENABLED = storeGuidePayEnabled(import.meta.env);
const HUB_CATALOG = hubCatalogWanted(import.meta.env);

function isQuestionStep(step: GuideStep): step is QuestionId {
  return step !== "cart" && step !== "agree";
}

export default function StoreGuide() {
  useSEO({
    title: "Build your IT plan | Digerati Experts",
    description: "Answer a few short questions and get a recommended plan with prices you can change. Nothing is charged here.",
    canonical: "/store/guide",
    noIndex: true,
  });

  const [, navigate] = useLocation();
  const { announce } = useAnnouncer();
  const saved = useMemo(() => readGuideState(), []);
  const [state, setState] = useState<GuideState>(() => saved ?? emptyGuideState());
  const [resumeOffered, setResumeOffered] = useState(() => Boolean(saved && (saved.history.length > 0 || saved.step !== "path")));
  const headingRef = useRef<HTMLHeadingElement>(null);
  // Bumped when the Hub catalog loads so prices re-read from it.
  const [catalogRevision, setCatalogRevision] = useState(0);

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

  // Paint the site canvas to match, like the quote wizard room does with paper.
  useEffect(() => {
    const canvas = document.getElementById("app-canvas");
    if (!canvas) return;
    const previous = canvas.style.backgroundColor;
    canvas.style.backgroundColor = "#0b0a0f";
    return () => {
      canvas.style.backgroundColor = previous;
    };
  }, []);

  const save = (next: GuideState) => setState(writeGuideState(next));

  const go = (step: GuideStep, from: GuideState = state) => {
    save({ ...from, step, history: [...from.history, from.step] });
  };

  // Move focus to the new heading on every step so screen readers hear the question.
  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  }, [state.step]);

  const order = questionOrder(state.answers);
  const stepIndex = isQuestionStep(state.step) ? order.indexOf(state.step) : order.length;
  const total = order.length;
  const progress = state.step === "agree" ? 100 : Math.round((Math.min(stepIndex, total) / (total + 1)) * 100);

  const back = () => {
    const history = [...state.history];
    const previous = history.pop();
    if (!previous) return;
    save({ ...state, step: previous, history });
  };

  const startOver = () => {
    clearGuideState();
    setState(emptyGuideState());
    setResumeOffered(false);
    announce("Started over");
  };

  const nextAfter = (id: QuestionId, answers: GuideState["answers"]): GuideStep => {
    const list = questionOrder(answers);
    const at = list.indexOf(id);
    return list[at + 1] ?? "cart";
  };

  /* ----------------------------- cart state ----------------------------- */
  // catalogRevision: re-price when the Hub catalog arrives.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const cart = useMemo(() => buildStoreGuideCart(state.answers, state.edits.tier), [state.answers, state.edits.tier, catalogRevision]);
  const lines = useMemo(() => applyCartEdits(cart, state.edits), [cart, state.edits]);
  const totals = cartTotals(lines);
  const payable = PAY_ENABLED ? payableGuideLines(lines) : null;

  const payOnline = () => {
    if (!payable) return;
    writeStoreCart(payable, { path: cart.path ?? null, kit: null });
    navigate(STORE_PAY_PATH);
  };

  let body: ReactNode;
  if (isQuestionStep(state.step)) {
    body = (
      <QuestionStep
        key={state.step}
        id={state.step}
        state={state}
        headingRef={headingRef}
        onDone={(answers) => {
          const next = nextAfter(state.step as QuestionId, answers);
          go(next, { ...state, answers });
        }}
      />
    );
  } else if (state.step === "cart") {
    body = (
      <CartStep
        state={state}
        lines={lines}
        cartLines={cart.lines}
        notes={cart.notes}
        tier={cart.tier}
        path={cart.path}
        totals={totals}
        headingRef={headingRef}
        onEdits={(edits) => save({ ...state, edits })}
        onAnswerMissing={(id) => go(id)}
        onContinue={() => go("agree")}
        onPayOnline={payable ? payOnline : undefined}
      />
    );
  } else {
    const acks = acknowledgementsFor(cart, lines);
    body = (
      <AgreeStep
        acks={acks}
        initial={state.acknowledgements?.accepted ?? []}
        headingRef={headingRef}
        onContinue={(accepted) => {
          const acknowledgements = { version: ACKNOWLEDGEMENTS_VERSION, accepted, acceptedAt: new Date().toISOString() };
          const next = writeGuideState({ ...state, acknowledgements });
          setState(next);
          let draft = readSolutionDraft();
          for (const familyId of cartFamilies(lines, state.answers)) {
            if (FAMILY_IDS.has(familyId)) draft = upsertNeed(draft, { familyId } as SolutionDraftNeed);
          }
          draft = { ...draft, deliveryPreference: cart.deliveryPreference, environment: { ...draft.environment, ...guideEnvironmentPatch(state.answers) } };
          writeSolutionDraft(draft);
          writeGuideHandoff(handoffNotes(next, cart, lines));
          navigate(SOLUTION_REQUEST_PATH);
        }}
      />
    );
  }

  return (
    <div className="flex flex-col bg-[#0b0a0f] text-white" style={{ minHeight: `calc(100dvh - ${CANVAS_BOTTOM_CLEARANCE})` }} data-testid="store-guide">
      <header className="border-b border-white/10">
        <div className="mx-auto flex h-16 w-full max-w-[880px] items-center justify-between gap-3 px-4 md:px-6">
          <a href="/" aria-label="Digerati Experts home" className="inline-flex min-h-11 items-center rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ec4899]">
            <img src={DE_LOGO_REVERSE} alt="Digerati Experts" width={300} height={72} className="h-8 w-auto" />
          </a>
          <nav aria-label="Guide" className="flex items-center gap-1 md:gap-3">
            <PhoneLink className={chromeLink} aria-label={`Call ${PRIMARY_PHONE.display}`}>
              <Phone className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">{PRIMARY_PHONE.display}</span>
            </PhoneLink>
            <a href="/store" className={chromeLink} data-testid="guide-exit">
              <X className="h-4 w-4" aria-hidden="true" />
              Exit
            </a>
          </nav>
        </div>
        <div className="mx-auto w-full max-w-[880px] px-4 pb-3 md:px-6">
          <div className="flex items-center justify-between text-xs text-white/55">
            <span data-testid="guide-progress">
              {isQuestionStep(state.step) ? (state.answers.path ? `Question ${stepIndex + 1} of ${total}` : "Question 1") : state.step === "cart" ? "Your recommended cart" : "Before you send"}
            </span>
            <span className="hidden sm:inline">Saved on this device as you go</span>
          </div>
          <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-white/10" role="progressbar" aria-label="Progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress}>
            <div className="h-full rounded-full motion-safe:transition-[width]" style={{ width: `${progress}%`, backgroundColor: `rgb(${PICK})` }} />
          </div>
        </div>
      </header>

      <main id="main-content" tabIndex={-1} className="mx-auto w-full max-w-[880px] flex-1 px-4 py-6 md:px-6 md:py-10">
        {resumeOffered ? (
          <div className="mb-5 flex flex-col gap-3 rounded-2xl border border-white/10 bg-white/[0.04] p-4 sm:flex-row sm:items-center sm:justify-between" role="status" data-testid="guide-resume">
            <p className="text-sm text-white/80">Welcome back. Your answers were saved, so you can pick up where you left off.</p>
            <div className="flex gap-2">
              <button type="button" className={ghostButton} onClick={() => setResumeOffered(false)}>
                Keep going
              </button>
              <button type="button" className={ghostButton} onClick={startOver} data-testid="guide-start-over">
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                Start over
              </button>
            </div>
          </div>
        ) : null}

        <div className="mb-4 flex items-center justify-between gap-2">
          <button type="button" className={ghostButton} onClick={back} disabled={state.history.length === 0} data-testid="guide-back">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back
          </button>
          {isQuestionStep(state.step) && state.answers.path ? (
            <button type="button" className={ghostButton} onClick={() => go("cart")} data-testid="guide-skip">
              <ShoppingCart className="h-4 w-4" aria-hidden="true" />
              Skip to cart
            </button>
          ) : null}
        </div>

        {body}
      </main>
    </div>
  );
}

/* ------------------------------------------------------------------------ */
/* One question                                                              */
/* ------------------------------------------------------------------------ */

function QuestionStep({
  id,
  state,
  headingRef,
  onDone,
}: {
  id: QuestionId;
  state: GuideState;
  headingRef: Ref<HTMLHeadingElement>;
  onDone: (answers: GuideState["answers"]) => void;
}) {
  const question = getQuestion(id, state.answers);
  const [picked, setPicked] = useState<string[]>(() => selectedValues(id, state.answers));
  const [counts, setCounts] = useState<GuideCounts>(() => guideCounts(state.answers));

  if (question.kind === "counts") {
    return (
      <QuestionCard
        title={question.title}
        subline={question.subline}
        mode="single"
        options={[]}
        value={[]}
        onChange={() => undefined}
        allowEmpty
        accentRgb={PICK}
        headingRef={headingRef}
        onDone={() => onDone(confirmCounts(state.answers, counts))}
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <CountField label="People" value={counts.users} min={1} onChange={(users) => setCounts({ ...counts, users })} />
          <CountField label="Computers" value={counts.computers} min={0} onChange={(computers) => setCounts({ ...counts, computers })} />
          <CountField label="Work phones and tablets" value={counts.mobile} min={0} onChange={(mobile) => setCounts({ ...counts, mobile })} />
          <CountField label="Offices or sites" value={counts.sites} min={1} onChange={(sites) => setCounts({ ...counts, sites })} />
        </div>
      </QuestionCard>
    );
  }

  return (
    <QuestionCard
      title={question.title}
      subline={question.subline}
      mode={question.kind === "multi" ? "multi" : "single"}
      options={question.options}
      noneLabel={question.noneLabel}
      value={picked}
      onChange={setPicked}
      accentRgb={PICK}
      headingRef={headingRef}
      onDone={() => onDone(answerQuestion(state.answers, id, picked))}
    />
  );
}

function CountField({ label, value, min, onChange }: { label: string; value: number; min: number; onChange: (value: number) => void }) {
  const id = `count-${label.toLowerCase().replace(/[^a-z]+/g, "-")}`;
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-3">
      <label htmlFor={id} className="block text-sm text-white/65">
        {label}
      </label>
      <div className="mt-2 flex items-center gap-2">
        <button type="button" aria-label={`Fewer ${label.toLowerCase()}`} className="grid h-11 w-11 place-items-center rounded-xl border border-white/15 hover:bg-white/10" onClick={() => onChange(Math.max(min, value - 1))}>
          <Minus className="h-4 w-4" aria-hidden="true" />
        </button>
        <input
          id={id}
          inputMode="numeric"
          pattern="[0-9]*"
          value={String(value)}
          onChange={(event) => {
            const digits = event.target.value.replace(/\D/g, "").slice(0, 4);
            onChange(digits === "" ? min : Math.max(min, Number(digits)));
          }}
          className="h-11 w-full min-w-0 rounded-xl border border-white/15 bg-transparent text-center text-lg font-semibold text-white focus:border-white/40 focus:outline-none"
        />
        <button type="button" aria-label={`More ${label.toLowerCase()}`} className="grid h-11 w-11 place-items-center rounded-xl border border-white/15 hover:bg-white/10" onClick={() => onChange(Math.min(9999, value + 1))}>
          <Plus className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------------ */
/* Recommended cart                                                          */
/* ------------------------------------------------------------------------ */

const CADENCE_LABEL = { monthly: "/ mo", yearly: "/ yr", one_time: "one-time" } as const;

function CartStep({
  state,
  lines,
  cartLines,
  notes,
  tier,
  path,
  totals,
  headingRef,
  onEdits,
  onAnswerMissing,
  onContinue,
  onPayOnline,
}: {
  state: GuideState;
  lines: GuideLine[];
  cartLines: GuideLine[];
  notes: string[];
  tier: GuideTier | null;
  path: string | undefined;
  totals: ReturnType<typeof cartTotals>;
  headingRef: Ref<HTMLHeadingElement>;
  onEdits: (edits: GuideState["edits"]) => void;
  onAnswerMissing: (id: QuestionId) => void;
  onContinue: () => void;
  /** Set when every line is a priced one-time item the store takes payment for online. */
  onPayOnline?: () => void;
}) {
  const edits = state.edits;
  const removed = cartLines.filter((line) => line.removable && (edits.removed ?? []).includes(line.id));
  const missing = PROFILE_STEPS.find((id) => !isAnswered(id, state.answers));
  const suggestedTier = path === "managed" ? recommendedGuideTier(state.answers) : null;
  const tiers = visibleGuideTiers(state.answers);

  const setQty = (line: GuideLine, qty: number) => onEdits({ ...edits, qty: { ...(edits.qty ?? {}), [line.id]: clampQty(qty) } });
  const remove = (line: GuideLine) => onEdits({ ...edits, removed: [...(edits.removed ?? []), line.id] });
  const restore = (line: GuideLine) => onEdits({ ...edits, removed: (edits.removed ?? []).filter((id) => id !== line.id) });

  return (
    <section className="rounded-3xl border border-white/10 bg-[#141218] p-5 sm:p-8" aria-labelledby="guide-cart-heading" data-testid="guide-cart">
      <h2 id="guide-cart-heading" ref={headingRef} tabIndex={-1} className="text-2xl font-semibold tracking-tight outline-none sm:text-[1.75rem]">
        Your recommended cart
      </h2>
      <p className="mt-2 text-sm text-white/60 sm:text-base">Built from your answers. Change quantities, remove anything, or switch plans. Nothing is charged here.</p>

      {tier ? (
        <fieldset className="mt-6">
          <legend className="text-sm font-semibold text-white/80">Plan</legend>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            {tiers.map((key) => {
              const active = tier === key;
              return (
                <button
                  key={key}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onEdits({ ...edits, tier: key })}
                  className={`flex min-h-[52px] items-center justify-between gap-3 rounded-xl border px-3 py-2 text-left text-sm ${
                    active ? "border-[rgb(249_115_22)] bg-[rgb(249_115_22/0.12)]" : "border-white/10 bg-white/[0.03] hover:bg-white/[0.07]"
                  }`}
                >
                  <span className="font-medium">
                    {tierLabel(key)}
                    {key === suggestedTier ? <span className="ml-2 rounded bg-white/10 px-1.5 py-0.5 text-[11px] text-white/70">Suggested</span> : null}
                  </span>
                  <span className="text-xs text-white/55">{tierCostLabel(key)}</span>
                </button>
              );
            })}
          </div>
        </fieldset>
      ) : null}

      {lines.length ? (
        <ul className="mt-6 divide-y divide-white/10 rounded-2xl border border-white/10" data-testid="guide-cart-lines">
          {lines.map((line) => (
            <li key={line.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0">
                <p className="font-medium">{line.label}</p>
                <p className="text-sm text-white/55">{line.costLabel}</p>
                {line.detail ? <p className="mt-1 text-xs leading-snug text-white/45">{line.detail}</p> : null}
              </div>
              <div className="flex shrink-0 items-center gap-3">
                {line.qtyEditable ? (
                  <div className="flex items-center gap-1" role="group" aria-label={`${line.label} quantity`}>
                    <button type="button" aria-label={`Fewer ${line.unit || "items"}`} className="grid h-11 w-11 place-items-center rounded-xl border border-white/15 hover:bg-white/10" onClick={() => setQty(line, line.qty - 1)}>
                      <Minus className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <span className="min-w-[4.5rem] text-center text-sm" aria-live="polite">
                      {line.qty} {line.unit ? `${line.unit}${line.qty === 1 ? "" : "s"}` : ""}
                    </span>
                    <button type="button" aria-label={`More ${line.unit || "items"}`} className="grid h-11 w-11 place-items-center rounded-xl border border-white/15 hover:bg-white/10" onClick={() => setQty(line, line.qty + 1)}>
                      <Plus className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                ) : line.qty > 1 ? (
                  <span className="text-sm text-white/60">
                    {line.qty} {line.unit ? `${line.unit}s` : ""}
                  </span>
                ) : null}
                <span className="min-w-[6.5rem] text-right text-sm font-semibold" data-testid={`line-total-${line.id}`}>
                  {line.unitPrice === null ? <span className="font-normal text-white/60">{line.costLabel}</span> : line.unitPrice === 0 ? "Included" : `${formatMoney(lineTotal(line))} ${CADENCE_LABEL[line.cadence]}`}
                </span>
                {line.removable ? (
                  <button type="button" aria-label={`Remove ${line.label}`} className="grid h-11 w-11 place-items-center rounded-xl text-white/50 hover:bg-white/10 hover:text-white" onClick={() => remove(line)}>
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                ) : (
                  <span className="w-11" aria-hidden="true" />
                )}
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-6 rounded-2xl border border-white/10 p-4 text-sm text-white/60">Nothing in the cart yet.</p>
      )}

      {removed.length ? (
        <div className="mt-3 flex flex-wrap gap-2">
          {removed.map((line) => (
            <button key={line.id} type="button" className={ghostButton} onClick={() => restore(line)}>
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Add back {line.label}
            </button>
          ))}
        </div>
      ) : null}

      <dl className="mt-6 grid gap-2 rounded-2xl bg-white/[0.04] p-4 text-sm" data-testid="guide-totals">
        {totals.monthly ? <TotalRow label="Monthly estimate" value={`${formatMoney(totals.monthly)} / mo`} /> : null}
        {totals.yearly ? <TotalRow label="Yearly estimate" value={`${formatMoney(totals.yearly)} / yr`} /> : null}
        {totals.oneTime ? <TotalRow label="One-time estimate" value={formatMoney(totals.oneTime)} /> : null}
        {totals.quoted ? <TotalRow label="Priced by DE after review" value={`${totals.quoted} ${totals.quoted === 1 ? "item" : "items"}`} /> : null}
        {!totals.monthly && !totals.yearly && !totals.oneTime && !totals.quoted ? <TotalRow label="Estimate" value="Add an item to see a price" /> : null}
      </dl>

      {notes.length || path === "managed" || path === "co_managed" ? (
        <ul className="mt-4 space-y-1 text-xs leading-relaxed text-white/50">
          {notes.map((note) => (
            <li key={note}>{note}</li>
          ))}
          {path === "managed" || path === "co_managed" ? <li>{PRICING_SCOPE_NOTE}</li> : null}
        </ul>
      ) : null}

      {missing ? (
        <div className="mt-6 flex flex-col gap-3 rounded-2xl border border-white/15 p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-white/75">A few quick profile questions are still open. DE needs them before you send.</p>
          <button type="button" className={ghostButton} onClick={() => onAnswerMissing(missing)} data-testid="guide-answer-missing">
            Answer them
          </button>
        </div>
      ) : null}

      {onPayOnline ? (
        <p className="mt-6 text-sm text-white/60" data-testid="guide-pay-note">
          These items can be paid for online now. Prices shown are before tax. Sales tax is calculated at checkout from your address, before you pay. Already a Digerati Experts client? You can go straight to payment.
        </p>
      ) : lines.length > 0 ? (
        <p className="mt-6 text-sm text-white/60" data-testid="guide-quote-note">
          This recommendation is sold by quote, or it includes a plan we confirm before billing. Request a quote and Digerati Experts will confirm the price, tax and any shipping before anything is charged.
        </p>
      ) : null}

      <div className="mt-7 flex flex-col-reverse items-stretch gap-3 sm:flex-row sm:items-center sm:justify-end">
        {onPayOnline ? (
          <button
            type="button"
            onClick={onPayOnline}
            data-testid="guide-pay-online"
            className="min-h-[48px] rounded-xl border border-white/25 px-6 text-base font-semibold text-white hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ec4899]"
          >
            Pay online instead
          </button>
        ) : null}
        <button
          type="button"
          onClick={onContinue}
          disabled={lines.length === 0 && !state.answers.situation}
          data-testid="guide-cart-continue"
          className="min-h-[48px] rounded-xl bg-white px-8 text-base font-semibold text-[#141218] hover:bg-white/90 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ec4899]"
        >
          Looks right, continue
        </button>
      </div>
    </section>
  );
}

function TotalRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <dt className="text-white/65">{label}</dt>
      <dd className="font-semibold">{value}</dd>
    </div>
  );
}

/* ------------------------------------------------------------------------ */
/* Acknowledgements                                                          */
/* ------------------------------------------------------------------------ */

function AgreeStep({
  acks,
  initial,
  headingRef,
  onContinue,
}: {
  acks: { id: AcknowledgementId; text: string }[];
  initial: AcknowledgementId[];
  headingRef: Ref<HTMLHeadingElement>;
  onContinue: (accepted: AcknowledgementId[]) => void;
}) {
  const [accepted, setAccepted] = useState<AcknowledgementId[]>(() => initial.filter((id) => acks.some((ack) => ack.id === id)));
  const ready = acks.every((ack) => accepted.includes(ack.id));
  const toggle = (id: AcknowledgementId) => setAccepted((current) => (current.includes(id) ? current.filter((entry) => entry !== id) : [...current, id]));

  return (
    <section className="rounded-3xl border border-white/10 bg-[#141218] p-5 sm:p-8" aria-labelledby="guide-agree-heading" data-testid="guide-agree">
      <h2 id="guide-agree-heading" ref={headingRef} tabIndex={-1} className="text-2xl font-semibold tracking-tight outline-none sm:text-[1.75rem]">
        Before you send
      </h2>
      <p className="mt-2 text-sm text-white/60 sm:text-base">Check each one. Then add your contact details and DE takes it from there.</p>
      <ul className="mt-6 grid gap-3">
        {acks.map((ack) => {
          const checked = accepted.includes(ack.id);
          return (
            <li key={ack.id}>
              <label
                className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-4 ${checked ? "border-[rgb(249_115_22)] bg-[rgb(249_115_22/0.08)]" : "border-white/10 bg-white/[0.03]"}`}
              >
                <input
                  type="checkbox"
                  className="mt-1 h-5 w-5 shrink-0 accent-[rgb(249_115_22)]"
                  checked={checked}
                  onChange={() => toggle(ack.id)}
                  data-testid={`ack-${ack.id}`}
                />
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
      <p className="mt-4 text-sm text-white/65" data-testid="guide-agreement-links">
        Also see our{" "}
        <a href="/legal/msa" target="_blank" rel="noopener" className="underline underline-offset-2 hover:text-white">
          Master Services Agreement
        </a>{" "}
        and{" "}
        <a href="/legal/invoice-terms" target="_blank" rel="noopener" className="underline underline-offset-2 hover:text-white">
          Invoice Terms
        </a>
        .
      </p>
      <div className="mt-7 flex flex-col items-end gap-1">
        <button
          type="button"
          disabled={!ready}
          onClick={() => onContinue(accepted)}
          data-testid="guide-agree-continue"
          className="min-h-[48px] rounded-xl bg-[#D3126A] px-8 text-base font-semibold text-white hover:bg-[#b80f5c] disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ec4899]"
        >
          Continue to contact details
        </button>
        {!ready ? <span className="text-xs text-white/45">Check each box to continue</span> : null}
      </div>
    </section>
  );
}
