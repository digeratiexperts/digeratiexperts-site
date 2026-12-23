import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { Helmet } from "react-helmet-async";
import { Link } from "wouter";
import { MAIN_CONTENT_FALLBACK_ID } from "@/components/SkipToContent";
import { formatPrice } from "@/data/pricing";
import {
  STORE_DESK_IMAGE,
  STORE_GOALS,
  STORE_INDUSTRIES,
  STORE_KITS,
  STORE_SERVICE_ADDONS,
  STORE_STATE_BLOCKLIST_NOTICE,
  STORE_STATE_OPTIONS,
  STORE_STEP_META,
  buildSolutionRequestPayload,
  calculateStoreEstimate,
  clampKitQty,
  clampSites,
  clampUsers,
  getStoreIndustry,
  getStorePlan,
  isBlockedStoreState,
  readStoreAppState,
  recommendedPlanFor,
  syncPlanWithGcch,
  validateQuoteContact,
  visibleStorePlans,
  writeStoreAppState,
  type GuidedStep,
  type StoreAddonId,
  type StoreAppMode,
  type StoreAppState,
  type StoreGoalId,
  type StoreIndustryId,
  type StoreKitId,
  type StorePlanId,
  type StoreQuoteContact,
} from "@/lib/storeAppModel";
import "./storeApp.css";
import StoreInterview from "./StoreInterview";
import TurnstileWidget, { turnstileActive } from "@/components/TurnstileWidget";

const REQUEST_ENDPOINT = "/api/public/solutions/request";
const DE_PHONE_DISPLAY = "(480) 896-0033";
const DE_PHONE_HREF = "tel:+14808960033";

function StepBadge({ index, active }: { index: GuidedStep; active: boolean }) {
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        fontSize: "10px",
        fontWeight: 700,
        letterSpacing: "0.08em",
        padding: "2px 7px",
        borderRadius: "999px",
        background: active ? "rgba(232,184,75,0.16)" : "rgba(255,255,255,0.06)",
        color: active ? "#e8b84b" : "rgba(255,255,255,0.62)",
        border: active ? "1px solid rgba(232,184,75,0.4)" : "1px solid rgba(255,255,255,0.1)",
        whiteSpace: "nowrap",
        flexShrink: 0,
      }}
    >
      0{index} / 05
    </span>
  );
}

