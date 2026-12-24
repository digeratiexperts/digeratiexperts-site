import { useState } from "react";
import { Link } from "wouter";
import {
  BookOpen, Download, FileText, Headphones, Mail, PhoneCall,
  Printer, ShieldCheck, Ticket, Users, type LucideIcon,
} from "lucide-react";
import { DE_LOGO_PRIMARY, DE_LOGO_REVERSE } from "@/lib/brandAssets";
import { COMPANY } from "@/data/companyContact";

/** Supplemental actions inside PageHero. The page continues to own its text,
 * controls and document versions. No live client records are shown here. */
function PressKit() {
  return (
    <section className="de-press-kit" aria-label="Digerati Experts logo downloads">
      {[
        { name: "For light backgrounds", source: DE_LOGO_PRIMARY },
        { name: "For dark backgrounds", source: DE_LOGO_REVERSE },
      ].map(({ name, source }) => (
        <a key={name} href={source} download>
          <span><img alt="Digerati Experts" src={source} /></span>
          <strong>{name}</strong>
          <span><Download size={17} aria-hidden />Download WebP</span>
        </a>
      ))}
      <a href={`mailto:${COMPANY.email}?subject=Media%20inquiry`}>
        <Mail size={18} aria-hidden />Request an interview
      </a>
    </section>
  );
}

const documents = [
  ["Website", [["Privacy policy", "privacy-policy"], ["Terms of service", "terms-of-use"]]],
  ["Agreements", [["Master services agreement", "msa"], ["Invoice terms", "invoice-terms"], ["Service level agreement", "sla"], ["Sample statement of work", "sample-sow"]]],
  ["Policies & records", [["Acceptable use", "aup"], ["Data processing", "dpa"], ["Version archive", "archive"]]],
] as const;

// These anchors are generated from the current document headings by
// LegalDocumentLayout. Only longer documents need shortcuts above the fold.
const legalJumps: Record<string, [label: string, fragment: string][]> = {
  "/legal/msa": [
    ["Client obligations", "article-4-client-obligations"],
    ["Renewal and termination", "article-6-term-renewal-and-termination"],
    ["Support levels", "exhibit-a-support-and-service-levels"],
  ],
  "/legal/invoice-terms": [
    ["Payment terms", "3-payment-terms"],
    ["Cancellations and refunds", "12-cancellations-and-refunds"],
    ["Service credits", "17-service-commitments-and-credits"],
  ],
  "/legal/privacy-policy": [
    ["Data collection", "2-information-we-collect"],
    ["Data retention", "7-data-retention-and-deletion"],
    ["Your privacy rights", "9-your-privacy-rights"],
  ],
  "/legal/terms-of-use": [
    ["Client responsibilities", "5-client-responsibilities"],
    ["Termination", "8-term-and-termination"],
    ["Disputes", "14-dispute-resolution"],
  ],
  "/legal/archive": [
    ["Earlier MSA summary", "msa-summary-2025-1"],
    ["Previous payment terms", "terms-of-use-section-7-prior"],
  ],
};

function LegalNavigation({ path }: { path: string }) {
  const [section, setSection] = useState(path);
  const jumps = legalJumps[path];
  const downloads = legalDownloads[path];
  return (
    <>
      <nav className="de-legal-index" aria-label="Switch legal document">
        <label>
          <span>Document library</span>
          <select value={section} onChange={(event) => setSection(event.target.value)}>
            {documents.map(([name, pages]) => (
              <optgroup label={name} key={name}>
                {pages.map(([label, slug]) => <option value={`/legal/${slug}`} key={slug}>{label}</option>)}
              </optgroup>
            ))}
          </select>
        </label>
        {section === path ? (
          <button type="button" onClick={() => window.print()}>
            <Printer size={17} aria-hidden />Print this document
          </button>
        ) : <Link href={section}><BookOpen size={17} aria-hidden />Open document</Link>}
        {downloads && (
          <div className="de-legal-downloads" data-testid="legal-downloads">
            <a href={downloads.pdf} download aria-label={"Download the " + downloads.label + " (PDF)"}>
              <Download size={17} aria-hidden />Download PDF
            </a>
            <a href={downloads.docx} download aria-label={"Download the " + downloads.label + " (Word)"}>
              <Download size={17} aria-hidden />Download Word
            </a>
          </div>
        )}
      </nav>
      {jumps && (
        <nav className="de-legal-jumps" aria-label="Document shortcuts">
          {jumps.map(([label, anchor]) => <a key={anchor} href={`#${anchor}`}>{label}</a>)}
        </nav>
      )}
    </>
  );
}

