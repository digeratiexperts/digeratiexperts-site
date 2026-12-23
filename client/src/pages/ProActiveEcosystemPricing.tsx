import { useState } from "react";
import { PageTemplate } from "@/components/PageTemplate";
import DiagnosticFirstPanel from "@/components/store/DiagnosticFirstPanel";
import { Input } from "@/components/ui/input";
import {
  Chapter,
  Container,
  ChapterHeader,
  ClosingCta,
  cardPaper,
  textLinkClass,
} from "@/components/site/chapters";
import {
  Building2, Shield, Server, Bookmark, Briefcase,
  FileCheck, ArrowRight, Check, Database, Info, ChevronDown,
} from "lucide-react";
import { useSEO } from "@/hooks/useSEO";
import { Link, useSearch } from "wouter";
import { pricing, formatPrice, estimateMonthly, PRICING_SCOPE_NOTE, NO_BLACK_BOX_TAGLINE } from "@/data/pricing";
import { PricingToolsSection } from "./sections/PricingToolsSection";
import { EstimateSummary } from "./EstimateSummary";
import { baseEstimate, estimateQuery, journeyContext, readCount, readEstimate, type Estimate } from "./estimateJourney";
import {
  ProActiveCoverageMap,
  type ComplianceLevel,
  type CoverageHours,
} from "@/components/pricing/ProActiveCoverageMap";
import {
  TIER_ORDER,
  categoryLayer,
  coverageRowIsUniform,
  isTierLit,
  type CoverageTier,
} from "@/lib/proactiveCoverage";
import { cn } from "@/lib/utils";
import { useIsMobile } from "@/hooks/use-mobile";
import "./planComparison.css";

type CellValue = boolean | string;

interface MatrixService {
  name: string;
  tooltip?: string;
  it: CellValue;
  office: CellValue;
  business: CellValue;
  enterprise: CellValue;
}

interface MatrixCategory {
  id: string;
  title: string;
  icon: React.ReactNode;
  isAddon?: boolean;
  ribbon?: string;
  services: MatrixService[];
}