export default function StoreApp() {
  const [state, setState] = useState<StoreAppState>(() => readStoreAppState());
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);
  // The conversational interview is the Store's first view (Joe, 2026-12-23). The five-step
  // builder below stays one tap away from it ("Fine-tune every detail").
  const [interviewOpen, setInterviewOpen] = useState(true);
  const [contact, setContact] = useState<StoreQuoteContact>({
    fullName: "",
    email: "",
    company: "",
    phone: "",
    serviceState: "AZ",
    notes: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  // Cloudflare Turnstile: /api/public/solutions/request answers 400 "Bot verification required" without a token.
  const [turnstileToken, setTurnstileToken] = useState("");
  const [turnstileKey, setTurnstileKey] = useState(0);
  const [turnstileFailed, setTurnstileFailed] = useState(false);
  const turnstileTokenRef = useRef("");
  const resetTurnstile = useCallback(() => {
    turnstileTokenRef.current = "";
    setTurnstileToken("");
    setTurnstileKey((k) => k + 1);
  }, []);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);

  useEffect(() => {
    writeStoreAppState(state);
  }, [state]);

  const estimate = useMemo(() => calculateStoreEstimate(state), [state]);
  const industry = useMemo(() => getStoreIndustry(state.industry), [state.industry]);
  const plans = useMemo(() => visibleStorePlans(state.gcchEnabled), [state.gcchEnabled]);
  const recommendedId = useMemo(
    () =>
      recommendedPlanFor({
        users: state.users,
        sites: state.sites,
        industry: state.industry,
        goals: state.goals,
        gcchEnabled: state.gcchEnabled,
      }),
    [state.users, state.sites, state.industry, state.goals, state.gcchEnabled],
  );

  const updateState = useCallback((updater: (prev: StoreAppState) => StoreAppState) => {
    setState((prev) => updater(prev));
  }, []);

  const setMode = useCallback((mode: StoreAppMode) => {
    setState((prev) => ({ ...prev, mode }));
  }, []);

  const setStep = useCallback((step: GuidedStep) => {
    setState((prev) => ({ ...prev, mode: "guided", step }));
  }, []);

  const setUsers = useCallback((deltaOrValue: number, absolute = false) => {
    setState((prev) => {
      const nextUsers = clampUsers(absolute ? deltaOrValue : prev.users + deltaOrValue);
      const nextPlanId = prev.planManuallyPicked
        ? prev.planId
        : recommendedPlanFor({
            users: nextUsers,
            sites: prev.sites,
            industry: prev.industry,
            goals: prev.goals,
            gcchEnabled: prev.gcchEnabled,
          });
      return { ...prev, users: nextUsers, planId: nextPlanId };
    });
  }, []);

  const setSites = useCallback((deltaOrValue: number, absolute = false) => {
    setState((prev) => {
      const nextSites = clampSites(absolute ? deltaOrValue : prev.sites + deltaOrValue);
      const nextPlanId = prev.planManuallyPicked
        ? prev.planId
        : recommendedPlanFor({
            users: prev.users,
            sites: nextSites,
            industry: prev.industry,
            goals: prev.goals,
            gcchEnabled: prev.gcchEnabled,
          });
      return { ...prev, sites: nextSites, planId: nextPlanId };
    });
  }, []);

  const toggleGoal = useCallback((goalId: StoreGoalId) => {
    setState((prev) => {
      const exists = prev.goals.includes(goalId);
      const goals = exists ? prev.goals.filter((g) => g !== goalId) : [...prev.goals, goalId];
      const nextPlanId = prev.planManuallyPicked
        ? prev.planId
        : recommendedPlanFor({
            users: prev.users,
            sites: prev.sites,
            industry: prev.industry,
            goals,
            gcchEnabled: prev.gcchEnabled,
          });
      return { ...prev, goals, planId: nextPlanId };
    });
  }, []);

  const selectIndustry = useCallback((industryId: StoreIndustryId) => {
    setState((prev) => {
      const nextPlanId = prev.planManuallyPicked
        ? prev.planId
        : recommendedPlanFor({
            users: prev.users,
            sites: prev.sites,
            industry: industryId,
            goals: prev.goals,
            gcchEnabled: prev.gcchEnabled,
          });
      return { ...prev, industry: industryId, planId: nextPlanId };
    });
  }, []);

  const toggleGcch = useCallback(() => {
    setState((prev) => syncPlanWithGcch(prev, !prev.gcchEnabled));
  }, []);

  const setGcch = useCallback((on: boolean) => {
    setState((prev) => (prev.gcchEnabled === on ? prev : syncPlanWithGcch(prev, on)));
  }, []);

  const clearGoals = useCallback(() => {
    setState((prev) => {
      const nextPlanId = prev.planManuallyPicked
        ? prev.planId
        : recommendedPlanFor({
            users: prev.users,
            sites: prev.sites,
            industry: prev.industry,
            goals: [],
            gcchEnabled: prev.gcchEnabled,
          });
      return { ...prev, goals: [], planId: nextPlanId };
    });
  }, []);

  const selectPlan = useCallback((planId: StorePlanId) => {
    setState((prev) => ({
      ...prev,
      planId,
      planManuallyPicked: true,
    }));
  }, []);

  /** From the interview: keeping the recommended plan does not count as a hand-picked plan. */
  const selectPlanFromInterview = useCallback((planId: StorePlanId, manual: boolean) => {
    setState((prev) => ({ ...prev, planId, planManuallyPicked: manual }));
  }, []);

  const setKitQty = useCallback((kitId: StoreKitId, delta: number) => {
    setState((prev) => ({
      ...prev,
      kits: {
        ...prev.kits,
        [kitId]: clampKitQty((prev.kits[kitId] ?? 0) + delta),
      },
    }));
  }, []);

  const toggleExtraAddon = useCallback((addonId: Exclude<StoreAddonId, "mdr-24x7">) => {
    setState((prev) => {
      const has = prev.extraAddons.includes(addonId);
      return {
        ...prev,
        extraAddons: has
          ? prev.extraAddons.filter((id) => id !== addonId)
          : [...prev.extraAddons, addonId],
      };
    });
  }, []);

  const goBack = useCallback(() => {
    if (state.mode !== "guided") {
      setMode("guided");
      return;
    }
    if (state.step > 1) {
      setStep((state.step - 1) as GuidedStep);
    }
  }, [state.mode, state.step, setMode, setStep]);

  const submitQuote = useCallback(async () => {
    const err = validateQuoteContact(contact);
    if (err) {
      setSubmitError(err);
      return;
    }
    if (turnstileActive && !turnstileTokenRef.current) {
      setSubmitError(
        turnstileFailed
          ? "The security check could not load. Please reload the page, or call (480) 896-0033."
          : "Please complete the security check below, then send your request again.",
      );
      return;
    }
    setSubmitError(null);
    setSubmitting(true);
    try {
      const idem =
        typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
          ? crypto.randomUUID()
          : "store-" + Date.now();
      const payload = buildSolutionRequestPayload(state, contact, idem);
      const res = await fetch(REQUEST_ENDPOINT, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...payload, turnstileToken: turnstileTokenRef.current }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        reference?: string;
        request?: { reference?: string };
        error?: string;
      };
      if (!res.ok) {
        resetTurnstile();
        setSubmitError(data.error || "Could not send your quote request. Please try again or call (480) 896-0033.");
        return;
      }
      const ref = data.reference || data.request?.reference || "DE-QUOTE-SENT";
      setSubmittedRef(ref);
    } catch {
      setSubmitError("Network error while sending your request. Please try again or call (480) 896-0033.");
    } finally {
      setSubmitting(false);
    }
  }, [contact, state, turnstileFailed, resetTurnstile]);

  const handlePrimaryAction = useCallback(() => {
    if (state.mode !== "guided") {
      setStep(5);
      return;
    }
    if (state.step < 5) {
      setStep((state.step + 1) as GuidedStep);
      return;
    }
    void submitQuote();
  }, [state.mode, state.step, setStep, submitQuote]);

  // Keyboard ArrowLeft / ArrowRight navigation in Guided Build
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (state.mode !== "guided") return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.key === "ArrowRight" && state.step < 5) {
        e.preventDefault();
        setStep((state.step + 1) as GuidedStep);
      } else if (e.key === "ArrowLeft" && state.step > 1) {
        e.preventDefault();
        setStep((state.step - 1) as GuidedStep);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [state.mode, state.step, setStep]);

  const stageBackdropImage =
    state.mode === "guided" && state.step === 2 ? industry.image : STORE_DESK_IMAGE;
  const isCinemaBackdrop = state.mode === "guided" && (state.step === 1 || state.step === 2);

  const selectedAddonsSummary = useMemo(() => {
    const items: string[] = [];
    if (estimate.mdrIncluded) items.push("24/7 MDR (incl.)");
    else if (estimate.mdrAddonSelected) items.push("24/7 MDR");
    if (state.extraAddons.length > 0) items.push(state.extraAddons.length + " service add-on" + (state.extraAddons.length > 1 ? "s" : ""));
    if (estimate.totalKitCount > 0) items.push(estimate.totalKitCount + " kit" + (estimate.totalKitCount > 1 ? "s" : ""));
    return items.length > 0 ? items.join(" · ") : "None selected";
  }, [estimate.mdrIncluded, estimate.mdrAddonSelected, estimate.totalKitCount, state.extraAddons.length]);

  const primaryCtaLabel =
    state.mode !== "guided"
      ? "Review & Request Quote →"
      : state.step === 5
        ? submitting
          ? "Sending Request…"
          : submittedRef
            ? "Request Sent ✓"
            : "Request Final Quote →"
        : "Continue →";

  const renderRailContent = () => (
    <div className="de-store-rail-body">
      {/* Rail Header */}
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 8 }}>
        <div>
          <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.14em", textTransform: "uppercase", color: "#9b7b2b" }}>
            Live Estimate
          </div>
          <div style={{ fontSize: 20, fontWeight: 700, letterSpacing: "-0.02em", color: "#141418", lineHeight: 1.15 }}>
            Your Build
          </div>
        </div>
        <span
          style={{
            fontSize: 10,
            fontWeight: 800,
            letterSpacing: "0.1em",
            textTransform: "uppercase",
            color: "#8f6d1e",
            background: "#f6ebd0",
            border: "1px solid #e7d19b",
            padding: "4px 9px",
            borderRadius: 999,
          }}
        >
          Estimate
        </span>
      </div>

      {/* Team Size Steppers */}
      <div className="de-ivory-card">
        <div style={{ fontSize: 11, fontWeight: 700, color: "#524c44", marginBottom: 7 }}>
          Team size
        </div>
        <div className="de-stepper-row">
          <div className="de-stepper-box">
            <button
              type="button"
              className="de-stepper-btn"
              aria-label="Decrease users"
              onClick={() => setUsers(-1)}
            >
              −
            </button>
            <div style={{ textAlign: "center", lineHeight: 1.1 }}>
              <div style={{ fontSize: 15, fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>{estimate.users}</div>
              <div style={{ fontSize: 10, color: "#736c62" }}>Users</div>
            </div>
            <button
              type="button"
              className="de-stepper-btn"
              aria-label="Increase users"
              onClick={() => setUsers(1)}
            >
              +
            </button>
          </div>
          <div className="de-stepper-box">
            <button
              type="button"
              className="de-stepper-btn"
              aria-label="Decrease sites"
              onClick={() => setSites(-1)}
            >
              −
            </button>
            <div style={{ textAlign: "center", lineHeight: 1.1 }}>
              <div style={{ fontSize: 15, fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>{estimate.sites}</div>
              <div style={{ fontSize: 10, color: "#736c62" }}>{estimate.sites === 1 ? "Site" : "Sites"}</div>
            </div>
            <button
              type="button"
              className="de-stepper-btn"
              aria-label="Increase sites"
              onClick={() => setSites(1)}
            >
              +
            </button>
          </div>
        </div>
      </div>

      {/* Active Plan Card */}
      <div className="de-ivory-card" style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <img
            src={industry.image}
            alt={industry.label}
            style={{ width: 38, height: 38, borderRadius: 9, objectFit: "cover", flexShrink: 0 }}
          />
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 14, fontWeight: 700, color: "#141418", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
              {estimate.plan.label}
            </div>
            <div style={{ fontSize: 11, color: "#655f56" }}>
              {estimate.plan.userRate !== null && estimate.plan.siteMinimum !== null
                ? formatPrice(estimate.plan.userRate) + "/user · " + formatPrice(estimate.plan.siteMinimum) + "/site min"
                : "Microsoft GCC High · Estimate after review"}
            </div>
          </div>
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 5 }}>
          {estimate.plan.id === recommendedId && (
            <span style={{ fontSize: 10, fontWeight: 800, letterSpacing: "0.06em", textTransform: "uppercase", background: "#e8b84b", color: "#141418", padding: "2px 7px", borderRadius: 6 }}>
              Recommended
            </span>
          )}
          <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.05em", textTransform: "uppercase", background: "#f2ece3", color: "#524c44", padding: "2px 7px", borderRadius: 6 }}>
            {industry.label}
          </span>
        </div>
        {estimate.seatTotal !== null && estimate.siteMinTotal !== null && estimate.plan.userRate !== null && (
          <div style={{ borderTop: "1px solid #efe9e0", paddingTop: 7, display: "flex", flexDirection: "column", gap: 3, fontSize: 11 }}>
            <div style={{ display: "flex", justifyContent: "space-between", color: "#655f56" }}>
              <span>{estimate.users} users × {formatPrice(estimate.plan.userRate)}/user</span>
              <span style={{ fontWeight: 600, color: "#141418", fontVariantNumeric: "tabular-nums" }}>
                {formatPrice(estimate.seatTotal)}
              </span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", color: "#655f56" }}>
              <span>
                {estimate.minimumApplies
                  ? formatPrice(estimate.siteMinTotal) + " site minimum applies"
                  : "Per-user rate applies"}
              </span>
              <span style={{ fontWeight: 700, color: "#141418", fontVariantNumeric: "tabular-nums" }}>
                {formatPrice(estimate.monthlyEstimate ?? 0)}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Quick Optional Add-ons */}
      <div className="de-ivory-card" style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase", color: "#736c62" }}>
          Optional Add-ons
        </div>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
          <div>
            <div style={{ fontSize: 12.5, fontWeight: 700, color: "#141418" }}>DE New Hire Kit</div>
            <div style={{ fontSize: 10.5, color: "#736c62" }}>
              {state.kits["new-hire-kit"] > 0 ? state.kits["new-hire-kit"] + " in build · Estimate after review" : "Estimate after review"}
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={state.kits["new-hire-kit"] > 0}
            aria-label="Toggle DE New Hire Kit"
            className={"de-toggle" + (state.kits["new-hire-kit"] > 0 ? " is-on" : "")}
            onClick={() =>
              updateState((prev) => ({
                ...prev,
                kits: { ...prev.kits, "new-hire-kit": prev.kits["new-hire-kit"] > 0 ? 0 : 1 },
              }))
            }
          />
        </div>
        <div style={{ borderTop: "1px solid #f0eae1", paddingTop: 8, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
          <div>
            <div style={{ fontSize: 12.5, fontWeight: 700, color: "#141418" }}>24/7 MDR Add-on</div>
            <div style={{ fontSize: 10.5, color: "#736c62" }}>
              {estimate.mdrIncluded ? "Included in " + estimate.plan.label : "Optional · Included in Enterprise"}
            </div>
          </div>
          {estimate.mdrIncluded ? (
            <span style={{ fontSize: 10, fontWeight: 700, color: "#0f6e43", background: "#e5f6ed", padding: "3px 8px", borderRadius: 999 }}>
              Included
            </span>
          ) : (
            <button
              type="button"
              role="switch"
              aria-checked={state.mdrAddon}
              aria-label="Toggle 24/7 MDR Add-on"
              className={"de-toggle" + (state.mdrAddon ? " is-on" : "")}
              onClick={() => updateState((prev) => ({ ...prev, mdrAddon: !prev.mdrAddon }))}
            />
          )}
        </div>
      </div>

      {/* In This Build Summary */}
      <div style={{ padding: "2px 4px", display: "flex", flexDirection: "column", gap: 4, fontSize: 11.5 }}>
        <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase", color: "#736c62", marginBottom: 2 }}>
          In This Build
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
          <span style={{ color: "#736c62" }}>Industry</span>
          <span style={{ fontWeight: 700, color: "#141418" }}>{industry.label}</span>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
          <span style={{ color: "#736c62" }}>Team</span>
          <span style={{ fontWeight: 700, color: "#141418" }}>
            {estimate.users} users · {estimate.sites} {estimate.sites === 1 ? "site" : "sites"}
          </span>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
          <span style={{ color: "#736c62" }}>Plan</span>
          <span style={{ fontWeight: 700, color: "#141418" }}>{estimate.plan.label}</span>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
          <span style={{ color: "#736c62" }}>Add-ons & Kits</span>
          <span style={{ fontWeight: 700, color: "#141418", textAlign: "right" }}>{selectedAddonsSummary}</span>
        </div>
      </div>

      {/* Monthly & Annual Estimate Box */}
      <div className="de-ivory-card" style={{ padding: "12px 14px" }}>
        <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 8 }}>
          <span style={{ fontSize: 12, fontWeight: 600, color: "#524c44" }}>Monthly estimate</span>
          {estimate.monthlyEstimate !== null ? (
            <span style={{ fontSize: 24, fontWeight: 800, letterSpacing: "-0.03em", color: "#141418", fontVariantNumeric: "tabular-nums" }}>
              {formatPrice(estimate.monthlyEstimate)}
              <span style={{ fontSize: 12, fontWeight: 600, color: "#8f6d1e", marginLeft: 3 }}>/mo est.</span>
            </span>
          ) : (
            <span style={{ fontSize: 15, fontWeight: 800, color: "#141418" }}>Estimate after review</span>
          )}
        </div>
        {estimate.annualEstimate !== null && (
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11.5, color: "#736c62", marginTop: 2 }}>
            <span>Annual estimate</span>
            <span style={{ fontWeight: 700, color: "#3d3933", fontVariantNumeric: "tabular-nums" }}>
              {formatPrice(estimate.annualEstimate)}/yr est.
            </span>
          </div>
        )}
        <div style={{ marginTop: 8, paddingTop: 7, borderTop: "1px solid #f0eae1", fontSize: 10.5, lineHeight: 1.35, color: "#736c62" }}>
          Estimates only — DE confirms final pricing before anything is billed.
        </div>
      </div>
    </div>
  );

  const handleFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    void submitQuote();
  };

  const turnstileNode = turnstileActive ? (
    <div className="de-store-turnstile" data-testid="store-turnstile">
      <TurnstileWidget
        key={turnstileKey}
        theme="dark"
        onVerify={(token) => {
          turnstileTokenRef.current = token;
          setTurnstileToken(token);
          setTurnstileFailed(false);
        }}
        onError={() => setTurnstileFailed(true)}
      />
      {turnstileFailed && (
        <p role="alert" style={{ fontSize: 12, color: "#f6b365", margin: "6px 0 0" }}>
          The security check could not load. Please reload the page, or call (480) 896-0033.
        </p>
      )}
    </div>
  ) : null;

  const storeHead = (
    <Helmet>
      <title>Store | Digerati Experts — Managed IT, Security & Ready-to-Work Kits</title>
      <meta
        name="description"
        content="Build your Digerati Experts managed IT, cybersecurity, and ready-to-work hardware kit estimate in minutes. Chandler, Arizona."
      />
    </Helmet>
  );

  if (state.mode === "guided" && interviewOpen) {
    return (
      <>
        {storeHead}
        <StoreInterview
          state={state}
          estimate={estimate}
          plans={plans}
          recommendedId={recommendedId}
          contact={contact}
          setContact={setContact}
          onToggleGoal={toggleGoal}
          onClearGoals={clearGoals}
          onSelectIndustry={selectIndustry}
          onSetUsers={(n) => setUsers(n, true)}
          onSetSites={(n) => setSites(n, true)}
          onSetGcch={setGcch}
          onSelectPlan={selectPlanFromInterview}
          onSetMdr={(on) => updateState((prev) => ({ ...prev, mdrAddon: on }))}
          submitting={submitting}
          submitError={submitError}
          submittedRef={submittedRef}
          onSubmit={() => void submitQuote()}
          onRestart={() => setSubmittedRef(null)}
          turnstile={turnstileNode}
          onBrowse={(mode) => setMode(mode)}
          onOpenBuilder={(step) => {
            setInterviewOpen(false);
            setStep(step);
          }}
        />
      </>
    );
  }

  return (
    <div className="de-store-app" data-testid="de-store-app">
      {storeHead}

      {/* Slim 56px Obsidian Top App Bar */}
      <header className="de-store-topbar">
        <Link href="/" className="de-store-brand" aria-label="Digerati Experts Home">
          <img src="/de-studio/digerati-wordmark-dark.svg" alt="Digerati Experts" />
          <span className="de-store-badge">Store</span>
        </Link>

        <div className="de-store-topbar-center">
          <nav className="de-store-mode-switch" aria-label="Store modes">
            {(
              [
                { id: "guided", label: "Guided Build" },
                { id: "services", label: "Services" },
                { id: "kits", label: "Kits & Gear" },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                className={"de-store-mode-btn" + (state.mode === item.id ? " is-active" : "")}
                onClick={() => {
                  // Guided Build opens the interview; the five-step builder is reached from it.
                  if (item.id === "guided") setInterviewOpen(true);
                  setMode(item.id);
                }}
              >
                {item.label}
              </button>
            ))}
          </nav>

          {state.mode === "guided" && (
            <div className="de-store-progress" aria-label="Guided build progress">
              <span className="de-store-progress-count">0{state.step} / 05</span>
              <div className="de-store-progress-bars">
                {STORE_STEP_META.map((m) => (
                  <button
                    key={m.step}
                    type="button"
                    aria-label={"Go to step " + m.step + ": " + m.label}
                    title={m.label}
                    className={
                      "de-store-progress-seg" +
                      (m.step === state.step ? " is-current" : m.step < state.step ? " is-done" : "")
                    }
                    onClick={() => setStep(m.step)}
                  />
                ))}
              </div>
              <span className="de-store-progress-label">
                {STORE_STEP_META[state.step - 1]?.label}
              </span>
            </div>
          )}
        </div>

        <div className="de-store-topbar-right">
          <a href={DE_PHONE_HREF} className="de-store-top-link de-store-top-phone">
            {DE_PHONE_DISPLAY}
          </a>
          <Link href="/" className="de-store-top-link">
            Exit to Site ✕
          </Link>
        </div>
      </header>

      {/* Mobile step navigation (<1024px): clickable 01-05 steps for the Guided Build */}
      {state.mode === "guided" && (
        <nav className="de-mobile-steps" aria-label="Guided build steps" data-testid="store-mobile-steps">
          <span className="de-mobile-steps-label">
            0{state.step} / 05 · {STORE_STEP_META[state.step - 1]?.label}
          </span>
          <div className="de-mobile-steps-list">
            {STORE_STEP_META.map((m) => (
              <button
                key={m.step}
                type="button"
                aria-label={"Go to step " + m.step + ": " + m.label}
                aria-current={m.step === state.step ? "step" : undefined}
                className={
                  "de-mobile-step-pill" +
                  (m.step === state.step ? " is-current" : m.step < state.step ? " is-done" : "")
                }
                onClick={() => setStep(m.step)}
              >
                0{m.step}
              </button>
            ))}
          </div>
        </nav>
      )}

      {/* 2-Zone Split Canvas */}
      <div className="de-store-workspace">
        {/* Left Deep Obsidian Cinema Stage */}
        <main id={MAIN_CONTENT_FALLBACK_ID} className="de-store-stage">
          <div className={"de-store-backdrop " + (isCinemaBackdrop ? "is-cinema" : "is-dim")}>
            <img src={stageBackdropImage} alt="" aria-hidden="true" />
            <div className={"de-store-scrim" + (isCinemaBackdrop ? "" : " is-studio")} />
          </div>

          <div className="de-store-stage-inner">
            {/* MODE 1: GUIDED BUILD */}
            {state.mode === "guided" && state.step === 1 && (
              <>
                <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12 }}>
                  <div>
                    <p className="de-store-eyebrow">Step 01 · Team &amp; Goals</p>
                    <h1 className="de-store-heading">IT that arrives ready for day one.</h1>
                    <p className="de-store-sub">
                      Tell us what needs to change first. We will shape your coverage, security baseline, and live estimate around how your team actually works.
                    </p>
                  </div>
                  <StepBadge index={1} active />
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                  <div className="de-store-goal-grid">
                    {STORE_GOALS.map((goal) => {
                      const selected = state.goals.includes(goal.id);
                      return (
                        <button
                          key={goal.id}
                          type="button"
                          className={"de-store-glass-card" + (selected ? " is-selected" : "")}
                          onClick={() => toggleGoal(goal.id)}
                          aria-pressed={selected}
                        >
                          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
                            <span style={{ fontSize: 15, fontWeight: 700, color: "#ffffff" }}>{goal.title}</span>
                            <span className="de-store-check-dot" aria-hidden="true">
                              {selected ? "✓" : ""}
                            </span>
                          </div>
                          <span style={{ fontSize: 12.5, lineHeight: 1.4, color: "rgba(255,255,255,0.72)" }}>
                            {goal.subtitle}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Optional Government / GCCH Toggle (hidden tiers stay hidden until toggled) */}
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 12,
                      padding: "11px 16px",
                      borderRadius: 12,
                      background: "rgba(12,12,17,0.82)",
                      backdropFilter: "blur(12px)",
                      border: "1px solid rgba(255,255,255,0.12)",
                    }}
                  >
                    <div>
                      <div style={{ fontSize: 12.5, fontWeight: 600, color: "#ffffff" }}>
                        Government / Microsoft GCC High compliance required?
                      </div>
                      <div style={{ fontSize: 11, color: "rgba(255,255,255,0.62)" }}>
                        Off by default. Toggle on only if your organization requires GCC High tiers.
                      </div>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={state.gcchEnabled}
                      aria-label="Toggle Microsoft GCC High tiers"
                      className={"de-toggle de-toggle-dark" + (state.gcchEnabled ? " is-on" : "")}
                      onClick={toggleGcch}
                    />
                  </div>

                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: 11.5, color: "rgba(255,255,255,0.58)" }}>
                    <span>Chandler, Arizona · Digerati Experts</span>
                    <span>Select one or more goals · Use ← / → keys to step</span>
                  </div>
                </div>
              </>
            )}

            {state.mode === "guided" && state.step === 2 && (
              <>
                <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12 }}>
                  <div>
                    <p className="de-store-eyebrow">Step 02 · Your Industry</p>
                    <h1 className="de-store-heading">Which industry is your business in?</h1>
                    <p className="de-store-sub">
                      Every sector carries different uptime, privacy, and compliance expectations. Pick yours and watch your build adapt.
                    </p>
                  </div>
                  <StepBadge index={2} active />
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                  <div className="de-store-cinema-pill">
                    <span className="de-store-selected-tag">Selected</span>
                    <strong style={{ color: "#ffffff" }}>{industry.label}</strong>
                    <span style={{ opacity: 0.45 }}>|</span>
                    <span>
                      {estimate.plan.label}
                      {estimate.monthlyEstimate !== null ? " · " + formatPrice(estimate.monthlyEstimate) + "/mo est." : " · Estimate after review"}
                    </span>
                  </div>

                  <div className="de-store-industry-dock">
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                      <span style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase", color: "rgba(255,255,255,0.7)" }}>
                        Choose Your Industry
                      </span>
                      <button
                        type="button"
                        onClick={() => selectIndustry("other")}
                        style={{
                          appearance: "none",
                          fontSize: 11,
                          fontWeight: 600,
                          padding: "4px 10px",
                          borderRadius: 999,
                          cursor: "pointer",
                          border: state.industry === "other" ? "1px solid #e8b84b" : "1px solid rgba(255,255,255,0.18)",
                          background: state.industry === "other" ? "rgba(232,184,75,0.16)" : "rgba(255,255,255,0.05)",
                          color: state.industry === "other" ? "#e8b84b" : "rgba(255,255,255,0.8)",
                        }}
                      >
                        {state.industry === "other" ? "✓ Other Industry" : "Other Industry"}
                      </button>
                    </div>

                    <div className="de-store-industry-strip">
                      {STORE_INDUSTRIES.filter((ind) => ind.id !== "other").map((ind) => {
                        const selected = state.industry === ind.id;
                        return (
                          <button
                            key={ind.id}
                            type="button"
                            className={"de-store-ind-tile" + (selected ? " is-selected" : "")}
                            onClick={() => selectIndustry(ind.id)}
                            aria-pressed={selected}
                          >
                            <div className="de-store-ind-thumb">
                              <img src={ind.image} alt={ind.label} />
                              {selected && <span className="de-store-ind-check" aria-hidden="true">✓</span>}
                            </div>
                            <span className="de-store-ind-label">{ind.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </>
            )}

            {state.mode === "guided" && state.step === 3 && (
              <>
                <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12 }}>
                  <div>
                    <p className="de-store-eyebrow">
                      Step 03 · Coverage &amp; Protection{state.gcchEnabled ? " · Microsoft GCC High" : ""}
                    </p>
                    <h1 className="de-store-heading">Choose the operating depth your team needs.</h1>
                    <p className="de-store-sub">
                      Clear Digerati Experts standards with transparent estimate-only pricing. Adjust users or sites anytime in the right rail.
                    </p>
                  </div>
                  <StepBadge index={3} active />
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                  <div className="de-store-plan-grid">
                    {plans.map((plan) => {
                      const selected = state.planId === plan.id;
                      const isRec = recommendedId === plan.id;
                      return (
                        <button
                          key={plan.id}
                          type="button"
                          className={"de-store-plan-card" + (selected ? " is-selected" : "")}
                          onClick={() => selectPlan(plan.id)}
                          aria-pressed={selected}
                        >
                          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 6 }}>
                              <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase", color: "#e8b84b" }}>
                                {plan.shortTier}
                              </span>
                              {isRec && (
                                <span style={{ fontSize: 9.5, fontWeight: 800, letterSpacing: "0.08em", textTransform: "uppercase", background: "#e8b84b", color: "#111116", padding: "2px 7px", borderRadius: 999 }}>
                                  Recommended
                                </span>
                              )}
                            </div>

                            <div>
                              <div style={{ fontSize: 18, fontWeight: 700, color: "#ffffff" }}>{plan.label}</div>
                              <div style={{ fontSize: 12.5, fontWeight: 600, color: "#e8b84b", marginTop: 2 }}>
                                {plan.userRate !== null && plan.siteMinimum !== null
                                  ? formatPrice(plan.userRate) + "/user est. · " + formatPrice(plan.siteMinimum) + "/site min"
                                  : "Estimate after review"}
                              </div>
                            </div>

                            <p style={{ fontSize: 12, lineHeight: 1.4, color: "rgba(255,255,255,0.68)", margin: 0 }}>
                              {plan.summary}
                            </p>

                            <ul className="de-store-plan-list">
                              {plan.highlights.map((item) => (
                                <li key={item}>
                                  <span style={{ color: "#e8b84b", fontWeight: 700 }}>•</span>
                                  <span>{item}</span>
                                </li>
                              ))}
                            </ul>
                          </div>

                          <div
                            style={{
                              paddingTop: 10,
                              borderTop: "1px solid rgba(255,255,255,0.1)",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "space-between",
                              fontSize: 12,
                              fontWeight: 700,
                              color: selected ? "#e8b84b" : "rgba(255,255,255,0.75)",
                            }}
                          >
                            <span>{selected ? "Selected in Your Build" : "Select Plan"}</span>
                            <span className="de-store-check-dot" aria-hidden="true">{selected ? "✓" : ""}</span>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* 24/7 MDR Add-on Strip */}
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 12,
                      padding: "12px 16px",
                      borderRadius: 12,
                      background: "rgba(18,18,25,0.88)",
                      border: "1px solid rgba(255,255,255,0.12)",
                    }}
                  >
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 700, color: "#ffffff" }}>
                        24/7 MDR Add-on
                      </div>
                      <div style={{ fontSize: 11.5, color: "rgba(255,255,255,0.66)" }}>
                        {estimate.mdrIncluded
                          ? "Already included in " + estimate.plan.label + " at no extra add-on toggle."
                          : "Optional round-the-clock managed detection & response on Office and Business (estimate after review)."}
                      </div>
                    </div>
                    {estimate.mdrIncluded ? (
                      <span style={{ fontSize: 11, fontWeight: 700, color: "#e8b84b", background: "rgba(232,184,75,0.14)", border: "1px solid rgba(232,184,75,0.35)", padding: "4px 10px", borderRadius: 999, whiteSpace: "nowrap" }}>
                        Included in Enterprise
                      </span>
                    ) : (
                      <button
                        type="button"
                        role="switch"
                        aria-checked={state.mdrAddon}
                        aria-label="Toggle 24/7 MDR Add-on on coverage step"
                        className={"de-toggle de-toggle-dark" + (state.mdrAddon ? " is-on" : "")}
                        onClick={() => updateState((prev) => ({ ...prev, mdrAddon: !prev.mdrAddon }))}
                      />
                    )}
                  </div>
                </div>
              </>
            )}

            {state.mode === "guided" && state.step === 4 && (
              <>
                <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12 }}>
                  <div>
                    <p className="de-store-eyebrow">Step 04 · Ready-to-Work Kits &amp; Gear</p>
                    <h1 className="de-store-heading">Hardware that arrives configured for day one.</h1>
                    <p className="de-store-sub">
                      Add optional Digerati Experts hardware and office readiness kits. Every kit is pre-enrolled, hardened, and quoted cleanly after review.
                    </p>
                  </div>
                  <StepBadge index={4} active />
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                  <div className="de-store-kit-grid">
                    {STORE_KITS.map((kit) => {
                      const qty = state.kits[kit.id] ?? 0;
                      return (
                        <div key={kit.id} className={"de-store-kit-card" + (qty > 0 ? " is-active" : "")}>
                          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                              <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase", color: "#e8b84b" }}>
                                {kit.category}
                              </span>
                              <span style={{ fontSize: 11, fontWeight: 600, color: "rgba(255,255,255,0.68)" }}>
                                {kit.priceLabel}
                              </span>
                            </div>
                            <div style={{ fontSize: 16, fontWeight: 700, color: "#ffffff" }}>{kit.name}</div>
                            <p style={{ fontSize: 12, lineHeight: 1.4, color: "rgba(255,255,255,0.7)", margin: 0 }}>
                              {kit.tagline}
                            </p>
                            <ul className="de-store-plan-list" style={{ marginTop: 2 }}>
                              {kit.deliverables.map((d) => (
                                <li key={d}>
                                  <span style={{ color: "#e8b84b" }}>•</span>
                                  <span>{d}</span>
                                </li>
                              ))}
                            </ul>
                          </div>

                          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", paddingTop: 10, borderTop: "1px solid rgba(255,255,255,0.1)" }}>
                            <span style={{ fontSize: 11.5, color: qty > 0 ? "#e8b84b" : "rgba(255,255,255,0.62)", fontWeight: 600 }}>
                              {qty > 0 ? qty + " added to build" : "Optional kit"}
                            </span>
                            <div style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                              <button
                                type="button"
                                className="de-stepper-btn-dark"
                                aria-label={"Remove one " + kit.name}
                                onClick={() => setKitQty(kit.id, -1)}
                              >
                                −
                              </button>
                              <span style={{ minWidth: 20, textAlign: "center", fontSize: 13, fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>
                                {qty}
                              </span>
                              <button
                                type="button"
                                className="de-stepper-btn-dark"
                                aria-label={"Add one " + kit.name}
                                onClick={() => setKitQty(kit.id, 1)}
                              >
                                +
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <div style={{ fontSize: 11, color: "rgba(255,255,255,0.56)" }}>
                    Note: The 30-day money-back guarantee applies to managed services only (not hardware or kits).
                  </div>
                </div>
              </>
            )}

            {state.mode === "guided" && state.step === 5 && (
              <>
                <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12 }}>
                  <div>
                    <p className="de-store-eyebrow">Step 05 · Review &amp; Request Quote</p>
                    <h1 className="de-store-heading">
                      {submittedRef ? "Your build is with Digerati Experts." : "Confirm your details for final pricing."}
                    </h1>
                    <p className="de-store-sub">
                      {submittedRef
                        ? "We have received your build and will follow up directly with your confirmed scope and quote."
                        : "No card required and nothing is billed today. Digerati Experts reviews your environment and confirms final pricing first."}
                    </p>
                  </div>
                  <StepBadge index={5} active />
                </div>

                {submittedRef ? (
                  <div
                    style={{
                      borderRadius: 16,
                      padding: 24,
                      background: "rgba(18, 18, 25, 0.9)",
                      border: "1px solid rgba(232, 184, 75, 0.45)",
                      display: "flex",
                      flexDirection: "column",
                      gap: 12,
                    }}
                  >
                    <span className="de-store-selected-tag" style={{ alignSelf: "flex-start" }}>
                      Quote Request Received
                    </span>
                    <div style={{ fontSize: 22, fontWeight: 700, color: "#ffffff" }}>
                      Reference: {submittedRef}
                    </div>
                    <p style={{ fontSize: 13.5, lineHeight: 1.5, color: "rgba(255,255,255,0.78)", margin: 0 }}>
                      Your {estimate.plan.label} build for {estimate.users} users and {estimate.sites}{" "}
                      {estimate.sites === 1 ? "site" : "sites"} ({industry.label}) has been logged for{" "}
                      <strong>{contact.company}</strong>. Need to talk right away? Call us at{" "}
                      <a href={DE_PHONE_HREF} style={{ color: "#e8b84b", textDecoration: "underline" }}>
                        {DE_PHONE_DISPLAY}
                      </a>
                      .
                    </p>
                    <div>
                      <button
                        type="button"
                        onClick={() => {
                          setSubmittedRef(null);
                          setStep(1);
                        }}
                        style={{
                          appearance: "none",
                          border: "1px solid rgba(255,255,255,0.22)",
                          background: "rgba(255,255,255,0.06)",
                          color: "#ffffff",
                          borderRadius: 10,
                          padding: "9px 14px",
                          fontSize: 12.5,
                          fontWeight: 600,
                          cursor: "pointer",
                        }}
                      >
                        Adjust Build
                      </button>
                    </div>
                  </div>
                ) : (
                  <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                  <div
                    className="de-store-review-summary"
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
                      gap: 10,
                      padding: "12px 16px",
                      borderRadius: 14,
                      background: "rgba(18, 18, 25, 0.86)",
                      border: "1px solid rgba(232, 184, 75, 0.28)",
                    }}
                  >
                    <div>
                      <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase", color: "#e8b84b" }}>Plan</div>
                      <div style={{ fontSize: 13.5, fontWeight: 700, color: "#ffffff", marginTop: 2 }}>{estimate.plan.label}</div>
                    </div>
                    <div>
                      <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase", color: "#e8b84b" }}>Industry &amp; Team</div>
                      <div style={{ fontSize: 13.5, fontWeight: 700, color: "#ffffff", marginTop: 2 }}>{industry.label} · {estimate.users}u / {estimate.sites}s</div>
                    </div>
                    <div>
                      <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase", color: "#e8b84b" }}>Add-ons &amp; Kits</div>
                      <div style={{ fontSize: 13.5, fontWeight: 700, color: "#ffffff", marginTop: 2 }}>{selectedAddonsSummary}</div>
                    </div>
                    <div>
                      <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase", color: "#e8b84b" }}>Monthly Estimate</div>
                      <div style={{ fontSize: 13.5, fontWeight: 700, color: "#e8b84b", marginTop: 2 }}>
                        {estimate.monthlyEstimate !== null ? formatPrice(estimate.monthlyEstimate) + "/mo est." : "Estimate after review"}
                      </div>
                    </div>
                  </div>
                  <form
                    onSubmit={handleFormSubmit}
                    style={{
                      borderRadius: 16,
                      padding: 20,
                      background: "rgba(18, 18, 25, 0.9)",
                      border: "1px solid rgba(255,255,255,0.13)",
                      display: "flex",
                      flexDirection: "column",
                      gap: 12,
                    }}
                  >
                    <div className="de-store-form-grid">
                      <div className="de-store-field">
                        <label htmlFor="store-name">Full Name *</label>
                        <input
                          id="store-name"
                          className="de-store-input"
                          type="text"
                          required
                          placeholder="Jordan Rivera"
                          value={contact.fullName}
                          onChange={(e) => setContact((c) => ({ ...c, fullName: e.target.value }))}
                        />
                      </div>
                      <div className="de-store-field">
                        <label htmlFor="store-email">Work Email *</label>
                        <input
                          id="store-email"
                          className="de-store-input"
                          type="email"
                          required
                          placeholder="jordan@yourcompany.com"
                          value={contact.email}
                          onChange={(e) => setContact((c) => ({ ...c, email: e.target.value }))}
                        />
                      </div>
                      <div className="de-store-field">
                        <label htmlFor="store-company">Company *</label>
                        <input
                          id="store-company"
                          className="de-store-input"
                          type="text"
                          required
                          placeholder="Desert Peak Law PLLC"
                          value={contact.company}
                          onChange={(e) => setContact((c) => ({ ...c, company: e.target.value }))}
                        />
                      </div>
                      <div className="de-store-field">
                        <label htmlFor="store-phone">Phone *</label>
                        <input
                          id="store-phone"
                          className="de-store-input"
                          type="tel"
                          required
                          placeholder="(480) 555-0199"
                          value={contact.phone}
                          onChange={(e) => setContact((c) => ({ ...c, phone: e.target.value }))}
                        />
                      </div>
                      <div className="de-store-field">
                        <label htmlFor="store-state">Primary State *</label>
                        <select
                          id="store-state"
                          className="de-store-select"
                          value={contact.serviceState}
                          onChange={(e) => setContact((c) => ({ ...c, serviceState: e.target.value }))}
                        >
                          {STORE_STATE_OPTIONS.map((opt) => (
                            <option key={opt.code} value={opt.code}>
                              {opt.name} ({opt.code})
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="de-store-field">
                        <label htmlFor="store-notes">Optional Notes (Timeline, current setup)</label>
                        <input
                          id="store-notes"
                          className="de-store-input"
                          type="text"
                          placeholder="e.g., Target start next month, 2 new hires joining"
                          value={contact.notes}
                          onChange={(e) => setContact((c) => ({ ...c, notes: e.target.value }))}
                        />
                      </div>
                    </div>

                    {turnstileNode}

                    {isBlockedStoreState(contact.serviceState) && (
                      <div style={{ fontSize: 12, color: "#f6b365", background: "rgba(246,179,101,0.12)", border: "1px solid rgba(246,179,101,0.35)", borderRadius: 10, padding: "8px 12px" }}>
                        {STORE_STATE_BLOCKLIST_NOTICE}
                      </div>
                    )}

                    {submitError && !isBlockedStoreState(contact.serviceState) && (
                      <div role="alert" style={{ fontSize: 12, color: "#ff8ba7", background: "rgba(211,18,106,0.14)", border: "1px solid rgba(211,18,106,0.4)", borderRadius: 10, padding: "8px 12px" }}>
                        {submitError}
                      </div>
                    )}

                    <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 8, paddingTop: 6, borderTop: "1px solid rgba(255,255,255,0.1)", fontSize: 11, color: "rgba(255,255,255,0.62)" }}>
                      <span>Estimates only — DE confirms final pricing before anything is billed.</span>
                      <span>30-day money-back guarantee applies to managed services only (not hardware or kits).</span>
                    </div>
                  </form>
                  </div>
                )}
              </>
            )}

            {/* MODE 2: SERVICES */}
            {state.mode === "services" && (
              <>
                <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12 }}>
                  <div>
                    <p className="de-store-eyebrow">Managed Services &amp; Security Add-ons</p>
                    <h1 className="de-store-heading">Digerati Experts ProActive Services.</h1>
                    <p className="de-store-sub">
                      Select your managed operating tier and layer optional security or continuity programs directly into your live estimate.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={toggleGcch}
                    style={{
                      appearance: "none",
                      border: state.gcchEnabled ? "1px solid #e8b84b" : "1px solid rgba(255,255,255,0.18)",
                      background: state.gcchEnabled ? "rgba(232,184,75,0.15)" : "rgba(255,255,255,0.05)",
                      color: state.gcchEnabled ? "#e8b84b" : "rgba(255,255,255,0.8)",
                      borderRadius: 999,
                      padding: "6px 12px",
                      fontSize: 11,
                      fontWeight: 700,
                      cursor: "pointer",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {state.gcchEnabled ? "✓ GCC High Tiers On" : "Need GCC High?"}
                  </button>
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                  <div className="de-store-plan-grid">
                    {plans.map((plan) => {
                      const selected = state.planId === plan.id;
                      return (
                        <button
                          key={plan.id}
                          type="button"
                          className={"de-store-plan-card" + (selected ? " is-selected" : "")}
                          onClick={() => selectPlan(plan.id)}
                        >
                          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                            <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase", color: "#e8b84b" }}>
                              {plan.shortTier}
                            </span>
                            <div style={{ fontSize: 17, fontWeight: 700 }}>{plan.label}</div>
                            <div style={{ fontSize: 12, fontWeight: 600, color: "#e8b84b" }}>
                              {plan.userRate !== null && plan.siteMinimum !== null
                                ? formatPrice(plan.userRate) + "/user est. · " + formatPrice(plan.siteMinimum) + "/site min"
                                : "Estimate after review"}
                            </div>
                            <p style={{ fontSize: 11.5, lineHeight: 1.4, color: "rgba(255,255,255,0.68)", margin: 0 }}>
                              {plan.summary}
                            </p>
                          </div>
                          <div style={{ fontSize: 12, fontWeight: 700, color: selected ? "#e8b84b" : "#ffffff" }}>
                            {selected ? "✓ Active in Build" : "Select Plan →"}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  <div className="de-store-plan-grid">
                    {STORE_SERVICE_ADDONS.map((addon) => {
                      const isMdr = addon.id === "mdr-24x7";
                      const included = isMdr && estimate.mdrIncluded;
                      const active = isMdr
                        ? state.mdrAddon
                        : state.extraAddons.includes(addon.id as Exclude<StoreAddonId, "mdr-24x7">);
                      return (
                        <div
                          key={addon.id}
                          className={"de-store-kit-card" + (active || included ? " is-active" : "")}
                          style={{ padding: "14px 16px" }}
                        >
                          <div>
                            <div style={{ display: "flex", justifyContent: "space-between", gap: 6, marginBottom: 4 }}>
                              <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", color: "#e8b84b" }}>
                                {addon.cadence}
                              </span>
                              <span style={{ fontSize: 10.5, color: "rgba(255,255,255,0.6)" }}>
                                {included ? "Included" : addon.priceLabel}
                              </span>
                            </div>
                            <div style={{ fontSize: 14.5, fontWeight: 700, color: "#ffffff" }}>{addon.name}</div>
                            <p style={{ fontSize: 11.5, lineHeight: 1.38, color: "rgba(255,255,255,0.68)", margin: "4px 0 0" }}>
                              {addon.description}
                            </p>
                          </div>
                          <button
                            type="button"
                            disabled={included}
                            onClick={() => {
                              if (isMdr) {
                                updateState((prev) => ({ ...prev, mdrAddon: !prev.mdrAddon }));
                              } else {
                                toggleExtraAddon(addon.id as Exclude<StoreAddonId, "mdr-24x7">);
                              }
                            }}
                            style={{
                              appearance: "none",
                              borderRadius: 9,
                              padding: "7px 10px",
                              fontSize: 12,
                              fontWeight: 700,
                              cursor: included ? "default" : "pointer",
                              border: active || included ? "1px solid #e8b84b" : "1px solid rgba(255,255,255,0.2)",
                              background: active || included ? "rgba(232,184,75,0.16)" : "rgba(255,255,255,0.06)",
                              color: active || included ? "#e8b84b" : "#ffffff",
                            }}
                          >
                            {included ? "Included in Plan" : active ? "✓ Added to Build" : "+ Add to Build"}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </>
            )}

            {/* MODE 3: KITS & GEAR */}
            {state.mode === "kits" && (
              <>
                <div>
                  <p className="de-store-eyebrow">Ready-to-Work Kits &amp; Gear</p>
                  <h1 className="de-store-heading">Standardized DE hardware, pre-configured before it lands.</h1>
                  <p className="de-store-sub">
                    Add kits directly to your build. Digerati Experts confirms exact specs, lead times, and final pricing before anything is ordered.
                  </p>
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                  <div className="de-store-kit-grid">
                    {STORE_KITS.map((kit) => {
                      const qty = state.kits[kit.id] ?? 0;
                      return (
                        <div key={kit.id} className={"de-store-kit-card" + (qty > 0 ? " is-active" : "")}>
                          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                              <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase", color: "#e8b84b" }}>
                                {kit.category}
                              </span>
                              <span style={{ fontSize: 11, color: "rgba(255,255,255,0.68)" }}>{kit.priceLabel}</span>
                            </div>
                            <div style={{ fontSize: 16, fontWeight: 700, color: "#ffffff" }}>{kit.name}</div>
                            <p style={{ fontSize: 12, lineHeight: 1.4, color: "rgba(255,255,255,0.7)", margin: 0 }}>
                              {kit.tagline}
                            </p>
                            <ul className="de-store-plan-list">
                              {kit.deliverables.map((d) => (
                                <li key={d}>
                                  <span style={{ color: "#e8b84b" }}>•</span>
                                  <span>{d}</span>
                                </li>
                              ))}
                            </ul>
                          </div>

                          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", paddingTop: 10, borderTop: "1px solid rgba(255,255,255,0.1)" }}>
                            <span style={{ fontSize: 12, fontWeight: 600, color: qty > 0 ? "#e8b84b" : "rgba(255,255,255,0.68)" }}>
                              {qty > 0 ? qty + " in Your Build" : "Add to Build"}
                            </span>
                            <div style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                              <button
                                type="button"
                                className="de-stepper-btn-dark"
                                aria-label={"Decrease " + kit.name}
                                onClick={() => setKitQty(kit.id, -1)}
                              >
                                −
                              </button>
                              <span style={{ minWidth: 20, textAlign: "center", fontSize: 13, fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>
                                {qty}
                              </span>
                              <button
                                type="button"
                                className="de-stepper-btn-dark"
                                aria-label={"Increase " + kit.name}
                                onClick={() => setKitQty(kit.id, 1)}
                              >
                                +
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <div style={{ fontSize: 11, color: "rgba(255,255,255,0.56)" }}>
                    Chandler, Arizona · Digerati Experts · 30-day money-back guarantee applies to managed services only (not hardware or kits).
                  </div>
                </div>
              </>
            )}
          </div>
        </main>

        {/* Right Pinned Warm Architectural Ivory Rail (Desktop) */}
        <aside className="de-store-rail" aria-label="Live build estimate">
          {renderRailContent()}

          <div className="de-store-rail-actions">
            <button
              type="button"
              className="de-btn-back"
              disabled={state.mode === "guided" && state.step === 1}
              onClick={goBack}
            >
              ← Back
            </button>
            <button
              type="button"
              className="de-btn-primary"
              disabled={submitting || (state.mode === "guided" && state.step === 5 && Boolean(submittedRef))}
              onClick={handlePrimaryAction}
            >
              {primaryCtaLabel}
            </button>
          </div>
        </aside>
      </div>

      {/* Mobile Sticky Bottom Estimate Bar */}
      <div className="de-mobile-bar">
        {(state.mode !== "guided" || state.step > 1) && (
          <button
            type="button"
            className="de-mobile-back"
            onClick={goBack}
            aria-label={state.mode !== "guided" ? "Back to Guided Build" : "Back to previous step"}
            data-testid="store-mobile-back"
          >
            ← Back
          </button>
        )}
        <button
          type="button"
          onClick={() => setMobileSheetOpen(true)}
          style={{
            appearance: "none",
            border: 0,
            background: "transparent",
            textAlign: "left",
            padding: 0,
            cursor: "pointer",
          }}
        >
          <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", color: "#8f6d1e" }}>
            Your Build · {estimate.users}u · {estimate.sites}s ▲
          </div>
          <div style={{ fontSize: 17, fontWeight: 800, color: "#141418", fontVariantNumeric: "tabular-nums" }}>
            {estimate.monthlyEstimate !== null ? formatPrice(estimate.monthlyEstimate) + "/mo est." : "Estimate after review"}
          </div>
        </button>

        <button
          type="button"
          className="de-btn-primary"
          style={{ padding: "10px 16px" }}
          disabled={submitting}
          onClick={handlePrimaryAction}
        >
          {primaryCtaLabel}
        </button>
      </div>

      {/* Mobile Expandable Ivory Build Sheet */}
      {mobileSheetOpen && (
        <div
          className="de-mobile-sheet-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Your Build estimate"
          onClick={() => setMobileSheetOpen(false)}
        >
          <div className="de-mobile-sheet" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "flex-end" }}>
              <button
                type="button"
                onClick={() => setMobileSheetOpen(false)}
                style={{
                  appearance: "none",
                  border: "1px solid #dfd7cc",
                  background: "#ffffff",
                  color: "#141418",
                  borderRadius: 999,
                  padding: "4px 12px",
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                Done ✕
              </button>
            </div>
            {renderRailContent()}
          </div>
        </div>
      )}
    </div>
  );
}
