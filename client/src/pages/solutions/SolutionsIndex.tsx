import { useRef, useState } from "react";
import { ArrowRight, Search, X } from "lucide-react";
import { MegaMenu } from "@/components/MegaMenu";
import { DigeratiEnhancedFooterSection } from "@/pages/sections/DigeratiEnhancedFooterSection";
import { IncidentFlow } from "@/components/evidence/IncidentFlow";
import { useSEO } from "@/hooks/useSEO";
import { ASSESSMENT_REQUIRED_LINE, MDR_TIER_LINE, MONITORING_BASE_LINE, THIRD_LANE_NAME } from "@/data/offering";
import { pricingTiers } from "@/data/pricing";
import "./ServiceIndex.css";

type Category = {
  title: string;
  note: string;
  services: [name: string, purpose: string, href: string, keywords: string][];
};

const catalogue: Category[] = [
  {
    title: "IT support",
    note: "Put DE in charge of everyday IT or split the work with your own staff.",
    services: [
      ["Managed IT support", "Give staff one Service Desk for tickets, updates, Wi-Fi and network issues.", "/solutions/managed-it-support", "outsourced msp patches firewall switches maintenance corestack"],
      ["Co-managed IT", "Keep support in-house and assign specific systems or escalations to DE.", "/solutions/co-managed-it", "internal shared vendor overflow"],
      ["Managed workplace", "Set up accounts, devices and apps when people join, change roles or leave.", "/solutions/managed-workplace", "onboarding offboarding employee hire email computers hr"],
      ["Phones and meetings", "Route calls to the right person and connect offices on one phone system.", "/services/ucaas", "voip voice conferencing ucaas communications"],
      ["Switching providers", "Collect passwords, records and account ownership before the handoff.", "/solutions/switching-it-providers", "migration change msp transition"],
    ],
  },
  {
    title: "Cybersecurity",
    note: "Start with a risk review, strengthen access or decide who handles alerts.",
    services: [
      ["Cyber Risk Assessment", "Get an independent review of what could disrupt your business and what to fix first.", "/go/cyber-risk-assessment", "audit second opinion findings risk"],
      ["Identity and access", "Control who can sign in, which devices they use and what they can open.", "/solutions/unified-security", "mfa sso password authentication unified security permissions"],
      ["Security operations", "See who reviews alerts and when DE will contact your team.", "/solutions/security-operations", "soc mdr mssp 24 7 monitoring triage"],
      ["Threat detection and response", "Investigate suspicious activity on a device or in a mailbox and contain it.", "/solutions/threat-detection", "edr incident malware ransomware email phishing"],
      ["Security awareness training", "Help employees recognize and report suspicious messages with practice exercises.", "/solutions/security-awareness", "phishing simulation staff"],
    ],
  },
  {
    title: "Data protection",
    note: "Choose what to back up and how quickly your team needs to get back to work.",
    services: [
      ["Cloud backup", "Recover lost mail and files from Microsoft 365 or Google Workspace.", "/solutions/cloud-backup", "saas backups office 365 outlook sharepoint drive gmail"],
      ["Disaster recovery", "Set recovery targets, test restores and plan how to work during an outage.", "/solutions/backup-disaster-recovery", "backup continuity failover bcdr ransomware downtime"],
      ["Data encryption", "Keep sensitive files private when a laptop goes missing or files leave the office.", "/solutions/data-encryption", "sharing privacy security device loss"],
    ],
  },
  {
    title: "IT planning",
    note: "Prepare for the next audit, renewal or budget decision.",
    services: [
      ["Compliance and risk reports", "Gather records for an auditor or answer your cyber insurer’s questions.", "/solutions/compliance-reports", "hipaa gdpr insurance documentation regulatory evidence"],
      ["Virtual CIO", "Plan equipment replacements, set priorities and forecast IT spending.", "/solutions/vcio-strategy", "strategy advisory vcio leadership budget roadmap quarterly"],
      ["Efficiency before AI", "Identify slow manual tasks and weigh the cost of automating them.", "/solutions/efficiency-before-ai", "artificial intelligence productivity workflow"],
    ],
  },
  {
    title: "One-time work",
    note: "Get help with one issue, a defined project or a purchase.",
    services: [
      ["Paid Help Desk", "Ask for support without a managed plan or for work outside your agreement.", "/help-desk", "technical support break fix helpdesk"],
      ["Standalone services", "Arrange a single service, such as a backup setup or staff training.", "/solutions/standalone-services", "project setup"],
      [THIRD_LANE_NAME, "Order configured computers and software licenses for a team of fewer than 30 users.", "/store", "buy hardware laptop devices store equipment"],
    ],
  },
];