const matrixCategories: MatrixCategory[] = [
  {
    id: "core-it",
    title: "Productivity & Core IT",
    icon: <Server className="w-5 h-5" />,
    services: [
      { name: "Managed IT Support / Service Desk + Ticketing", it: true, office: true, business: true, enterprise: true },
      { name: "Microsoft 365 / Google Workspace / Zoho workspace support", it: true, office: true, business: true, enterprise: true },
      { name: "MFA / SSO / Password Manager", it: "Baseline", office: "Stronger identity", business: "Enhanced", enterprise: "Identity governance" },
      { name: "Endpoint Security", it: "Baseline", office: "Stronger protection", business: "Enhanced EDR", enterprise: "Advanced" },
      { name: "Email Protection", it: "Baseline", office: "Advanced anti-phishing", business: "Enhanced", enterprise: "Advanced" },
      { name: "Basic IT Planning", it: true, office: true, business: true, enterprise: true },
    ],
  },
  {
    id: "workplace-network",
    title: "Workplace & Network",
    icon: <Building2 className="w-5 h-5" />,
    services: [
      { name: "Managed Workplace", tooltip: "Office: User provisioning, workspace setup, and Microsoft 365, Google Workspace, or Zoho SKU/workspace support.", it: "Limited / add-on", office: "Limited included", business: "Enhanced", enterprise: "Advanced / custom" },
      { name: "DE CoreStack Network", it: false, office: true, business: true, enterprise: "Multi-site / complex" },
    ],
  },
  {
    id: "backup",
    title: "Backup & Recovery",
    icon: <Database className="w-5 h-5" />,
    services: [
      { name: "Endpoint Backup", it: false, office: true, business: true, enterprise: "Advanced / custom" },
      { name: "Backup & Disaster Recovery (BCDR)", it: false, office: "addon", business: true, enterprise: "Advanced / custom" },
      { name: "User Cloud Storage Backup", it: false, office: false, business: true, enterprise: "Advanced / custom" },
    ],
  },
  {
    id: "security-ops",
    title: "Security Foundation & Operations",
    icon: <Shield className="w-5 h-5" />,
    services: [
      { name: "DE Security Foundation", tooltip: "Managed security is included in every ProActive tier. ProActive Office, Business, and Enterprise add deeper monitoring, response, recovery, compliance, and governance.", it: "Included", office: "Included", business: "Included", enterprise: "Included" },
      { name: "Security Awareness Training", it: "Included", office: "Included + phishing simulation", business: "Enhanced", enterprise: "Role-based / advanced" },
      { name: "Threat Detection & Response", tooltip: "Monitoring, detection, triage, containment, and guided recovery signals from endpoint, identity, email, cloud, or other detection systems.", it: "Managed platform baseline", office: "Managed EDR + alerting, triaged during business hours", business: "Enhanced EDR, business-hours triage; 24/7 MDR available as an add-on", enterprise: "Advanced EDR + 24/7 MDR included" },
      { name: "Security Operations / SOC-as-a-Service", tooltip: "Security monitoring, alert triage, tuning, escalation, reporting, and response coordination.", it: "Platform monitoring", office: "Platform monitoring + alerting, triaged during business hours", business: "Business-hours triage; 24/7 MDR available as an add-on", enterprise: "24/7 MDR included" },
    ],
  },
  {
    id: "compliance-strategy",
    title: "Compliance & Strategy",
    icon: <FileCheck className="w-5 h-5" />,
    services: [
      { name: "vCIO / Strategy Reviews", it: false, office: "1× combined tech + cyber / yr", business: "Budgeting + 2× tech & security / yr", enterprise: "Quarterly tech & security" },
      { name: "Compliance Evidence & Risk Reporting", it: false, office: "Add-on / custom", business: "Basic included", enterprise: "Advanced / audit-grade" },
      { name: "Unified Security Posture", it: false, office: "Add-on / custom", business: "Partial / scoped", enterprise: "Full" },
    ],
  },
  {
    id: "addons",
    title: "Optional Add-Ons",
    icon: <Bookmark className="w-5 h-5" />,
    isAddon: true,
    ribbon: "Available with any package",
    services: [
      { name: "UCaaS: Voice & Meetings", it: "addon", office: "addon", business: "addon", enterprise: "addon" },
      { name: "Company Spend-Card Controls", it: "addon", office: "addon", business: "Included or available", enterprise: "Included / custom" },
      { name: "Advanced Managed Workplace", it: "addon", office: "addon", business: "addon", enterprise: "Included / custom" },
    ],
  },
  {
    id: "separate-path",
    title: "Separate Service Path",
    icon: <Briefcase className="w-5 h-5" />,
    isAddon: true,
    ribbon: "Not part of the package ladder",
    services: [
      { name: "Co-Managed IT (for clients with internal IT)", it: "Separate path", office: "Separate path", business: "Separate path", enterprise: "Separate path" },
    ],
  },
];

interface PlanDetails {
  id: CoverageTier;
  name: string;
  shortName: string;
  priceNote?: string;
  bullets: string[];
  learnMoreUrl: string;
}

