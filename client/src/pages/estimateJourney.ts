import { estimateMonthly, pricing, type PricingTierKey } from "@/data/pricing";
import type { ComplianceLevel, CoverageHours } from "@/components/pricing/ProActiveCoverageMap";
import { TIER_ORDER } from "@/lib/proactiveCoverage";

/** A shareable estimate contains public plan inputs only. Never serialize a price or a lead. */
export type Estimate = {
  plan: PricingTierKey;
  users: number;
  sites: number;
  coverage: CoverageHours;
  compliance: ComplianceLevel;
};

export const baseEstimate: Estimate = {
  plan: "business", users: 10, sites: 1, coverage: "business", compliance: "standard",
};

const coverageLabels: Record<CoverageHours, string> = {
  business: "Business hours",
  extended: "Extended hours",
  "always-on": "24/7 MDR (on Enterprise or as a paid add-on)",
};
const complianceLabels: Record<ComplianceLevel, string> = {
  standard: "Standard", regulated: "Regulated", governance: "Enterprise governance",
};

const industries: Record<string, [string, string]> = {
  law: ["your law firm", "Bring questions about client files, wire approvals or working away from the office."],
  accounting: ["your accounting firm", "Tell us how your team shares tax records and manages access during busy season."],
  healthcare: ["your practice", "We can discuss access to patient systems, device support and downtime planning."],
  property: ["your real estate team", "We can start with closing instructions, mobile access and how agents share files."],
  nonprofits: ["your nonprofit", "Tell us how staff and volunteers handle donor records and shared accounts."],
  veterinary: ["your veterinary practice", "We can discuss practice software, shared workstations and continuity during appointments."],
};

// Only echo a known service into a heading. Anything else uses the general invitation.
const topics: Record<string, string> = {
  "managed-it": "managed IT", "managed-it-support": "managed IT support",
  "co-managed-it": "co-managed IT", "managed-workplace": "your workplace",
  "cybersecurity": "cybersecurity", "security-operations": "security operations",
  "security-awareness-training": "staff security training", "threat-detection": "threat detection",
  "cloud-backup": "cloud backup", "backup-disaster-recovery": "backup and recovery",
  "networking": "your network", "network": "your network", "identity": "identity and access",
  "compliance": "compliance reporting", "compliance-risk-reports": "compliance reporting",
  "unified-security": "security coverage", "vcio-strategy": "IT strategy", "vcio": "IT strategy",
  "assessment": "a Cyber Risk Assessment", "cyber-risk-assessment": "a Cyber Risk Assessment",
  "pricing": "your IT budget", "backup": "your backups", "workplace": "your workplace",
  "encryption": "data encryption", "data-encryption": "data encryption",
  "business-continuity": "business continuity", "support": "IT support",
  "proactive-ecosystem": "ProActive plans", "ucaas": "business communications",
};

function own<T extends object>(values: T, value: string | null): value is Extract<keyof T, string> {
  return !!value && Object.prototype.hasOwnProperty.call(values, value);
}

export function journeyContext(params: URLSearchParams) {
  const industry = params.get("industry");
  const topic = params.get("topic");
  if (own(industries, industry)) {
    const [name, focus] = industries[industry];
    return { heading: "Let’s talk about " + name + ".", focus, query: "&industry=" + industry };
  }
  if (own(topics, topic)) {
    return { heading: "Let’s talk about " + topics[topic] + ".", focus: "", query: "&topic=" + topic };
  }
  return { heading: "Let’s talk about your IT.", focus: "", query: "" };
}

export function readCount(value: string | null) {
  return value != null && /^[1-9]\d{0,8}$/.test(value) ? Number(value) : null;
}

export function readEstimate(params: URLSearchParams): Estimate | null {
  const plan = TIER_ORDER.find((id) => id === params.get("plan"));
  const users = readCount(params.get("users"));
  const sites = readCount(params.get("sites"));
  const coverage = params.get("coverage") ?? baseEstimate.coverage;
  const compliance = params.get("compliance") ?? baseEstimate.compliance;
  if (!plan || !users || !sites || !own(coverageLabels, coverage) || !own(complianceLabels, compliance)) return null;
  return { plan, users, sites, coverage, compliance };
}

export function estimateQuery({plan, users, sites, coverage, compliance}: Estimate) {
  return new URLSearchParams({plan, users: String(users), sites: String(sites), coverage, compliance}).toString();
}

export function displayEstimate(value: Estimate) {
  const tier = pricing[value.plan];
  const seats = Math.max(value.users, value.plan === "it" || value.plan === "office" ? 5 : 1);
  const dollars = (n: number) => "$" + n.toLocaleString("en-US");
  const rate = seats * tier.user;
  const minimum = value.sites * tier.monthlyMin;
  const size = value.users + (value.users === 1 ? " user" : " users") + " · " +
    value.sites + (value.sites === 1 ? " site" : " sites");
  return {
    label: tier.label,
    size,
    monthly: dollars(estimateMonthly(value.plan, seats, value.sites)),
    focus: coverageLabels[value.coverage] + " · " + complianceLabels[value.compliance],
    perUser: seats + " × " + dollars(tier.user) + (seats !== value.users ? " (plan minimum)" : ""),
    perSite: value.sites + " × " + dollars(tier.monthlyMin),
    userTotal: dollars(rate),
    siteTotal: dollars(minimum),
    reason: minimum > rate ? "The site minimum sets the starting price." :
      minimum < rate ? "The user total sets the starting price." : "Both totals are equal.",
  };
}
