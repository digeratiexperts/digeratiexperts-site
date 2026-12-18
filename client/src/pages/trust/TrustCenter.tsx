import { PageTemplate } from "@/components/PageTemplate";
import { Shield, FileCheck, Eye, Server } from "lucide-react";
import { useSEO } from "@/hooks/useSEO";
import { PRIMARY_PHONE, phoneAction, COMPANY } from "@/data/companyContact";
import { EmailDomainNotice } from "@/components/EmailDomainNotice";
import {
  Chapter,
  Container,
  ChapterHeader,
  ClosingCta,
  CheckList,
  HeroActions,
  Eyebrow,
} from "@/components/site/chapters";

type DefRow = { label: string; value: string };

function DefinitionList({ rows, tone }: { rows: DefRow[]; tone: "well" | "surface" }) {
  return (
    <dl className="border-t border-[var(--de-hairline)]">
      {rows.map((item) => (
        <div key={item.label} className="grid gap-1 border-b border-[var(--de-hairline)] py-4 sm:grid-cols-[10rem_1fr] sm:gap-6">
          <dt className={tone === "well" ? "font-semibold text-white" : "font-semibold text-white"}>{item.label}</dt>
          <dd className="leading-relaxed text-white/70">{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}

const infrastructureRows: DefRow[] = [
  { label: "Data Centers", value: "Tier III/IV facilities with physical security, redundant power, climate control" },
  { label: "Network Security", value: "Next-generation firewalls, DDoS protection, network segmentation" },
  { label: "Access Controls", value: "Role-based access control (RBAC), principle of least privilege" },
  { label: "Monitoring", value: "Real-time security information and event management (SIEM)" },
  { label: "Backups", value: "Encrypted, geographically distributed, tested regularly" },
];

const privacyRows: DefRow[] = [
  { label: "Privacy Policy", value: "Comprehensive privacy practices aligned with Arizona data breach laws" },
  { label: "Data Minimization", value: "We collect only data necessary for service delivery" },
  { label: "Data Retention", value: "Clear retention schedules and secure deletion procedures" },
  { label: "Client Rights", value: "Access, correction, deletion, and portability rights" },
  { label: "No Data Selling", value: "We never sell client data to third parties" },
];

export default function TrustCenter() {
  useSEO({
    title: "Trust Center",
    description:
      "Digerati Experts Trust Center: security practices, compliance support, and how to request questionnaires. Framework names describe customer requirements — not DE certifications.",
    canonical: "/trust/trust-center",
  });

  const reviews = [
    ["Healthcare", "Ask for a Business Associate Agreement (BAA) and documentation of the safeguards that apply to your practice.", "/industries/healthcare", "Healthcare IT"],
    ["SOC 2 readiness", "Identify the records your auditor needs. We can help map controls to the evidence for each one.", "/about/compliance", "Evidence example"],
    ["Cyber insurance", "Check the renewal questionnaire against your account settings, backup tests and incident response plan.", "/about/insurance", "Renewal checklist"],
    ["Vendor review", "Send the list of controls your customer wants to verify. We can help document the controls and flag gaps.", "/resources/reports", "Sample reports"],
  ] as const;

  const technicalControls = [
    "AES-256 encryption at rest",
    "TLS 1.3 encryption in transit",
    "Multi-factor authentication (MFA)",
    "Automated security alert monitoring, with alerts triaged by DE technicians during business hours, on plans that include it. 24/7 MDR is included in ProActive Enterprise and Enterprise GCCH, and is a paid add-on for other plans.",
    "Intrusion detection/prevention",
    "Regular vulnerability scanning"
  ];

  const adminControls = [
    "Background checks for all staff",
    "Security awareness training",
    "Incident response procedures",
    "Annual penetration testing",
    "Third-party security audits",
    "NIST Cybersecurity Framework alignment"
  ];

  return (
    <PageTemplate
      layout="chapters"
      eyebrow="Trust"
      title="Trust Center"
      subtitle="Review how we protect client information or ask for the records your vendor review requires."
      breadcrumbs={[{ label: "Trust", href: "/trust/trust-center" }, { label: "Trust Center" }]}
      actions={
        <div className="flex flex-col gap-3 sm:flex-row">
          <HeroActions
            primary={{ label: "Request Documentation", href: `mailto:${COMPANY.securityEmail}?subject=Security Documentation Request` }}
            secondary={{ label: "Vulnerability disclosure", href: "/trust/vulnerability-disclosure" }}
          />
        </div>
      }
    >
      <Chapter tone="well" seam={false}>
        <Container>
          <div className="de-review-records">
            <div>
              <h2>What do you need to verify?</h2>
              <p>We support customer compliance work, including NIST CSF alignment. These frameworks describe client requirements, not certifications held by Digerati Experts.</p>
              <p>We do not publish a SOC 2 Type II report or HIPAA certification. We provide BAAs for covered healthcare entities.</p>
            </div>
            <dl>
              {reviews.map(([title, description, href, label]) => (
                <div key={title}>
                  <dt>{title}</dt>
                  <dd>{description}<a href={href}>{label}</a></dd>
                </div>
              ))}
            </dl>
          </div>
        </Container>
      </Chapter>

      <Chapter tone="paper">
        <Container>
          <ChapterHeader tone="paper" eyebrow="Controls" title="Our Security Practices" />
          <div className="grid gap-12 md:grid-cols-2 md:gap-14">
            <div>
              <h3 className="mb-5 flex items-center gap-2 border-b border-[var(--de-paper-hairline)] pb-4 font-heading text-xl font-semibold text-[#1A1228]">
                <Shield className="h-5 w-5 text-de-magenta-paper-ink" aria-hidden="true" />
                Technical Controls
              </h3>
              <CheckList tone="paper" columns={1} items={technicalControls} />
            </div>
            <div>
              <h3 className="mb-5 flex items-center gap-2 border-b border-[var(--de-paper-hairline)] pb-4 font-heading text-xl font-semibold text-[#1A1228]">
                <FileCheck className="h-5 w-5 text-de-magenta-paper-ink" aria-hidden="true" />
                Administrative Controls
              </h3>
              <CheckList tone="paper" columns={1} items={adminControls} />
            </div>
          </div>
        </Container>
      </Chapter>

      <Chapter tone="surface">
        <Container>
          <div className="grid gap-14 lg:grid-cols-2">
            <div>
              <Eyebrow tone="surface" className="mb-4">Platform</Eyebrow>
              <h2 className="mb-6 flex items-center gap-3 font-heading text-2xl font-semibold text-white md:text-3xl">
                <Server className="h-6 w-6 text-de-magenta-ink" aria-hidden="true" />
                Infrastructure Security
              </h2>
              <DefinitionList rows={infrastructureRows} tone="surface" />
            </div>
            <div>
              <Eyebrow tone="surface" className="mb-4">Data</Eyebrow>
              <h2 className="mb-6 flex items-center gap-3 font-heading text-2xl font-semibold text-white md:text-3xl">
                <Eye className="h-6 w-6 text-de-magenta-ink" aria-hidden="true" />
                Privacy & Data Protection
              </h2>
              <DefinitionList rows={privacyRows} tone="surface" />
            </div>
          </div>
        </Container>
      </Chapter>

      <Chapter tone="well">
        <Container>
          <EmailDomainNotice />
        </Container>
      </Chapter>

      <ClosingCta
        tone="well"
        eyebrow="Documentation"
        title="Need Security Documentation?"
        lede="Request security questionnaires or framework-alignment documentation for vendor onboarding."
        showPhone={false}
        primary={{
          label: "Request Documentation",
          href: `mailto:${COMPANY.securityEmail}?subject=Security Documentation Request`,
          testId: "button-request-docs",
        }}
        secondary={phoneAction(`Call ${PRIMARY_PHONE.display}`, "button-call-trust")}
      />
    </PageTemplate>
  );
}