const plans: PlanDetails[] = [
  {
    id: "it",
    name: "ProActive IT Ecosystem",
    shortName: "IT",
    bullets: [
      "Managed IT Support + Service Desk",
      "Microsoft 365 / Google Workspace / Zoho workspace support",
      "MFA / SSO / Password Manager (baseline)",
      "Endpoint security (managed baseline)",
      "Email protection (managed baseline)",
      "Security awareness & phishing resilience",
      "Managed security monitoring baseline",
      "Basic IT planning",
      "Managed Workplace: limited / add-on",
      "No backup included by default",
    ],
    learnMoreUrl: pricing.it.learnMoreUrl,
  },
  {
    id: "office",
    name: "ProActive Office Ecosystem",
    shortName: "Office",
    bullets: [
      "Everything in IT, plus:",
      "DE CoreStack Network",
      "Limited Managed Workplace",
      "Endpoint Backup",
      "Annual combined technology + cyber review",
      "Security Awareness Training + phishing simulation",
      "Managed endpoint detection (EDR)",
      "BCDR, cloud backup, compliance reports (add-ons)",
    ],
    learnMoreUrl: pricing.office.learnMoreUrl,
  },
  {
    id: "business",
    name: "ProActive Business Ecosystem",
    shortName: "Business",
    priceNote: "Final scope confirmed after Cyber Risk Assessment — users, sites, backup, SOC, and compliance can change the total.",
    bullets: [
      "Everything in Office, plus:",
      "Enhanced Managed Workplace",
      "Deeper security operations / response",
      "Security Awareness Training included",
      "24/7 MDR available as an add-on",
      "BCDR + user cloud storage backup included",
      "Compliance & Risk Reporting included",
      "Budgeting / planning + 2× tech & security business reviews per year",
      "Spend-card controls included or available",
    ],
    learnMoreUrl: pricing.business.learnMoreUrl,
  },
  {
    id: "enterprise",
    name: "ProActive Enterprise Ecosystem",
    shortName: "Enterprise",
    priceNote: "Custom after assessment for governance, multi-site, and advanced compliance — published floor applies as the starting point.",
    bullets: [
      "Everything in Business, plus:",
      "24/7 MDR included",
      "Advanced / custom Managed Workplace",
      "Advanced SOC / security operations",
      "Unified Security Posture (full)",
      "Advanced Compliance & Risk Reports (audit-grade)",
      "Quarterly technology + security business reviews",
      "Advanced / custom backup, BCDR, data protection strategy",
      "Multi-site / complex network support, executive reporting",
    ],
    learnMoreUrl: pricing.enterprise.learnMoreUrl,
  },
];

const MatrixCell = ({ value }: { value: CellValue }) => {
  if (value === true) {
    return (
      <div
        className="mx-auto flex h-6 w-6 items-center justify-center rounded-full border border-[var(--de-paper-hairline)] bg-white"
        role="img"
        aria-label="Included"
      >
        <Check className="h-3.5 w-3.5 text-de-magenta-paper-ink" aria-hidden="true" />
      </div>
    );
  }
  if (value === false) {
    return <div className="mx-auto h-0.5 w-2.5 rounded bg-black/30" role="img" aria-label="Not included" />;
  }
  if (value === "addon") {
    return <span className="text-sm font-semibold text-[#8A4B00]">Add-On</span>;
  }
  return <span className="text-sm font-medium text-[#1A1228]">{value}</span>;
};

export default function ProActiveEcosystemPricing() {
  const search = useSearch();
  return <PricingView key={search} search={search} />;
}

