import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation } from "wouter";
import { Search, ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { MegaMenu } from "@/components/MegaMenu";
import { DigeratiEnhancedFooterSection } from "@/pages/sections/DigeratiEnhancedFooterSection";
import { useAnnouncer } from "@/components/AccessibleAnnouncer";
import { Door2Frame } from "@/components/store/door2/Door2Frame";
import { SolutionProfileForm } from "@/components/store/SolutionProfileForm";
import { LiveLine, UndoRow } from "@/components/store/door2/primitives";
import { ScenarioTile } from "@/components/store/door2/ScenarioTile";
import { SuggestionLine } from "@/components/store/door2/Guidance";
import { SolutionBar, SolutionRail, type SolutionChromeProps } from "@/components/store/door2/SolutionChrome";
import { useSEO } from "@/hooks/useSEO";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { useAttention } from "@/hooks/useStoreGuidance";
import { useSolutionDraft } from "@/hooks/useSolutionDraft";
import { curatedSolutionFamilies, type CuratedSolutionFamily } from "@/data/curatedSolutions";
import { composeScenario, SCENARIO_GROUPS, solutionScenarios, type ScenarioGroupId, type SolutionScenario } from "@/data/solutionScenarios";
import { BUSINESS_GOALS, familyPath, getFamilyById, SOLUTION_WORKSPACE_PATH, STORE_STEPS, type BusinessGoalId } from "@/lib/businessNeeds";
import { suggestRelationship, type RelationshipSuggestion } from "@/lib/solutionGuidance";
import {
  addDraftNeed,
  dismissHint,
  patchEnvironment,
  patchSolutionDraft,
  readSolutionDraft,
  removeDraftNeed,
  toggleDraftNeed,
  writeSolutionDraft,
  type SolutionEnvironment,
} from "@/lib/solutionDraft";
import { portalMarketplaceLoginUrl } from "@/lib/portalUrls";
import { PRIMARY_PHONE } from "@shared/companyContact";
import { estimateMonthly, formatPrice, pricingTiers } from "@/data/pricing";
import "./businessNeeds.css";
import { PhoneLink } from "@/components/PhoneLink";

/*
 * /store — Enter (docs/STORE-EXPERIENCE-SOURCE-OF-TRUTH.md §5.1).
 *
 * One object, Your Solution, assembles as the buyer answers plain questions.
 * This screen recognises the pressure (ten situations), sizes once (the
 * profile strip) and lets the buyer pick what hurts (thirteen families in
 * five goal groups). Every add is in place with a persistent Undo; nothing
 * toasts, nothing moves focus, and the one magenta action is the rail's or
 * bar's "Review Your Solution".
 *
 * Group shortcuts filter the situation gallery. Each service remains individually
 * addressable and can be added directly from the directory.
 */

type FamilyId = CuratedSolutionFamily["id"];

const RELATIONSHIP_HINT_ID = "relationship-suggestion";
const HANDLE_OUR_IT_PATH = "/solutions/proactive-ecosystem";
const SANCTIONED_CLOSE = "No payment is taken here. DE confirms package fit, scope, fulfillment, and pricing before commitment.";

const FAMILY_GOAL = new Map<string, (typeof BUSINESS_GOALS)[number]>(BUSINESS_GOALS.flatMap((goal) => goal.familyIds.map((id) => [id, goal] as const)));
const FAMILY_ORDER = BUSINESS_GOALS.flatMap((goal) => goal.familyIds);

const WHY_DE = [
  ["Who keeps the keys?", "You own the environment, the accounts and the documentation. We write down how your systems work so the information stays with your business."],
  ["What determines the quote?", "Your user, device and site counts help us size each service. We confirm the scope, delivery and pricing with you before you commit."],
  ["Can we keep our IT team?", "Yes. You can have your team run a package or agree with DE on a split of day-to-day responsibilities."],
] as const;

const WAYS: ReadonlyArray<{ id: "standalone" | "co_managed" | "unsure"; title: string; line: string; price: string; points: string[] }> = [
  {
    id: "standalone",
    title: "Standalone",
    line: "You or your IT provider run the service after setup.",
    price: "Standard price",
    points: [
      "DE designs, builds and hands over each package",
      "Set up remotely by DE unless you choose to do it yourself",
      "Implementation or support only when you select it",
      "Available for all 13 services",
    ],
  },
  {
    id: "co_managed",
    title: "Co-Managed",
    line: "Your IT team and DE agree on who handles each task.",
    price: "Preferred pricing",
    points: [
      "DE and your IT team share day-to-day operation",
      "A written record of who handles each task",
      "Preferred pricing where sharing reduces the workload",
      "Available for all 13 services",
    ],
  },
  {
    id: "unsure",
    title: "Help me choose",
    line: "Compare both options and ask DE for a recommendation.",
    price: "DE confirms",
    points: [
      "Both packages sized from your profile, side by side",
      "DE explains the recommendation",
      "Choose once for the whole solution, on the next step",
      "No payment here",
    ],
  },
];

function familyLabel(id: string): string {
  return getFamilyById(id)?.label ?? id;
}

function scenarioHint(scenario: SolutionScenario): RelationshipSuggestion | null {
  const hint = scenario.relationship;
  if (hint.suggest === "profile") return null;
  return { value: hint.suggest, reason: hint.reason };
}

/** Everything a buyer might type to find a family: its label, description and the public offer copy. */
const FAMILY_HAYSTACK: Record<FamilyId, string> = Object.fromEntries(
  curatedSolutionFamilies.map((family) => [
    family.id,
    [family.label, family.description, ...family.offers.flatMap((offer) => [offer.name, offer.summary, ...offer.outcomes, ...offer.includes])]
      .join(" ")
      .toLowerCase(),
  ]),
) as Record<FamilyId, string>;

type ScenarioMoment = {
  scenarioId: string;
  added: FamilyId[];
  suggestion: RelationshipSuggestion | null;
};

type FamilyUndo = {
  familyId: FamilyId;
  source?: string;
};

function FamilyCard({
  family,
  included,
  undo,
  onToggle,
  onUndo,
}: {
  family: CuratedSolutionFamily;
  included: boolean;
  undo: boolean;
  onToggle: () => void;
  onUndo: () => void;
}) {
  return (
    <li className="shop-service" data-testid={`family-card-${family.id}`} data-state={included ? "added" : "idle"}>
      <div>
        <h3><Link href={familyPath(family.id)}>{family.label}</Link></h3>
        <p>{family.description}</p>
      </div>
      <button
        type="button"
        className="d2-fcard__add"
        aria-pressed={included}
        onClick={onToggle}
        data-testid={`family-toggle-${family.id}`}
      >
        {included ? "Added ✓" : "Add need"}
      </button>
      {undo ? (
        <div className="d2-fcard__undo">
          <UndoRow text={`${family.label} removed`} onUndo={onUndo} testId={`family-undo-${family.id}`} />
        </div>
      ) : null}
    </li>
  );
}

export default function BusinessNeedsIndex() {
  useSEO({
    title: "Solve a Business Need | Digerati Experts",
    description: "Tell Digerati Experts what you have once, pick what needs attention, and hold a sized solution you can send for a real quote.",
    canonical: "/store",
  });

  const draft = useSolutionDraft();
  const { announce } = useAnnouncer();
  const [, navigate] = useLocation();
  const reducedMotion = useReducedMotion();

  const [query, setQuery] = useState("");
  const [goalFilter, setGoalFilter] = useState<BusinessGoalId | "all">("all");
  const [groupFilter, setGroupFilter] = useState<ScenarioGroupId | "all">("all");
  const galleryRef = useRef<HTMLUListElement>(null);

  const [scenarioMoment, setScenarioMoment] = useState<ScenarioMoment | null>(null);
  const [familyUndo, setFamilyUndo] = useState<FamilyUndo | null>(null);
  const [pulseKey, setPulseKey] = useState(0);
  // The sticky Your Solution pill is the forward action the buyer can see when they add (the rail sits far below).
  const pillAttention = useAttention(pulseKey);
  const [expandKey, setExpandKey] = useState(0);
  const [storageOk, setStorageOk] = useState(true);
  const timers = useRef<number[]>([]);

  // The page keeps working from memory when storage is blocked; it just says so.
  useEffect(() => {
    try {
      const probe = "de-store-probe";
      window.localStorage.setItem(probe, "1");
      window.localStorage.removeItem(probe);
    } catch {
      setStorageOk(false);
    }
  }, []);

  const clearTimers = useCallback(() => {
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current = [];
  }, []);
  useEffect(() => clearTimers, [clearTimers]);

  const familyIds = useMemo(() => draft.needs.map((need) => need.familyId), [draft.needs]);
  const includedIds = useMemo(() => new Set<string>(familyIds), [familyIds]);
  const dismissed = draft.dismissedHints.includes(RELATIONSHIP_HINT_ID);

  /* ---------------------------------------------------------------------- */
  /* Writes — every one in place, announced once, undoable                   */
  /* ---------------------------------------------------------------------- */

  const clearMoments = useCallback(() => {
    setScenarioMoment(null);
    setFamilyUndo(null);
  }, []);

  // The buyer can open the profile from the summary. Expanding a form above
  // the service list on add would shift the active row out of view.
  const afterAdd = useCallback(() => {
    setPulseKey((key) => key + 1);
  }, []);

  const setProfile = useCallback(<K extends keyof SolutionEnvironment>(key: K, value: SolutionEnvironment[K]) => {
    writeSolutionDraft(patchEnvironment(readSolutionDraft(), { [key]: value }));
  }, []);

  const startScenario = useCallback(
    (scenario: SolutionScenario) => {
      const compose = composeScenario(
        scenario,
        readSolutionDraft().needs.map((need) => need.familyId),
      );
      if (compose.add.length === 0) return;
      clearTimers();
      clearMoments();
      // The composed cells light in sequence (60ms); reduced motion lights them at once.
      compose.add.forEach((familyId, index) => {
        const run = () => addDraftNeed({ familyId, source: scenario.id });
        if (reducedMotion || index === 0) run();
        else timers.current.push(window.setTimeout(run, index * 60));
      });
      setScenarioMoment({ scenarioId: scenario.id, added: compose.add, suggestion: scenarioHint(scenario) });
      afterAdd();
      announce(`Added ${compose.add.map(familyLabel).join(", ")} to Your Solution`);
    },
    [afterAdd, announce, clearMoments, clearTimers, reducedMotion],
  );

  const undoScenario = useCallback(() => {
    if (!scenarioMoment) return;
    clearTimers();
    scenarioMoment.added.forEach((familyId) => removeDraftNeed(familyId));
    announce(`Removed ${scenarioMoment.added.map(familyLabel).join(", ")} from Your Solution`);
    setScenarioMoment(null);
  }, [announce, clearTimers, scenarioMoment]);

  const toggleFamily = useCallback(
    (family: CuratedSolutionFamily) => {
      clearTimers();
      clearMoments();
      const before = readSolutionDraft().needs.find((need) => need.familyId === family.id);
      const next = toggleDraftNeed(family.id);
      const nowIncluded = next.needs.some((need) => need.familyId === family.id);
      if (nowIncluded) {
        afterAdd();
        announce(`${family.label} added to Your Solution`);
      } else {
        setFamilyUndo(before?.source ? { familyId: family.id, source: before.source } : { familyId: family.id });
        announce(`${family.label} removed from Your Solution`);
      }
    },
    [afterAdd, announce, clearMoments, clearTimers],
  );

  const undoRemove = useCallback(() => {
    if (!familyUndo) return;
    addDraftNeed(familyUndo.source ? { familyId: familyUndo.familyId, source: familyUndo.source } : { familyId: familyUndo.familyId });
    setFamilyUndo(null);
    afterAdd();
    announce(`${familyLabel(familyUndo.familyId)} added to Your Solution`);
  }, [afterAdd, announce, familyUndo]);

  /** A suggestion is never applied without this click. */
  const applySuggestion = useCallback((value: RelationshipSuggestion["value"]) => {
    patchSolutionDraft({ deliveryPreference: value, suggestion: { value, accepted: true } });
  }, []);

  const declineSuggestion = useCallback((value: RelationshipSuggestion["value"]) => {
    dismissHint(RELATIONSHIP_HINT_ID);
    patchSolutionDraft({ suggestion: { value, accepted: false } });
  }, []);

  const scrollToProfile = useCallback(() => {
    setExpandKey((key) => key + 1);
    // html carries scroll-padding-top for the fixed nav, so a plain scrollIntoView lands clear of it.
    document.getElementById("profile")?.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "start" });
  }, [reducedMotion]);

  /* ---------------------------------------------------------------------- */
  /* Suggestions — shown with their reason; Use this / Not now              */
  /* ---------------------------------------------------------------------- */

  const suggestionUsed = (value: RelationshipSuggestion["value"]) =>
    draft.deliveryPreference === value && draft.suggestion?.accepted === true;
  const suggestionVisible = (suggestion: RelationshipSuggestion | null): suggestion is RelationshipSuggestion =>
    suggestion !== null && !dismissed && (draft.deliveryPreference === "" || suggestionUsed(suggestion.value));

  const profileSuggestion = suggestRelationship(draft.environment);
  const profileSuggestionSlot = suggestionVisible(profileSuggestion) ? (
    <SuggestionLine
      suggestion={profileSuggestion}
      used={suggestionUsed(profileSuggestion.value)}
      onUse={() => applySuggestion(profileSuggestion.value)}
      onDecline={() => declineSuggestion(profileSuggestion.value)}
    />
  ) : null;

  const scenarioSuggestion = scenarioMoment?.suggestion ?? null;
  const renderScenarioSuggestion = (testId: string) =>
    suggestionVisible(scenarioSuggestion) ? (
      <SuggestionLine
        suggestion={scenarioSuggestion}
        source="Suggested for this situation"
        used={suggestionUsed(scenarioSuggestion.value)}
        onUse={() => applySuggestion(scenarioSuggestion.value)}
        onDecline={() => declineSuggestion(scenarioSuggestion.value)}
        testId={testId}
      />
    ) : null;

  /* ---------------------------------------------------------------------- */
  /* Families — one goal at a time (or all), plus search                     */
  /* ---------------------------------------------------------------------- */

  const needle = query.trim().toLowerCase();
  const searching = needle.length > 0;
  const families = useMemo(
    () =>
      FAMILY_ORDER.filter((id) => goalFilter === "all" || FAMILY_GOAL.get(id)?.id === goalFilter)
        .map((id) => getFamilyById(id))
        .filter((family): family is CuratedSolutionFamily => family !== null && (!needle || FAMILY_HAYSTACK[family.id].includes(needle))),
    [goalFilter, needle],
  );
  const total = families.length;
  const narrowed = searching || goalFilter !== "all";
  const countText = !narrowed ? `${total} solutions shown` : total === 1 ? "1 solution matches" : `${total} solutions match`;

  // The count line is plain text; the page's one live region hears it after the buyer pauses typing.
  useEffect(() => {
    if (!searching) return undefined;
    const timer = window.setTimeout(() => announce(total === 0 ? `Nothing matches ${query.trim()}` : countText), 600);
    return () => window.clearTimeout(timer);
  }, [announce, countText, query, searching, total]);

  const showAll = () => {
    setQuery("");
    setGoalFilter("all");
  };

  const scenarios = groupFilter === "all" ? solutionScenarios : solutionScenarios.filter((scenario) => scenario.group === groupFilter);
  const [edges, setEdges] = useState({ start: true, end: false });
  useEffect(() => {
    const gallery = galleryRef.current;
    if (!gallery) return;
    const sync = () => {
      const start = gallery.scrollLeft < 2;
      const end = gallery.scrollWidth - gallery.scrollLeft - gallery.clientWidth < 2;
      setEdges((current) => current.start === start && current.end === end ? current : { start, end });
    };
    sync();
    const observer = new ResizeObserver(sync);
    observer.observe(gallery);
    gallery.addEventListener("scroll", sync);
    return () => {
      observer.disconnect();
      gallery.removeEventListener("scroll", sync);
    };
  }, [groupFilter]);

  const page = (direction: 1 | -1) => {
    const gallery = galleryRef.current;
    if (!gallery) return;
    gallery.scrollBy({ left: direction * Math.max(320, gallery.clientWidth * 0.8), behavior: reducedMotion ? "auto" : "smooth" });
  };

  const filterSituations = (id: ScenarioGroupId | "all") => {
    setGroupFilter(id);
    galleryRef.current?.scrollTo({ left: 0, behavior: "instant" });
  };

  /* ---------------------------------------------------------------------- */
  /* Chrome                                                                  */
  /* ---------------------------------------------------------------------- */

  const chrome: SolutionChromeProps = {
    mode: "review",
    draft,
    help: null,
    primary: {
      label: "Review Your Solution",
      href: SOLUTION_WORKSPACE_PATH,
      disabled: draft.needs.length === 0,
      reason: "Add at least one need",
    },
    suggestion: renderScenarioSuggestion("rail-suggestion"),
    pulseKey,
    emptyText: "Choose a situation or add a service to begin.",
    onEditProfile: scrollToProfile,
    compactVariant: "primary",
  };

  const momentScenario = scenarioMoment ? solutionScenarios.find((scenario) => scenario.id === scenarioMoment.scenarioId) ?? null : null;
  const needCount = draft.needs.length;

  return (
    <Door2Frame intensity={0.44} jelly>
      <MegaMenu />
      <main id="main-content" tabIndex={-1} className="d2-flag de-nav-clear shop-entry">
        <div className="d2-flag-lnav" role="region" aria-label="Store">
          <div className="d2-flag-wrap d2-flag-lnav__row">
            <p className="d2-flag-lnav__title">Store</p>
            <nav className="d2-flag-lnav__links" aria-label="Store sections">
              <a href="#situations">Situations</a>
              <a href="#profile" onClick={() => setExpandKey((key) => key + 1)}>Team size</a>
              <a href="#families">Services</a>
              <a href="#ways">How it works</a>
              <a href="#why">Why DE</a>
            </nav>
            <Link
              href={SOLUTION_WORKSPACE_PATH}
              className="d2-flag-lnav__solution"
              data-testid="store-local-solution"
              data-d2-attn={pillAttention ? "true" : undefined}
            >
              Your Solution
              <span className="d2-flag-lnav__count" aria-label={needCount === 1 ? "1 need" : `${needCount} needs`}>
                {needCount}
              </span>
            </Link>
          </div>
        </div>

        <header className="d2-flag-hero" data-testid="store-enter">
          <div className="d2-flag-wrap d2-flag-hero__grid">
            <div className="min-w-0">
              <ol className="shop-steps" aria-label="Store steps">
                <li className="shop-step shop-step--active"><b>1</b><span>Your needs</span></li>
                <li className="shop-step"><b>2</b><span>Your setup</span></li>
                <li className="shop-step"><b>3</b><span>Your plan and estimate</span></li>
              </ol>
              <h1 className="d2-flag-hero__title" data-testid="heading-business-needs">
                What does your <span>team need?</span>
              </h1>
              <p className="d2-flag-hero__lede">
                Choose the work you need. We’ll confirm the scope and price before you commit.
              </p>
              <form className="buy-finder" role="search" aria-label="Store services" onSubmit={event => {
                event.preventDefault();
                const target = document.getElementById("families");
                target?.focus({ preventScroll: true });
                target?.scrollIntoView({ block: "start", behavior: reducedMotion ? "instant" : "smooth" });
              }}>
                <label htmlFor="buy-find">Find a service</label>
                <div>
                  <Search size={20} aria-hidden="true" />
                  <input id="buy-find" type="search" autoComplete="off" placeholder="Try email or backup" value={query}
                    onChange={event => { setQuery(event.currentTarget.value); setGoalFilter("all"); }} />
                  <button type="submit">Search</button>
                </div>
              </form>
              <div className="d2-flag-hero__ctas">
                <a href="#families" className="d2-action d2-action--primary" onClick={showAll}>Browse all services</a>
                <a href="#profile" className="d2-flag-more" onClick={() => setExpandKey((key) => key + 1)}>Enter team size</a>
              </div>
              <p className="shop-estimate-pill">Prices shown are estimates · Confirmed before commitment</p>
              <nav aria-label="Pathways" className="d2-flag-hero__paths d2-small" data-testid="pathways">
                <Link href={HANDLE_OUR_IT_PATH} className="d2-link" data-testid="link-handle-our-it">Full IT management</Link>
                <a href={portalMarketplaceLoginUrl()} className="d2-link" data-testid="link-client-marketplace">Client Marketplace</a>
              </nav>
              {!storageOk ? (
                <LiveLine className="mt-4" testId="storage-line">
                  Not saving on this device
                </LiveLine>
              ) : null}
            </div>
            {searching ? (
              <nav className="shop-start buy-matches" aria-label="Matching services">
                <h2>{countText}</h2>
                {families.slice(0, 4).map(family =>
                  <Link key={family.id} href={familyPath(family.id)}>{family.label}</Link>
                )}
                {total > 4 && <a href="#families">See all {total} matches</a>}
                {total === 0 && <p>Try a shorter term or browse all services.</p>}
                <button type="button" onClick={() => { showAll(); document.getElementById("buy-find")?.focus(); }}>Clear search</button>
              </nav>
            ) : (
            <nav aria-label="What brings you here?" className="shop-start">
              <h2>What brings you here?</h2>
              {SCENARIO_GROUPS.map((group) => (
                <a key={group.id} href="#situations" onClick={() => filterSituations(group.id)}>
                  <span>{group.id === "prove" ? "We need help with a review" : group.heading}
                    <small>{group.id === "prove" ? "Insurance renewals, audits and IT coverage." : group.line}</small>
                  </span>
                  <ChevronDown aria-hidden="true" />
                </a>
              ))}
            </nav>
            )}
          </div>
        </header>

        <section id="situations" tabIndex={-1} className="d2-flag-sec d2-flag-sec--mist d2-light" aria-labelledby="situations-heading" data-testid="store-situations">
          <div className="d2-flag-wrap">
            <div className="d2-flag-head">
              <h2 id="situations-heading" className="d2-flag-head__title">
                <span className="sr-only">{STORE_STEPS[1].sr}: </span>
                Choose a starting point
              </h2>
              <p className="d2-flag-head__aside">Add the services that fit your situation together, then adjust your selection.</p>
            </div>
            <div className="shop-controls">
              <label>
                <span data-testid="store-start-here">Show</span>
                <select aria-label="Situation groups" value={groupFilter} onChange={(event) => filterSituations(event.currentTarget.value as ScenarioGroupId | "all")}>
                  <option value="all">All situations</option>
                  {SCENARIO_GROUPS.map((group) => <option key={group.id} value={group.id}>{group.id === "prove" ? "We need help with a review" : group.heading}</option>)}
                </select>
              </label>
              <div className="d2-flag-paddles" hidden={edges.start && edges.end}>
                <button type="button" className="d2-flag-paddle" aria-label="Previous situations" disabled={edges.start} onClick={() => page(-1)}>
                  <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                </button>
                <button type="button" className="d2-flag-paddle" aria-label="Next situations" disabled={edges.end} onClick={() => page(1)}>
                  <ChevronRight className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>
            </div>
            <ul className="d2-gallery" ref={galleryRef} aria-label="Situations" tabIndex={0}>
              {scenarios.map((scenario) => (
                <ScenarioTile
                  key={scenario.id}
                  scenario={scenario}
                  compose={composeScenario(scenario, familyIds)}
                  onStart={startScenario}
                  onReview={() => navigate(SOLUTION_WORKSPACE_PATH)}
                  footer={
                    scenario.group === "now" ? (
                      <PhoneLink>
                        Happening right now? Call {PRIMARY_PHONE.display}
                      </PhoneLink>
                    ) : undefined
                  }
                />
              ))}
            </ul>
            {scenarioMoment ? (
              <div className="d2-flag-moment" data-testid="scenario-moment">
                <UndoRow text={`Added ${scenarioMoment.added.map(familyLabel).join(", ")}`} onUndo={undoScenario} testId="scenario-undo" />
                <ul className="d2-rows d2-small d2-ink-soft mt-2" data-testid="scenario-why">
                  {scenarioMoment.added.map((familyId) => (
                    <li key={familyId}>
                      <span className="d2-ink-strong">{familyLabel(familyId)}</span> · {momentScenario?.why[familyId] ?? ""}
                    </li>
                  ))}
                </ul>
                {renderScenarioSuggestion("scenario-suggestion")}
              </div>
            ) : null}
          </div>
        </section>

        <section id="profile" className="d2-flag-sec d2-light" aria-labelledby="profile-heading" data-testid="store-profile">
          <div className="d2-flag-wrap d2-flag-config">
            <div>
              <p className="sr-only">{STORE_STEPS[0].sr}</p>
              <h2 id="profile-heading" className="d2-flag-head__title">
                Size your request
              </h2>
              <p className="d2-flag-config__lede">Enter your team and device counts once. They apply to every service you select.</p>
              {(() => {
                const users = Math.max(1, Number(draft.environment.userCount) || 25);
                const sites = Math.max(1, Number(draft.environment.siteCount) || 1);
                const officeEst = estimateMonthly("office", users, sites);
                const businessEst = estimateMonthly("business", users, sites);
                return (
                  <div className="shop-live-estimate" data-testid="store-live-estimate">
                    <p className="shop-live-estimate__eyebrow">Live estimate preview ({users} users · {sites} {sites === 1 ? "site" : "sites"})</p>
                    <div className="shop-live-estimate__grid">
                      <div>
                        <span>ProActive Office</span>
                        <strong>{formatPrice(officeEst)}/mo</strong>
                      </div>
                      <div>
                        <span>ProActive Business</span>
                        <strong>{formatPrice(businessEst)}/mo</strong>
                      </div>
                    </div>
                    <p className="shop-live-estimate__note">Estimates only — final pricing depends on team size, compliance, and scope confirmed after assessment.</p>
                    <div className="shop-live-estimate__links">
                      <Link href="/quote-wizard" className="d2-link">Prefer a 2-minute guided Q&amp;A? Find your plan</Link>
                      <Link href="/pricing" className="d2-link">Compare all {pricingTiers.length} tiers</Link>
                    </div>
                  </div>
                );
              })()}
            </div>
            <div className="d2-flag-config__form">
              <SolutionProfileForm
                environment={draft.environment}
                onChange={setProfile}
                heading="Business profile"
                headingLevel={3}
                description="Users, computers, mobile devices and sites, then who owns the devices and who does IT."
                expandKey={expandKey}
                collapsible
                dials
                suggestionSlot={profileSuggestionSlot}
              />
            </div>
          </div>
        </section>

        <section id="families" tabIndex={-1} className="d2-flag-sec d2-flag-sec--mist d2-light" aria-labelledby="families-heading" data-testid="business-needs-families">
          <div className="d2-flag-wrap">
            <div className="d2-flag-head">
              <h2 id="families-heading" className="d2-flag-head__title">
                Browse services
              </h2>
              <p className="d2-flag-head__aside">Expand a group to see its services. Select a name for package details or add a service here.</p>
            </div>
            <div className="d2-flag-tools">
              <div className="d2-flag-seg" role="group" aria-label="Business goals">
                <button type="button" aria-pressed={goalFilter === "all"} onClick={() => setGoalFilter("all")} data-testid="business-goal-all">
                  All
                </button>
                {BUSINESS_GOALS.map((goal) => (
                  <button key={goal.id} type="button" aria-pressed={goalFilter === goal.id} onClick={() => setGoalFilter(goal.id)} data-testid={`business-goal-${goal.id}`}>
                    {goal.label}
                  </button>
                ))}
              </div>
              <label className="d2-flag-search">
                <span className="sr-only">Search needs</span>
                <input
                  type="text"
                  inputMode="search"
                  autoComplete="off"
                  placeholder="Search needs"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  data-testid="families-search"
                />
              </label>
            </div>
            <LiveLine className="mt-1" testId="families-count">
              {total === 0 ? (
                <>
                  Nothing matches{searching ? ` “${query.trim()}”` : ""}.{" "}
                  <button type="button" className="d2-action d2-action--quiet" onClick={showAll}>
                    Show all
                  </button>
                </>
              ) : (
                countText
              )}
            </LiveLine>
            <div className="d2-flag-shop">
              {narrowed ? (
                <ul className="shop-services">
                  {families.map((family) => (
                    <FamilyCard
                      key={family.id}
                      family={family}
                      included={includedIds.has(family.id)}
                      undo={familyUndo?.familyId === family.id}
                      onToggle={() => toggleFamily(family)}
                      onUndo={undoRemove}
                    />
                  ))}
                </ul>
              ) : (
                <div className="shop-catalog" data-testid="families-by-goal">
                  {BUSINESS_GOALS.map((goal) => {
                    const members = families.filter((family) => FAMILY_GOAL.get(family.id)?.id === goal.id);
                    return (
                      <details key={goal.id} className="shop-goal" data-testid={`goal-card-${goal.id}`}>
                        <summary>
                          <span>
                            <strong>{goal.label}</strong>
                            <small>{members.map((member) => member.label).join(" · ")}</small>
                          </span>
                          <ChevronDown aria-hidden="true" />
                        </summary>
                        <ul className="shop-services">
                          {members.map((family) => (
                            <FamilyCard
                              key={family.id}
                              family={family}
                              included={includedIds.has(family.id)}
                              undo={familyUndo?.familyId === family.id}
                              onToggle={() => toggleFamily(family)}
                              onUndo={undoRemove}
                            />
                          ))}
                        </ul>
                      </details>
                    );
                  })}
                </div>
              )}
              <SolutionRail {...chrome} />
            </div>
            <p className="d2-small d2-ink-soft d2-measure mt-10" data-testid="store-close">
              {SANCTIONED_CLOSE}
            </p>
          </div>
        </section>

        <section id="ways" className="d2-flag-sec d2-flag-sec--dark" aria-labelledby="ways-heading">
          <div className="d2-flag-wrap">
            <div className="d2-flag-head">
              <h2 id="ways-heading" className="d2-flag-head__title">Who will run it?</h2>
              <p className="d2-flag-head__aside">Choose one service model for all your packages when you review your request.</p>
            </div>
            {WAYS.map((way) => (
              <details className="shop-model" key={way.id} data-testid={`way-${way.id}`}>
                <summary>
                  <strong>{way.title}</strong>
                  <span>{way.line}
                    {profileSuggestion?.value === way.id && <small>Suggested from your profile · {profileSuggestion.reason}</small>}
                  </span>
                  <span>{way.price}</span>
                  <ChevronDown aria-hidden="true" />
                </summary>
                <ul>{way.points.map((point) => <li key={point}>{point}</li>)}</ul>
              </details>
            ))}
          </div>
        </section>

        <section id="why" className="d2-flag-sec d2-light" aria-labelledby="why-heading">
          <div className="d2-flag-wrap shop-expect">
            <div>
              <h2 id="why-heading" className="d2-flag-head__title">What to expect from DE.</h2>
              <PhoneLink className="d2-flag-more">Talk to DE · {PRIMARY_PHONE.display}</PhoneLink>
            </div>
            <dl>
              {WHY_DE.map(([question, answer]) => (
                <div key={question}><dt>{question}</dt><dd>{answer}</dd></div>
              ))}
            </dl>
          </div>
        </section>
      </main>
      <SolutionBar {...chrome} />
      <DigeratiEnhancedFooterSection variant="store" />
    </Door2Frame>
  );
}