/** Download copies offered beside "Print this document" on the chain of custody pages. */
const legalDownloads: Record<string, { label: string; pdf: string; docx: string }> = {
  "/legal/chain-of-custody": {
    label: "Chain of Custody Policy",
    pdf: "/assets/legal/policies/digerati-experts-chain-of-custody-policy-v2026-12.pdf",
    docx: "/assets/legal/policies/digerati-experts-chain-of-custody-policy-v2026-12.docx",
  },
  "/legal/chain-of-custody-addendum": {
    label: "Chain of Custody Addendum",
    pdf: "/assets/legal/agreements/digerati-experts-chain-of-custody-addendum-v2026-12.pdf",
    docx: "/assets/legal/agreements/digerati-experts-chain-of-custody-addendum-v2026-12.docx",
  },
};

const renewalItems = [
  "The carrier’s current questionnaire",
  "A record of who uses multifactor authentication",
  "Results from the last backup restore test",
  "The contact for incident notification",
];

function RenewalChecklist() {
  const [ready, setReady] = useState<string[]>([]);
  return (
    <fieldset className="de-renewal">
      <legend>What’s ready for renewal?</legend>
      {renewalItems.map((item) => (
        <label key={item}>
          <input type="checkbox" checked={ready.includes(item)}
            onChange={({ target }) => setReady((prev) => target.checked
              ? [...prev, item] : prev.filter((value) => value !== item))} />
          <span>{item}</span>
        </label>
      ))}
      <div>
        <output>{ready.length} of {renewalItems.length} ready</output>
        <button type="button" disabled={!ready.length} onClick={() => setReady([])}>Reset</button>
      </div>
      <p>Use your carrier’s list for the final review. Your selections stay on this page.</p>
    </fieldset>
  );
}

function EvidenceExample() {
  return (
    <figure className="de-evidence-example">
      <figcaption><FileText size={20} aria-hidden />Sample evidence record</figcaption>
      <h2>Departing employee</h2>
      <dl>
        <div><dt>Control</dt><dd>Account access</dd></div>
        <div><dt>Review</dt><dd>Compare the departure time with the last sign-in.</dd></div>
        <div><dt>Evidence</dt><dd>Offboarding ticket and account activity log</dd></div>
        <div><dt>Open item</dt><dd>Verify the shared mailbox handoff.</dd></div>
      </dl>
    </figure>
  );
}

type LinkRow = [icon: LucideIcon, title: string, href: string, detail: string];

function HelpPaths() {
  const paths: LinkRow[] = [
    [PhoneCall, "Help Desk", "/help-desk", "Something’s down and work has stopped."],
    [Ticket, "Submit a ticket", "/support/submit-ticket", "A problem needs investigation."],
    [Headphones, "Remote support", "/support/remote-support", "I’m already working with a technician."],
  ];
  return (
    <nav className="de-help-paths" aria-label="Get help as an existing client">
      <h2>Already a client?</h2>
      {paths.map(([Icon, title, href, detail]) => (
        <Link key={href} href={href}>
          <Icon aria-hidden size={25} />
          <span><strong>{title}</strong>{detail}</span>
        </Link>
      ))}
    </nav>
  );
}

const reviewLinks: LinkRow[] = [
  [ShieldCheck, "Compliance frameworks", "/about/compliance-certifications", "See which requirements DE supports."],
  [FileText, "Privacy policy", "/legal/privacy-policy", "Review the information we collect."],
  [Users, "Data processing", "/legal/dpa", "Request the agreement for a vendor review."],
  [BookOpen, "Accessibility", "/trust/accessibility", "Check the standard and report a barrier."],
];

function TrustDirectory() {
  return (
    <nav className="de-trust-directory" aria-label="Vendor review documents">
      {reviewLinks.map(([Icon, title, href, detail]) => (
        <Link href={href} key={href}>
          <Icon aria-hidden size={23} />
          <strong>{title}</strong>
          <span>{detail}</span>
        </Link>
      ))}
    </nav>
  );
}

function RightsActions() {
  return (
    <nav className="de-rights-actions" aria-label="Client rights actions">
      <button type="button" onClick={() => window.print()}><Printer size={18} aria-hidden />Print all eight rights</button>
      <Link href="/contact">Raise a concern</Link>
    </nav>
  );
}

function MeetingGuide() {
  return (
    <aside className="de-meeting-guide" aria-label="Facilitator’s agenda">
      <h2>Ten-minute team exercise</h2>
      <ol>
        <li><strong>2 min</strong>Read a scenario aloud.</li>
        <li><strong>5 min</strong>Agree on the first call and who owns it.</li>
        <li><strong>3 min</strong>Compare notes with the sample record.</li>
      </ol>
    </aside>
  );
}

export function AboutExperience({ path }: { path: string }) {
  if (path.startsWith("/legal/")) return <LegalNavigation key={path} path={path} />;
  switch (path) {
    case "/about/press": return <PressKit />;
    case "/about/insurance": return <RenewalChecklist />;
    case "/about/compliance": return <EvidenceExample />;
    case "/about/support": return <HelpPaths />;
    case "/about/client-bill-of-rights": return <RightsActions />;
    case "/trust/trust-center": return <TrustDirectory />;
    case "/resources/case-studies": return <MeetingGuide />;
    default: return null;
  }
}