function PricingView({ search }: { search: string }) {
  const params = new URLSearchParams(search);
  const context = journeyContext(params).query;
  const prefill = readEstimate(params) ?? {
    ...baseEstimate,
    plan: TIER_ORDER.find(t => t === params.get("plan")) ?? baseEstimate.plan,
  };
  const [userCount, setUserCount] = useState<number | "">(prefill.users);
  const [siteCount, setSiteCount] = useState<number | "">(prefill.sites);
  const [selectedTier, setSelectedTier] = useState<CoverageTier>(prefill.plan);
  const [compliance, setCompliance] = useState<ComplianceLevel>(prefill.compliance);
  const [coverageHours, setCoverageHours] = useState<CoverageHours>(prefill.coverage);
  const [showDifferencesOnly, setShowDifferencesOnly] = useState(false);

  useSEO({
    title: "ProActive Ecosystem Pricing — Managed IT & Cybersecurity Packages",
    description:
      "Estimate your ProActive Ecosystem starting point across IT, Office, Business, and Enterprise packages. Final pricing is confirmed after assessment.",
    canonical: "/pricing",
  });

  const effectiveUsers = readCount(String(userCount));
  const effectiveSites = readCount(String(siteCount));
  const currentEstimate: Estimate | null = effectiveUsers && effectiveSites ? {
    plan: selectedTier, users: effectiveUsers, sites: effectiveSites, compliance, coverage: coverageHours,
  } : null;

  function restore(estimate: Estimate) {
    setUserCount(estimate.users);
    setSiteCount(estimate.sites);
    choose(estimate.plan);
    setCompliance(estimate.compliance);
    setCoverageHours(estimate.coverage);
  }

  const mobile = useIsMobile();
  const [pair, setPair] = useState<[CoverageTier, CoverageTier]>(() =>
    selectedTier === "it" ? ["it", "office"] :
    selectedTier === "enterprise" ? ["business", "enterprise"] : ["office", "business"]
  );
  const columns = mobile ? pair : TIER_ORDER;
  const choice = plans.find(plan => plan.id === selectedTier)!;

  function choose(tier: CoverageTier) {
    setSelectedTier(tier);
    setPair(current => current.includes(tier) ? current : [current[0], tier]);
  }

  function switchColumn(index: number, tier: CoverageTier) {
    const next: [CoverageTier, CoverageTier] = [...pair];
    if (tier === next[1 - index]) next[1 - index] = next[index];
    next[index] = tier;
    setPair(next);
    setSelectedTier(tier);
  }

  const prices = (tier: CoverageTier) => {
    if (!effectiveUsers || !effectiveSites) return null;
    const seats = Math.max(effectiveUsers, tier === "it" || tier === "office" ? 5 : 1);
    return estimateMonthly(tier, seats, effectiveSites);
  };

  const overview: { label: string; value: (id: CoverageTier) => React.ReactNode }[] = [
    { label: "Per user / month", value: id => formatPrice(pricing[id].user) },
    { label: "Site minimum / month", value: id => formatPrice(pricing[id].monthlyMin) },
    { label: "Managed network", value: id => <MatrixCell value={id !== "it"} /> },
    { label: "Endpoint backup", value: id => <MatrixCell value={id !== "it"} /> },
    { label: "Disaster recovery", value: id => <MatrixCell value={id === "office" ? "addon" : id !== "it"} /> },
    { label: "Managed detection & response", value: id => <MatrixCell value={id === "enterprise" ? true : "addon"} /> },
    { label: "Strategy reviews", value: id => <MatrixCell value={({ it: false, office: "Annual", business: "Twice a year", enterprise: "Quarterly" })[id]} /> },
  ];

  return (
    <PageTemplate
      layout="chapters"
      eyebrow="ProActive pricing"
      title="Compare IT plans."
      subtitle="Start with your risks, gaps, and cost of inaction. Then enter your team size and locations to compare monthly estimates (est.). The higher of the user total and site minimum applies."
      showBackButton={false}
      heroAsideOnMobile
      heroAside={
        <div className="rate-fields" id="monthly-estimate">
          <label>
            <span>Users</span>
            <Input
              type="number" min={1} step={1} max={999999999} inputMode="numeric"
              value={userCount} aria-invalid={!effectiveUsers}
              onChange={e => setUserCount(e.target.value === "" ? "" : Number(e.target.value))}
              data-testid="input-user-count"
            />
          </label>
          <label>
            <span>Sites</span>
            <Input
              type="number" min={1} step={1} max={999999999} inputMode="numeric"
              value={siteCount} aria-invalid={!effectiveSites}
              onChange={e => setSiteCount(e.target.value === "" ? "" : Number(e.target.value))}
              data-testid="input-site-count"
            />
          </label>
          {!currentEstimate && <p role="alert">Enter whole numbers from 1 to 999,999,999.</p>}
        </div>
      }
    >
      <section aria-label="Start with a diagnostic" style={{ padding: "24px 0 8px" }}>
        <Container>
          <DiagnosticFirstPanel
            tone="light"
            users={effectiveUsers || undefined}
            sites={effectiveSites || 1}
          />
        </Container>
      </section>
      <section className="rate-comparison" aria-label="ProActive Ecosystem packages">
        <Container>
          <table className="rate-sheet">
            <caption className="sr-only">Monthly starting prices and coverage for ProActive plans</caption>
            <thead>
              <tr>
                <th scope="col">{mobile ? "Plans" : "ProActive plan"}</th>
                {columns.map((id, index) => (
                  <th key={index} scope="col" data-active={selectedTier === id}>
                    {mobile ? (
                      <label className="rate-switch">
                        <span className="sr-only">{index ? "Second" : "First"} plan to compare</span>
                        <select value={id} onChange={e => switchColumn(index, e.target.value as CoverageTier)}>
                          {TIER_ORDER.map(tier => <option key={tier} value={tier}>{pricing[tier].name}</option>)}
                        </select>
                        <ChevronDown size={14} aria-hidden="true" />
                      </label>
                    ) : pricing[id].name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr className="rate-total">
                <th scope="row">Monthly estimate</th>
                {columns.map(id => {
                  const total = prices(id);
                  return <td key={id} data-active={selectedTier === id} data-testid={`estimate-${id}`}>
                    {total == null ? "—" : formatPrice(total)}
                  </td>;
                })}
              </tr>
              {overview.map(row => (
                <tr key={row.label}>
                  <th scope="row">{row.label}</th>
                  {columns.map(id => (
                    <td key={id} data-active={selectedTier === id}>{row.value(id)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <th scope="row">Your plan</th>
                {columns.map(id => (
                  <td key={id} data-active={selectedTier === id}>
                    <button type="button" aria-pressed={selectedTier === id} onClick={() => choose(id)}>
                      {selectedTier === id ? "Selected" : "Select"}
                      <span className="sr-only"> {pricing[id].name}</span>
                    </button>
                  </td>
                ))}
              </tr>
            </tfoot>
          </table>
          <div className="rate-notes">
            <p>IT and Office start at five users. 24/7 MDR is included with Enterprise and costs extra on other plans.</p>
            <a href="#matrix-heading">Compare all services <ArrowRight size={17} aria-hidden="true" /></a>
          </div>
        </Container>
      </section>
      <Chapter tone="ink" aria-labelledby="estimator-heading">
        <Container>
          <ChapterHeader
            tone="surface"
            eyebrow={choice.name}
            title="Your monthly estimate"
            titleId="estimator-heading"
            lede="The first call is free. We confirm final pricing after a Cyber Risk Assessment, which is required before service starts."
          />
          <EstimateSummary value={currentEstimate} onRestore={restore} context={context} />
          <details key={choice.id} className="rate-detail">
            <summary>What’s included in {choice.name}?</summary>
            <ul>
              {choice.bullets.map(text => <li key={text}>{text}</li>)}
            </ul>
            {choice.priceNote && <p>{choice.priceNote}</p>}
            <Link href={choice.learnMoreUrl}>
              Explore {choice.shortName} <ArrowRight size={17} aria-hidden="true" />
            </Link>
          </details>
          <p className="mt-6 text-base text-white/80">
            Not sure which fits?{" "}
            <Link href="/quote-wizard" className={textLinkClass("well")} data-testid="pricing-find-your-plan">
              Answer six questions to find a plan
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </p>
        </Container>
      </Chapter>

      <Chapter tone="well" seam={false}>
        <Container>
          <ProActiveCoverageMap
            selected={selectedTier}
            onSelect={choose}
            compliance={compliance}
            onComplianceChange={setCompliance}
            coverageHours={coverageHours}
            onCoverageHoursChange={setCoverageHours}
          />
        </Container>
      </Chapter>

      {/* Coverage Explorer — same matrix facts, progressive reveal */}
      <Chapter tone="paper" aria-labelledby="matrix-heading">
        <Container>
          <ChapterHeader
            tone="paper"
            eyebrow="Coverage"
            title="Compare plan coverage"
            titleId="matrix-heading"
            lede="What's included, enhanced, or available as an add-on across each ProActive Ecosystem package."
            className="mb-6 md:mb-6"
          />
          <label className="mb-8 inline-flex min-h-11 items-center gap-3 text-base text-[#1A1228]">
            <input
              type="checkbox"
              checked={showDifferencesOnly}
              onChange={(event) => setShowDifferencesOnly(event.target.checked)}
              className="h-5 w-5 accent-[#A30E52]"
              data-testid="coverage-show-differences"
            />
            Show differences only
          </label>

          <div className="space-y-8">
            {matrixCategories.map((category) => {
              const layer = categoryLayer(category.id);
              const dimmed = layer !== "always" && !isTierLit(selectedTier, layer);
              const services = showDifferencesOnly
                ? category.services.filter(
                    (service) =>
                      !coverageRowIsUniform([service.it, service.office, service.business, service.enterprise]),
                  )
                : category.services;
              if (services.length === 0) return null;
              return (
                <div
                  key={category.id}
                  className={cn(cardPaper, "overflow-hidden", dimmed && "border-dashed")}
                  data-tier-state={dimmed ? "outside-tier" : "in-tier"}
                >
                  <div className="flex flex-wrap items-center gap-3 border-b border-[var(--de-paper-hairline)] px-5 py-4">
                    <span className={dimmed ? "text-black/55" : "text-de-magenta-paper-ink"}>{category.icon}</span>
                    <h3 className="font-heading text-lg font-semibold text-[#1A1228]">{category.title}</h3>
                    {dimmed && (
                      <span className="rounded-full border border-black/25 px-3 py-1 text-xs font-medium text-[#3A3448]">
                        Not in {plans.find((plan) => plan.id === selectedTier)?.shortName ?? selectedTier}
                      </span>
                    )}
                    {category.ribbon && (
                      <span className="ml-auto rounded-full border border-[#8A4B00]/40 px-3 py-1 text-xs font-medium text-[#8A4B00]">
                        {category.ribbon}
                      </span>
                    )}
                  </div>
                  <div
                    className="max-h-[70vh] overflow-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ec4899]"
                    tabIndex={0}
                    role="region"
                    aria-label={`${category.title} coverage table`}
                  >
                    <table className="w-full min-w-[720px] table-fixed text-left">
                      <thead className="sticky top-0 z-10 bg-white">
                        <tr className="text-xs uppercase tracking-wide text-black/60">
                          <th className="w-[34%] px-5 py-3 font-semibold">Service</th>
                          {(["it", "office", "business", "enterprise"] as CoverageTier[]).map((tier) => (
                            <th
                              key={tier}
                              className={cn(
                                "px-3 py-3 text-center font-semibold capitalize",
                                selectedTier === tier && "text-de-magenta-paper-ink",
                              )}
                            >
                              {tier === "it" ? "IT" : tier}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {services.map((service) => (
                          <tr key={service.name} className="border-t border-[var(--de-paper-hairline)]">
                            <td className="px-5 py-3.5 text-sm text-[#1A1228]">
                              <span className="inline-flex items-center gap-1.5">
                                {service.name}
                                {service.tooltip && (
                                  <span title={service.tooltip}>
                                    <Info className="h-3.5 w-3.5 text-black/55" aria-label={service.tooltip} />
                                  </span>
                                )}
                              </span>
                            </td>
                            {(["it", "office", "business", "enterprise"] as CoverageTier[]).map((tier) => (
                              <td
                                key={tier}
                                className={cn("px-3 py-3.5 text-center", selectedTier === tier && "bg-[#D3126A]/[0.07]")}
                              >
                                <MatrixCell value={service[tier]} />
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              );
            })}
          </div>

          <p className="mt-8 max-w-3xl text-sm leading-relaxed text-[#3A3448]">
            Digerati Experts provides audit readiness, evidence support, framework mapping, and risk reporting. We do
            not provide legal compliance signoff or certification.
          </p>
        </Container>
      </Chapter>

      {/* Relocated from homepage — keep tools, deepen pricing page */}
      <details id="estimate-tools" className="group bg-[#f6f0ea] text-[#0e0d12] border-y border-[#d8cfc9]">
        <summary className="mx-auto flex max-w-6xl cursor-pointer items-center justify-between gap-4 px-6 py-5 font-heading text-lg font-semibold list-none select-none">
          <span>Estimate tools: downtime & risk calculators</span>
          <span className="text-sm font-medium text-[#a00049] group-open:hidden">Open tools +</span>
          <span className="hidden text-sm font-medium text-[#a00049] group-open:inline">Hide tools −</span>
        </summary>
      <Chapter tone="well" aria-label="Pricing calculators">
        <Container>
          <ChapterHeader
            tone="well"
            eyebrow="Pricing tools"
            title="Calculate investment & downtime risk"
            lede={
              <>
                {PRICING_SCOPE_NOTE}
                <span className="mt-3 block">{NO_BLACK_BOX_TAGLINE}</span>
              </>
            }
          />
          <PricingToolsSection />
        </Container>
      </Chapter>
      </details>

      <ClosingCta
        tone="surface"
        title="Have questions about your estimate?"
        lede="Bring your numbers to a free 30-minute call. We’ll review what the plan covers and explain the assessment fee before you decide."
        primary={{
          label: "Book a free call",
          href: currentEstimate ? "/book?" + estimateQuery(currentEstimate) + context : "/book?topic=pricing",
          testId: "button-conversion-assessment",
        }}
      />
    </PageTemplate>
  );
}
