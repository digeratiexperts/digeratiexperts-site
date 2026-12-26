/**
 * Copy for the Store's answer blocks: DE vs pay-per-call IT (step 03), what
 * happens after a request, and questions (step 05). Every line restates a fact
 * DE already publishes: the plan highlights in storeAppModel, the rail's
 * "estimates only" note, or the MSA v2026-10 (sections noted).
 */

export interface CompareRow {
  label: string;
  de: string;
  payPerCall: string;
}

export const STORE_COMPARE_ROWS: readonly CompareRow[] = [
  {
    label: "Price you see before you sign",
    de: "Monthly estimate, confirmed by DE",
    payPerCall: "Billed per call or per hour",
  },
  {
    label: "Watching your devices between issues",
    de: "Managed endpoint detection in every plan",
    payPerCall: "Only when you call",
  },
  {
    label: "Regular technology and security review",
    de: "Annual to quarterly, by plan",
    payPerCall: "Not part of the model",
  },
  {
    label: "One team owns each issue",
    de: "DE Service Desk, start to finish",
    payPerCall: "Whoever takes the call",
  },
];

export interface AfterRequestStep {
  when: string;
  title: string;
  detail: string;
}

export const STORE_AFTER_REQUEST: readonly AfterRequestStep[] = [
  { when: "Today", title: "You send your build", detail: "No card needed. DE reviews the users, sites and plan you picked." },
  { when: "Next", title: "DE confirms your price", detail: "Nothing is billed until you have the final price." },
  { when: "First 30 days", title: "Evaluation period", detail: "Either side can end a new order in its first 30 days (MSA section 6.10)." },
  { when: "Ongoing", title: "Planned reviews", detail: "Annual on Office, semi-annual on Business, quarterly executive reviews on Enterprise." },
];

export interface StoreFaq {
  q: string;
  a: string;
}

export const STORE_FAQ: readonly StoreFaq[] = [
  {
    q: "Is this price final?",
    a: "No. It is an estimate from the users, sites and plan you pick. DE confirms the final price before anything is billed.",
  },
  {
    q: "Do I pay anything to send my build?",
    a: "No. Sending your build asks DE for a final quote. Nothing is charged.",
  },
  {
    q: "What if it isn't working out?",
    a: "Every new order has a 30-day evaluation period that either side can end (MSA section 6.10). On your first ProActive Office or Business plan you can also cancel in the first 30 days for a full refund of that month's managed-services fees (MSA section 6.5).",
  },
  {
    q: "How long is the agreement?",
    a: "Your order form sets the term: 12, 24 or 36 months. Orders that include compliance-level services, a DE-built network or DE hardware run 36 months. The MSA has the details.",
  },
  {
    q: "Can I change users or sites later?",
    a: "Yes. Seat and device counts are trued up each month (MSA section 5.4), so the bill follows your team.",
  },
];
