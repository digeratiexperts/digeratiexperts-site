import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { Helmet } from "react-helmet-async";
import { Link } from "wouter";
import DiagnosticFirstPanel from "@/components/store/DiagnosticFirstPanel";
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
  STORE_COVERAGE_AREAS,
  STORE_COVERAGE_NOTE,
  coverageForStoreBuild,
  type GuidedStep,
  type StoreAddonId,
  type StoreAppMode,
  type StoreAppState,
  type StoreGoalId,
  type StoreIndustryId,
  type StoreKitId,
  type StorePlanId,
  type StoreQuoteContact,
} from "./storeAppModel";
import { getScenarioById, type SolutionScenario } from "@/data/solutionScenarios";
import StoreReasonRail, { DESCRIBE_OWN } from "./StoreReasonRail";
import StoreConcierge, { applyConciergeToStoreState, type ConciergeAnswers } from "./StoreConcierge";
import "./storeApp.css";
import TurnstileWidget, { turnstileActive } from "@/components/TurnstileWidget";
import Prop65Warning from "@/components/store/Prop65Warning";
import { BuildDrawer, BuildStatCard, mdrStatusLabel } from "./StoreBuildSummary";
import StoreTierShowcase from "./StoreTierShowcase";
import "./storeConcepts.css";
import "./storeInterviewer.css";
import "./storeReasons.css";
import "./storeConcierge.css";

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
  // Guided Build is the Interviewer until the visitor reaches Review & Quote.
  const [interviewOpen, setInterviewOpen] = useState(true);
  const [servicesTab, setServicesTab] = useState<"situations" | "plans">("situations");
  const [reasonUndo, setReasonUndo] = useState<{ label: string; reasons: string[]; customReason: string } | null>(null);
  const onConciergeAnswers = useCallback((answers: ConciergeAnswers) => {
    if (Object.values(answers).every((v) => v === null)) return;
    setState((prev) => applyConciergeToStoreState(prev, answers));
  }, []);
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

  const interviewActive = state.mode === "guided" && interviewOpen;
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
    if (mode === "guided") setInterviewOpen(true);
    setState((prev) => ({ ...prev, mode }));
  }, []);

  const setStep = useCallback((step: GuidedStep) => {
    setInterviewOpen(step !== 5);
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

  const selectPlan = useCallback((planId: StorePlanId) => {
    setState((prev) => ({
      ...prev,
      planId,
      planManuallyPicked: true,
    }));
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

  const toggleReason = useCallback((scenario: SolutionScenario) => {
    setState((prev) => {
      const on = prev.reasons.includes(scenario.id);
      setReasonUndo({
        label: (on ? "Removed " : "Added ") + scenario.title,
        reasons: prev.reasons,
        customReason: prev.customReason,
      });
      return {
        ...prev,
        reasons: on ? prev.reasons.filter((id) => id !== scenario.id) : [...prev.reasons, scenario.id],
      };
    });
  }, []);

  const toggleCustomReason = useCallback(() => {
    setState((prev) => {
      const on = prev.reasons.includes(DESCRIBE_OWN);
      setReasonUndo({
        label: (on ? "Removed" : "Added") + " Describe your own",
        reasons: prev.reasons,
        customReason: prev.customReason,
      });
      return {
        ...prev,
        reasons: on ? prev.reasons.filter((id) => id !== DESCRIBE_OWN) : [...prev.reasons, DESCRIBE_OWN],
      };
    });
  }, []);

  const setCustomReason = useCallback((text: string) => {
    setState((prev) => ({ ...prev, customReason: text.slice(0, 400) }));
  }, []);

  const removeReason = useCallback((id: string) => {
    setState((prev) => {
      setReasonUndo({ label: "Removed a reason", reasons: prev.reasons, customReason: prev.customReason });
      return { ...prev, reasons: prev.reasons.filter((r) => r !== id) };
    });
  }, []);

  const undoReason = useCallback(() => {
    setReasonUndo((u) => {
      if (u) setState((prev) => ({ ...prev, reasons: u.reasons, customReason: u.customReason }));
      return null;
    });
  }, []);

  const toggleExtraAddon = useCallback((addonId: Exclude<StoreAddonId, "mdr-addon">) => {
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
    if (state.step === 5 && !interviewOpen) {
      setInterviewOpen(true);
      return;
    }
    if (state.step > 1) {
      setStep((state.step - 1) as GuidedStep);
    }
  }, [state.mode, state.step, interviewOpen, setMode, setStep]);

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
    if (interviewActive) {
      setStep(5);
      return;
    }
    if (state.mode !== "guided") {
      setStep(5);
      return;
    }
    if (state.step < 5) {
      setStep((state.step + 1) as GuidedStep);
      return;
    }
    void submitQuote();
  }, [interviewActive, state.mode, state.step, setStep, submitQuote]);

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

  const reviewReasons = useMemo(() => {
    return state.reasons.map((id) => {
      if (id === DESCRIBE_OWN) {
        const text = state.customReason.trim();
        return text ? "In your words: " + text : "Described in your own words";
      }
      return getScenarioById(id)?.title ?? id;
    });
  }, [state.reasons, state.customReason]);

  const reviewKitsAndAddons = useMemo(() => {
    const items: string[] = [];
    if (estimate.mdrIncluded) items.push("24/7 MDR included");
    else if (estimate.mdrAddonSelected) items.push("24/7 MDR available as a paid add-on (estimate after review)");
    for (const a of STORE_SERVICE_ADDONS) {
      if (a.id !== "mdr-addon" && state.extraAddons.includes(a.id as Exclude<StoreAddonId, "mdr-addon">)) items.push(a.name);
    }
    for (const k of STORE_KITS) {
      const q = state.kits[k.id] ?? 0;
      if (q > 0) items.push(k.name + " x " + q);
    }
    return items;
  }, [estimate.mdrIncluded, estimate.mdrAddonSelected, state.extraAddons, state.kits]);

  const selectedAddonsSummary = useMemo(() => {
    const items: string[] = [];
    if (estimate.mdrIncluded) items.push("24/7 MDR included");
    else if (estimate.mdrAddonSelected) items.push("24/7 MDR available as a paid add-on");
    if (state.extraAddons.length > 0) items.push(state.extraAddons.length + " service add-on" + (state.extraAddons.length > 1 ? "s" : ""));
    if (estimate.totalKitCount > 0) items.push(estimate.totalKitCount + " kit" + (estimate.totalKitCount > 1 ? "s" : ""));
    return items.length > 0 ? items.join(" · ") : "None selected";
  }, [estimate.mdrIncluded, estimate.mdrAddonSelected, estimate.totalKitCount, state.extraAddons.length]);

  const primaryCtaLabel =
    interviewActive
      ? "Review & Request Quote →"
      : state.mode !== "guided"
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
            {/* Concept 4: frosted stat summary + collapsible build drawer */}
      <BuildStatCard
        compact
        monthlyFigure={
          estimate.monthlyEstimate !== null ? formatPrice(estimate.monthlyEstimate) + "/mo est." : "Estimate after review"
        }
        planLabel={estimate.plan.label}
        users={estimate.users}
        sites={estimate.sites}
        mdrStatus={mdrStatusLabel(estimate.mdrIncluded, estimate.mdrAddonSelected)}
        testId="rail-stat-card"
      />
      <BuildDrawer testId="rail-build-drawer">
        <div className="de-rail-drawer-lines">
          <div><span>Industry</span><strong>{industry.label}</strong></div>
          <div><span>Plan</span><strong>{estimate.plan.label}{state.gcchEnabled ? " (Microsoft GCC High)" : ""}</strong></div>
          <div><span>Add-ons &amp; kits</span><strong>{selectedAddonsSummary}</strong></div>
          {reviewReasons.length > 0 && (
            <div><span>Solving</span><strong>{reviewReasons.join("; ")}</strong></div>
          )}
          {estimate.annualEstimate !== null && (
            <div><span>Annual estimate</span><strong>{formatPrice(estimate.annualEstimate)}/yr est.</strong></div>
          )}
          <p>Estimates only. DE confirms final pricing before anything is billed.</p>
          <p>30-day money-back guarantee applies to managed services only (not hardware or kits).</p>
        </div>
      </BuildDrawer>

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
          {estimate.plan.id === recommendedId && state.reasons.length === 0 && (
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
            <div style={{ fontSize: 12.5, fontWeight: 700, color: "#141418" }}>24/7 MDR available as a paid add-on</div>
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
              aria-label="Toggle 24/7 MDR available as a paid add-on"
              className={"de-toggle" + (state.mdrAddon ? " is-on" : "")}
              onClick={() => updateState((prev) => ({ ...prev, mdrAddon: !prev.mdrAddon }))}
            />
          )}
        </div>
      </div>

      {/* In This Build Summary */}
      {state.reasons.length === 0 && !reasonUndo && (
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

      )}

      {/* Reasons picked from the white reason cards */}
      {(state.reasons.length > 0 || reasonUndo) && (
        <div className="de-ivory-card de-rail-reasons" data-testid="rail-reasons">
          {reasonUndo && (
            <div className="de-rail-undo">
              <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{reasonUndo.label}</span>
              <button type="button" onClick={undoReason} data-testid="reason-undo">Undo</button>
            </div>
          )}
          {state.reasons.length > 0 && (
            <>
              <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase", color: "#736c62" }}>
                Solving for you
              </div>
              {state.reasons.slice(0, 1).map((id) => {
                const sc = getScenarioById(id);
                const label = id === DESCRIBE_OWN ? state.customReason.trim() || "Describe your own" : sc?.title ?? id;
                return (
                  <div key={id} className="de-rail-reason">
                    <span style={{ fontWeight: 700, color: "#141418" }}>{label}</span>
                    <button type="button" onClick={() => removeReason(id)} aria-label={"Remove " + label}>Remove</button>
                  </div>
                );
              })}
              {state.reasons.length > 1 && (
                <div style={{ fontSize: 11, color: "#736c62" }}>+{state.reasons.length - 1} more in your build</div>
              )}
            </>
          )}
        </div>
      )}

      {/* Coverage map */}
      <div className="de-ivory-card de-coverage" data-testid="rail-coverage">
        <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase", color: "#736c62" }}>
          Coverage map
        </div>
        <div className="de-coverage-pills">
          {STORE_COVERAGE_AREAS.map((a) => {
            const on = coverageForStoreBuild(state)[a.id];
            return (
              <span key={a.id} className={"de-coverage-pill" + (on ? " is-covered" : "")} title={on ? a.label + ": covered by your build" : a.label + ": not covered yet"}>
                {on ? "✓ " : ""}{a.label}
              </span>
            );
          })}
        </div>
        <div className="de-coverage-note">Coverage areas only, not a security score.</div>
        <div className="de-rail-why">
          <strong>Why we recommended this:</strong>{" "}
          {state.reasons.filter((r) => r !== DESCRIBE_OWN).length > 0
            ? "you picked " +
              state.reasons
                .filter((r) => r !== DESCRIBE_OWN)
                .map((r) => "“" + (getScenarioById(r)?.title ?? r) + "”")
                .slice(0, 2)
                .join(" and ") +
              ", and "
            : ""}
          {estimate.plan.label} fits {estimate.users} {estimate.users === 1 ? "person" : "people"} across {estimate.sites}{" "}
          {estimate.sites === 1 ? "location" : "locations"}.
        </div>
      </div>

      {/* Risk & cost of inaction comes before annualized tier numbers */}
      <div className="de-ivory-card" data-testid="rail-risk-first" style={{ padding: "10px 14px", fontSize: 11.5, lineHeight: 1.4, color: "#524c44" }}>
        <strong style={{ color: "#141418" }}>Risk &amp; cost of inaction first.</strong>{" "}
        Start with a diagnostic — Security Snapshot $249 est., Quick Security Posture $299 est., or Cybersecurity Risk Assessment $2,500 est. — before comparing annual plan estimates.
        {estimate.users <= 6 && (
          <div style={{ marginTop: 4 }}>
            {estimate.users <= 3
              ? "1–3 users: DE Essentials Monitoring $500/site/mo est."
              : "4–6 users: Custom Buildout from $750/site/mo est."}
          </div>
        )}
        <div style={{ marginTop: 8, paddingTop: 7, borderTop: "1px solid #f0eae1", fontSize: 10.5, lineHeight: 1.35, color: "#736c62" }}>
          Estimates only — DE confirms final pricing before anything is billed.
        </div>
        <a
          href="/store-v3/checkout"
          data-testid="store-v3-open-checkout"
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginTop: 10,
            padding: "9px 12px",
            borderRadius: 10,
            background: "#141418",
            color: "#f4d37d",
            fontSize: 12.5,
            fontWeight: 700,
            textDecoration: "none",
          }}
        >
          <span>Checkout &amp; MSP TechPoints</span>
          <span aria-hidden="true">→</span>
        </a>
      </div>
    </div>
  );

  const handleFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    void submitQuote();
  };

  return (
    <div className="de-store-app de-store-v3" data-testid="de-store-app-v3">
      <Helmet>
        <title>Store | Digerati Experts — Managed IT, Security & Ready-to-Work Kits</title>
        <meta
          name="description"
          content="Build your Digerati Experts managed IT, cybersecurity, and ready-to-work hardware kit estimate in minutes. Chandler, Arizona."
        />
      </Helmet>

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
                { id: "guided", label: "Interviewer" },
                { id: "services", label: "Services" },
                { id: "kits", label: "Kits & Gear" },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                className={"de-store-mode-btn" + (state.mode === item.id ? " is-active" : "")}
                onClick={() => setMode(item.id)}
              >
                {item.label}
              </button>
            ))}
          </nav>

          {state.mode === "guided" && (
            <div className="de-store-progress" aria-label="Guided build progress">
              <span className="de-store-progress-count">{interviewActive ? "Interview" : "0" + state.step + " / 05"}</span>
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
                    onClick={() => {
                      if (m.step === 5) setStep(5);
                      else {
                        setInterviewOpen(true);
                        setState((prev) => ({ ...prev, mode: "guided" }));
                      }
                    }}
                  />
                ))}
              </div>
              <span className="de-store-progress-label">
                {interviewActive ? "Questions" : STORE_STEP_META[state.step - 1]?.label}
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
      {state.mode === "guided" && !interviewActive && (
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
                onClick={() => {
                      if (m.step === 5) setStep(5);
                      else {
                        setInterviewOpen(true);
                        setState((prev) => ({ ...prev, mode: "guided" }));
                      }
                    }}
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

          <div className={"de-store-stage-inner" + (state.mode !== "guided" || state.step === 5 ? " is-packed" : "")}>
            {/* MODE 1: GUIDED BUILD */}
            <div className="de-cc-host" hidden={!interviewActive} style={interviewActive ? { display: "flex", flexDirection: "column", flex: 1, minHeight: 0 } : undefined}>
              <StoreConcierge
                state={state}
                active={interviewActive}
                onAnswersChange={onConciergeAnswers}
                onFinish={() => setStep(5)}
                onBrowsePlans={() => {
                  setServicesTab("plans");
                  setMode("services");
                }}
              />
            </div>

            {!interviewActive && state.mode === "guided" && state.step === 1 && (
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

            {!interviewActive && state.mode === "guided" && state.step === 2 && (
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

            {!interviewActive && state.mode === "guided" && state.step === 3 && (
              <>
                <DiagnosticFirstPanel users={estimate.users} sites={estimate.sites} />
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

                  {/* MDR add-on strip */}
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
                        24/7 MDR available as a paid add-on
                      </div>
                      <div style={{ fontSize: 11.5, color: "rgba(255,255,255,0.66)" }}>
                        {estimate.mdrIncluded
                          ? "Already included in " + estimate.plan.label + " at no extra add-on toggle."
                          : "24/7 MDR available as a paid add-on on Office and Business (estimate after review)."}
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
                        aria-label="Toggle 24/7 MDR available as a paid add-on on coverage step"
                        className={"de-toggle de-toggle-dark" + (state.mdrAddon ? " is-on" : "")}
                        onClick={() => updateState((prev) => ({ ...prev, mdrAddon: !prev.mdrAddon }))}
                      />
                    )}
                  </div>
                </div>
              </>
            )}

            {!interviewActive && state.mode === "guided" && state.step === 4 && (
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
                            <Prop65Warning prop65Warning={kit.prop65Warning} />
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

            {state.mode === "guided" && state.step === 5 && !interviewActive && (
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
                  <div className="de-step05-topbar">
                    <button
                      type="button"
                      className="de-step05-back"
                      onClick={goBack}
                      data-testid="step05-mobile-back"
                    >
                      ← Back
                    </button>
                  </div>
                  <BuildStatCard
                    monthlyFigure={
                      estimate.monthlyEstimate !== null ? formatPrice(estimate.monthlyEstimate) + "/mo est." : "Estimate after review"
                    }
                    planLabel={estimate.plan.label + (state.gcchEnabled ? " (Microsoft GCC High)" : "")}
                    users={estimate.users}
                    sites={estimate.sites}
                    mdrStatus={mdrStatusLabel(estimate.mdrIncluded, estimate.mdrAddonSelected)}
                    testId="step05-stat-card"
                  />
                  <div className="de-cc-review-tiers" data-testid="step05-tier-switcher">
                    <p className="de-cc-review-tiers-label">Compare plans · tap a tier to switch</p>
                    <StoreTierShowcase
                      plans={plans}
                      activePlanId={state.planId}
                      recommendedPlanId={recommendedId}
                      users={estimate.users}
                      sites={estimate.sites}
                      onSelect={selectPlan}
                    />
                  </div>
                  <BuildDrawer testId="step05-build-drawer">
                    <div className="de-review-detail" data-testid="step05-build-detail">
                      <div className="de-review-detail-col">
                        <div className="de-review-detail-label">Selected plan</div>
                        <ul className="de-review-reasons">
                          <li>{estimate.plan.label}{state.gcchEnabled ? " (Microsoft GCC High)" : ""} for {estimate.users} {estimate.users === 1 ? "user" : "users"} at {estimate.sites} {estimate.sites === 1 ? "site" : "sites"} · {industry.label}</li>
                          {reviewKitsAndAddons.map((label, i) => (
                            <li key={i}>{label}</li>
                          ))}
                        </ul>
                        <p className="de-review-muted">Estimates only. Digerati Experts confirms final pricing before anything is billed.</p>
                        <div className="de-review-detail-label" style={{ marginTop: 10 }}>What you asked DE to solve</div>
                        {reviewReasons.length > 0 ? (
                          <ul className="de-review-reasons">
                            {reviewReasons.map((label, i) => (
                              <li key={i}>{label}</li>
                            ))}
                          </ul>
                        ) : (
                          <p className="de-review-muted">No specific reason picked. Your answers guide the recommendation.</p>
                        )}
                        <p className="de-review-muted" style={{ marginTop: 10 }}>
                          30-day money-back guarantee applies to managed services only (not hardware or kits).
                        </p>
                      </div>
                      <div className="de-review-detail-col">
                        <div className="de-review-detail-label">What happens next</div>
                        <ol className="de-review-next">
                          <li>Send your request. No card is required and nothing is billed today.</li>
                          <li>A Digerati Experts engineer reviews your build and confirms scope and final pricing with you.</li>
                          <li>You decide. Nothing starts until you approve the confirmed quote.</li>
                        </ol>
                      </div>
                    </div>
                  </BuildDrawer>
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

                    {turnstileActive && (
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
                    )}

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
                    <p className="de-store-eyebrow">{servicesTab === "situations" ? "Situations · Choose a starting point" : "Managed Services & Security Add-ons"}</p>
                    <h1 className="de-store-heading">{servicesTab === "situations" ? "What are you trying to solve right now?" : "Digerati Experts ProActive Services."}</h1>
                    <p className="de-store-sub">
                      {servicesTab === "situations"
                        ? "Scroll sideways and pick the reason you need something. Your Build updates with the matching solutions."
                        : "Select your managed operating tier and layer optional security or continuity programs directly into your live estimate."}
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

                <div className="de-services-tabs" role="tablist" aria-label="Services views">
                  <button type="button" role="tab" aria-selected={servicesTab === "situations"} className={"de-services-tab" + (servicesTab === "situations" ? " is-active" : "")} onClick={() => setServicesTab("situations")} data-testid="services-tab-situations">
                    Situations
                  </button>
                  <button type="button" role="tab" aria-selected={servicesTab === "plans"} className={"de-services-tab" + (servicesTab === "plans" ? " is-active" : "")} onClick={() => setServicesTab("plans")} data-testid="services-tab-plans">
                    Plans &amp; add-ons
                  </button>
                </div>

                {servicesTab === "situations" && (
                  <StoreReasonRail
                    heading="Pick the reason you need something"
                    selected={state.reasons}
                    customReason={state.customReason}
                    onToggle={toggleReason}
                    onToggleCustom={toggleCustomReason}
                    onCustomReason={setCustomReason}
                  />
                )}

                {servicesTab === "plans" && (
                <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                  <StoreTierShowcase
                    plans={plans}
                    activePlanId={state.planId}
                    recommendedPlanId={recommendedId}
                    users={estimate.users}
                    sites={estimate.sites}
                    onSelect={selectPlan}
                  />

                  <div className="de-store-plan-grid">
                    {STORE_SERVICE_ADDONS.map((addon) => {
                      const isMdr = addon.id === "mdr-addon";
                      const included = isMdr && estimate.mdrIncluded;
                      const active = isMdr
                        ? state.mdrAddon
                        : state.extraAddons.includes(addon.id as Exclude<StoreAddonId, "mdr-addon">);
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
                                toggleExtraAddon(addon.id as Exclude<StoreAddonId, "mdr-addon">);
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

                )}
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
                            <Prop65Warning prop65Warning={kit.prop65Warning} />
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
      <div className={"de-mobile-bar" + (state.mode === "guided" && state.step === 5 && !interviewActive ? " is-step05" : "")}>
        {!interviewActive && !(state.mode === "guided" && state.step === 5) && (state.mode !== "guided" || state.step > 1) && (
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
        {!(state.mode === "guided" && state.step === 5 && !interviewActive) && (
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
        )}

        <button
          type="button"
          className="de-btn-primary"
          style={{ padding: "10px 16px" }}
          disabled={submitting}
          onClick={handlePrimaryAction}
        >
          {primaryCtaLabel === "Review & Request Quote →" ? (
            <>
              <span className="de-cta-full">Review &amp; Request Quote →</span>
              <span className="de-cta-compact">Review Quote →</span>
            </>
          ) : (
            primaryCtaLabel
          )}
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