function words(text: string) {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

export default function SolutionsIndex() {
  useSEO({
    title: "Managed IT & Security Solutions",
    description: "Comprehensive managed IT and cybersecurity solutions. Network security, endpoint protection, cloud security, compliance support, and 24/7 MDR on Enterprise or as a paid add-on, for Arizona businesses.",
    canonical: "/solutions",
  });

  const [category, choose] = useState("");
  const [query, setQuery] = useState("");
  const field = useRef<HTMLInputElement>(null);
  const terms = words(query).split(" ").filter(Boolean);
  const matches = catalogue.filter(group => !category || category === group.title)
    .map(group => ({
      ...group,
      services: group.services.filter(([name, purpose, , tags]) => {
        const entry = words([group.title, name, purpose, tags].join(" "));
        return terms.every(term => entry.includes(term));
      }),
    }))
    .filter(group => group.services.length);
  const count = matches.reduce((n, group) => n + group.services.length, 0);
  const countLabel = count === 1 ? "1 service" : count + " services";
  const clear = () => {
    choose("");
    setQuery("");
    field.current?.focus();
  };

  return (
    <>
      <MegaMenu />
      <main id="main-content" tabIndex={-1} className="service-index">
        <div className="service-index__inner" id="choose-service">
          <header>
            <div>
              <h1>IT and security services</h1>
              <p>Looking for ongoing support? <a href="/pricing">Compare plans and pricing</a></p>
            </div>
            <div className="service-index__search" role="search" aria-label="Services">
              <Search size={21} aria-hidden="true" />
              <input ref={field} value={query} onChange={e => setQuery(e.target.value)}
                type="search" aria-label="Search services" aria-controls="service-results"
                placeholder="Search services" autoComplete="off" />
              {query && <button type="button" aria-label="Clear search" onClick={() => {
                setQuery("");
                field.current?.focus();
              }}><X size={20} aria-hidden="true" /></button>}
            </div>
          </header>
          <div className="service-index__controls">
            <div role="group" aria-label="Filter by service area">
              {["", ...catalogue.map(group => group.title)].map(title =>
                <button type="button" key={title} aria-pressed={category === title}
                  onClick={() => choose(title)} aria-controls="service-results">
                  {title || "All services"}
                </button>)}
            </div>
            <select value={category} aria-label="Filter by service area" aria-controls="service-results"
              onChange={e => choose(e.target.value)}>
              <option value="">All services</option>
              {catalogue.map(({ title }) => <option key={title}>{title}</option>)}
            </select>
            <span role="status" aria-live="polite" aria-atomic="true">{countLabel}</span>
          </div>

          <div id="service-results">
            {!count && <div className="service-index__empty">
              <h2>No matching services</h2>
              <p>Try a broader term like “email” or “backup”.</p>
              <button type="button" onClick={clear}>Show all services</button>
            </div>}
            {matches.map(group =>
              <section className="service-index__group" key={group.title}>
                <div>
                  <h2>{group.title}</h2>
                  <p>{group.note}</p>
                </div>
                <ul>
                  {group.services.map(([name, purpose, href]) =>
                    <li key={href}>
                      <a
                        href={href}
                        {...(href === "/store" || href.startsWith("/store/") || href.startsWith("/portal")
                          ? { target: "_blank", rel: "noopener noreferrer" }
                          : {})}
                        data-testid={href.endsWith("efficiency-before-ai") ? "link-efficiency-before-ai" : undefined}
                      >
                        <strong>{name}</strong>
                        <span>{purpose}</span>
                        <ArrowRight size={21} aria-hidden="true" />
                      </a>
                    </li>)}
                </ul>
              </section>)}
          </div>
        </div>

        <section className="service-index__next" aria-labelledby="service-next">
          <div className="service-index__inner">
            <div>
              <h2 id="service-next">Working with DE</h2>
              <p>{ASSESSMENT_REQUIRED_LINE} Your business keeps ownership of its accounts and credentials.</p>
              <a href="/book?topic=proactive-ecosystem" data-testid="button-conversion-assessment">Book a 30-minute call</a>
            </div>
            <div>
              <details data-testid="solutions-pricing">
                <summary>Which plan covers my team?</summary>
                <p>Every plan includes the Service Desk and managed security. Office adds managed networking and endpoint backup.</p>
                <ul>{pricingTiers.map(plan => <li key={plan.id}>
                  <a href={plan.learnMoreUrl}>{plan.label}</a>
                  <span>From ${plan.user}/user per month · ${plan.monthlyMinimum.toLocaleString("en-US")} minimum</span>
                </li>)}</ul>
                <a href="/solutions/proactive-ecosystem">Explore the ProActive plans</a>
              </details>
              <details data-testid="solutions-security">
                <summary>Who responds to security alerts?</summary>
                <p>{MONITORING_BASE_LINE} {MDR_TIER_LINE}</p>
                <IncidentFlow />
              </details>
              <details data-testid="solutions-why">
                <summary>Who approves changes to our systems?</summary>
                <p>You authorize the work. We document your response and recovery targets in the service agreement.</p>
                <a href="/about/client-bill-of-rights">Read your rights as a client</a>
              </details>
            </div>
          </div>
        </section>
      </main>
      <DigeratiEnhancedFooterSection />
    </>
  );
}
