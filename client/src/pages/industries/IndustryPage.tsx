import { Fragment, useState } from "react";
import { ArrowUpRight, Check, ChevronRight, Copy, Printer } from "lucide-react";
import { PageTemplate } from "@/components/PageTemplate";
import { ClosingCta, Container, FaqChapter, HeroActions } from "@/components/site/chapters";
import { PRIMARY_PHONE, phoneAction } from "@/data/companyContact";
import { useSEO } from "@/hooks/useSEO";
import IndustryIntro, { SectorPhoto } from "./IndustryIntro";
import "./industries.css";

const services = {
  "managed-workplace": "Managed workplace",
  "managed-it-support": "Managed IT support",
  "co-managed-it": "Co-managed IT",
  "backup-disaster-recovery": "Backup and disaster recovery",
  "data-encryption": "Data encryption and control",
  "security-operations": "Security operations",
  "compliance-reports": "Compliance and risk reports",
  "security-awareness": "Security awareness training",
  "vcio-strategy": "Technology planning",
};

const guidance = {
  wire: ["FBI guide to business email compromise", "https://www.fbi.gov/how-we-can-help-you/common-frauds-and-scams/business-email-compromise"],
  healthcare: ["HHS summary of the HIPAA Security Rule", "https://www.hhs.gov/hipaa/for-professionals/security/laws-regulations/index.html"],
  accounting: ["IRS security planning guide for tax practices (PDF)", "https://www.irs.gov/pub/irs-pdf/p5708.pdf"],
  small: ["NIST cybersecurity guide for small organizations", "https://www.nist.gov/publications/nist-cybersecurity-framework-20-small-business-quick-start-guide"],
};

type Stage = { action: string; task: string; owner: string; entry: string; reason: string };
type Service = [keyof typeof services, string, string];
export type Sector = {
  id: "law" | "accounting" | "healthcare" | "property" | "nonprofits" | "veterinary";
  name: string;
  canonical: string;
  seo: string;
  title: string;
  subtitle: string;
  heroTest: string;
  finalTest: string;
  story: { headline: string; lead: string };
  scenario: string;
  situation: string;
  document: string;
  steps: [Stage, Stage, Stage];
  work: string;
  services: [Service, Service, Service];
  checklist: string;
  items: string[];
  source: keyof typeof guidance;
  firstCall: string;
  questions: string;
  faqs: { question: string; answer: string }[];
  invitation: string;
};

type SectorProps = { sector: Sector };
type StepProps = SectorProps & { current: number; select: (step: number) => void };

const recordLabel = {
  law: "Matter file", healthcare: "Front desk log", accounting: "Staff access record",
  property: "Closing file", nonprofits: "Event handoff", veterinary: "Imaging log",
};

function Walkthrough({ sector, current, select }: StepProps) {
  const stage = sector.steps[current];
  const last = current === sector.steps.length - 1;
  return (
    <section id="scenario" className="sector-story sector-band" aria-labelledby="sector-story-title">
      <Container className="sector-walk">
        <div className="sector-setup">
          <h2 id="sector-story-title">{sector.scenario}</h2>
          <p className="sector-standfirst">{sector.situation}</p>
        </div>
        <div className="sector-stages" role="group" aria-label="Scenario steps">
          {sector.steps.map(({ action, owner }, i) => (
            <button type="button" key={action} aria-controls="sector-record" aria-pressed={current === i} onClick={() => select(i)}>
              <span>{i + 1}</span>
              <span>{action}<small>{owner}</small></span>
              <ChevronRight size={19} aria-hidden="true" />
            </button>
          ))}
        </div>
        <div className="sector-record">
          <div className="sector-record-head">{sector.document}<span>Step {current + 1} of {sector.steps.length}</span></div>
          <div id="sector-record" aria-live="polite" aria-atomic="true">
            <p className="sector-owner">{stage.owner}</p>
            <h3>{stage.task}</h3>
            <div className="sector-entry" key={stage.action}>
              <strong>{recordLabel[sector.id]}</strong>
              <p>“{stage.entry}”</p>
            </div>
            <p className="sector-why">{stage.reason}</p>
          </div>
          <button type="button" className="sector-link" onClick={() => select(last ? 0 : current + 1)}>
            {last ? "Start again" : sector.steps[current + 1].action} <ChevronRight aria-hidden="true" size={18} />
          </button>
        </div>
      </Container>
    </section>
  );
}

function ServiceScope({ sector }: SectorProps) {
  return (
    <section id="services" className="sector-work sector-band" aria-labelledby="sector-work-title" data-testid="section-services">
      <Container className="sector-scope">
        <div>
          <h2 id="sector-work-title">{sector.work}</h2>
          <a href={"/pricing?industry=" + sector.id} className="sector-link">Compare plans and pricing</a>
          {sector.id === "veterinary" && <SectorPhoto id={sector.id} />}
        </div>
        <div className="sector-offerings">
          {sector.services.map(([slug, title, detail]) => (
            <article key={slug}>
              <h3>{title}</h3><p>{detail}</p>
              <a href={"/solutions/" + slug} className="sector-link">{services[slug]}</a>
            </article>
          ))}
        </div>
      </Container>
    </section>
  );
}

const discussions = {
  law: {
    title: "Review one matter from intake to settlement.",
    review: "Ask the matter lead and bookkeeper which controls they could demonstrate with a fictional case.",
    scope: "Choose a restricted folder, a payment approval or a filing deadline to examine.",
    takeaway: "Identify who can change payment instructions and where the firm keeps its callback record.",
  },
  accounting: {
    title: "Plan around your filing calendar.",
    review: "Check these items with the people who manage seasonal staff, tax software and client records.",
    scope: "Start with the busiest week and identify the accounts, file transfers and backups it depends on.",
    takeaway: "Pick a test date for restoring a workpaper or reviewing the seasonal access list.",
  },
  healthcare: {
    title: "Rehearse a morning without scheduling.",
    review: "Ask the practice manager what the front desk, clinical staff and vendors can demonstrate without using patient records.",
    scope: "Choose one interruption to trace from a staff report through vendor contact and recovery.",
    takeaway: "Name the person who can confirm a test appointment opens and reconcile any changes made during downtime.",
  },
  property: {
    title: "Review the closing process with your broker.",
    review: "Walk through a fictional sale with an agent and a transaction coordinator. Ask how they verify changes to payment instructions.",
    scope: "Choose a document handoff or payment change and trace the independent way to verify it.",
    takeaway: "Decide who calls escrow, which number they use and where the result belongs in the transaction file.",
  },
  nonprofits: {
    title: "Make a plan for your next event.",
    review: "Review this list with a coordinator and the person who manages donor records.",
    scope: "Trace how the guest list moves between volunteers, development staff and finance.",
    takeaway: "Assign an end date and an owner to each temporary account and invitation link.",
  },
  veterinary: {
    title: "Trace an image from capture to the exam room.",
    review: "Compare answers from the opening and closing shifts. Include the people who call the imaging and practice software vendors.",
    scope: "Choose one workstation, transfer queue or application connection to review.",
    takeaway: "Establish who owns the vendor ticket and who can verify a test image in the treatment room.",
  },
};

function Assessment({ sector }: SectorProps) {
  const discussion = discussions[sector.id];
  return (
    <section id="assessment" className="sector-start sector-band" data-testid="section-assessment" aria-labelledby="sector-start-title">
      <Container className="sector-briefing">
        <div>
          <h2 id="sector-start-title">{discussion.title}</h2>
          <p className="sector-standfirst">{sector.firstCall}</p>
          {sector.id === "healthcare" && <SectorPhoto id="healthcare" />}
        </div>
        <div>
          <h3>Agree on the scope</h3>
          <p>{discussion.scope} Before a paid assessment, we agree on access, timing and cost. Your current provider can participate.</p>
          <h3>Decide what to fix first</h3>
          <p>{discussion.takeaway} The assessment ranks findings by risk. You choose who does the work.</p>
          <a className="sector-link" href="/resources/reports/cyber-risk-assessment-sample">View a sample risk assessment</a>
        </div>
      </Container>
    </section>
  );
}

function Checklist({ sector }: { sector: Sector }) {
  const key = "de-industry-review-v1-" + sector.id;
  const [checked, setChecked] = useState<boolean[]>(() => {
    let saved: unknown;
    try { saved = JSON.parse(sessionStorage.getItem(key) || "[]"); } catch { /* Private browsing */ }
    return sector.items.map((_, i) => Array.isArray(saved) && saved[i] === true);
  });
  const [copy, setCopy] = useState<"idle" | "success" | "manual">("idle");
  const count = checked.filter(Boolean).length;
  const [resource, href] = guidance[sector.source];
  const list = [sector.checklist, ...sector.items.map((item, i) => (checked[i] ? "[x] " : "[ ] ") + item),
    "", "Discussion guide from Digerati Experts", "https://digeratiexperts.com" + sector.canonical + "#checklist"].join("\n");
  function update(next: boolean[]) {
    setChecked(next);
    setCopy("idle");
    try { sessionStorage.setItem(key, JSON.stringify(next)); } catch { /* Keep in memory */ }
  }
  async function copyChecklist() {
    try { await navigator.clipboard.writeText(list); setCopy("success"); }
    catch { setCopy("manual"); }
  }
  return (
    <section id="checklist" aria-labelledby="sector-check-title" className="sector-check sector-band">
      <Container className="sector-split">
        <div>
          <p className="sector-print-title">Digerati Experts · {sector.name}</p>
          <h2 id="sector-check-title">{sector.checklist}</h2>
          <p className="sector-standfirst">{discussions[sector.id].review}</p>
          <p className="sector-disclaimer">Mark what you can confirm. Your selections stay in this browser tab.</p>
          <a className="sector-source" href={href} target="_blank" rel="noopener noreferrer">{resource}<ArrowUpRight aria-hidden="true" size={17} /></a>
          {sector.id === "accounting" && <SectorPhoto id={sector.id} />}
        </div>
        <div className="sector-sheet">
          <div className="sector-meter"><span aria-live="polite">{count} of {checked.length} confirmed</span>
            <button type="button" disabled={!count} onClick={() => update(sector.items.map(() => false))}>Reset</button>
          </div>
          <progress aria-label="Items confirmed" value={count} max={sector.items.length} />
          {sector.items.map((item, i) => (
            <label key={item}>
              <input type="checkbox" checked={checked[i]} onChange={() => update(checked.map((v, j) => j === i ? !v : v))} />
              <span className="sector-checkmark" aria-hidden="true">{checked[i] && <Check size={16} strokeWidth={3} />}</span>
              {item}
            </label>
          ))}
          <div className="sector-tools">
            <button type="button" onClick={() => window.print()}><Printer size={17} aria-hidden="true" />Print or save PDF</button>
            <button type="button" onClick={copyChecklist}><Copy size={17} aria-hidden="true" />Copy checklist</button>
          </div>
          <div role="status">
            {copy === "success" && <p>Checklist copied with your selections.</p>}
            {copy === "manual" && <div className="sector-copy">Select the checklist below and copy it manually.
              <pre tabIndex={0}>{list}</pre>
            </div>}
          </div>
        </div>
      </Container>
    </section>
  );
}

// The first useful next step varies by practice. Keep primary navigation and
// the actual chapter order in sync for keyboard and screen reader users.
const invitationNotes = {
  law: "Bring a question about matter access or wire verification. Leave client names and case files out of the form.",
  healthcare: "Tell us which system would stop check-in. Keep patient information out of the booking form.",
  veterinary: "Tell us where your team loses time between reception and the exam room. No patient records needed.",
  property: "Describe how your team shares closing instructions. Please leave bank details and transaction records out of the form.",
  accounting: "Tell us about your tax software and how many people join for filing season. Leave client records out of the form.",
  nonprofits: "Tell us who runs your next event and how volunteers sign in. Keep donor lists and contact details private.",
};

const chapters = {
  law: ["scenario", "services", "checklist", "assessment"],
  accounting: ["scenario", "checklist", "services", "assessment"],
  healthcare: ["scenario", "checklist", "services", "assessment"],
  property: ["scenario", "services", "assessment", "checklist"],
  nonprofits: ["scenario", "services", "checklist", "assessment"],
  veterinary: ["scenario", "services", "assessment", "checklist"],
} as const;

export function IndustryPage({ sector }: SectorProps) {
  useSEO({ title: sector.seo, description: sector.subtitle, canonical: sector.canonical,
    ogImage: "https://digeratiexperts.com/de-studio/sector-" + sector.id + ".webp" });
  const booking = "/book?industry=" + sector.id;
  const [current, select] = useState(0);
  const sections = {
    scenario: { name: sector.document, element: <Walkthrough sector={sector} current={current} select={select} /> },
    services: { name: "Services", element: <ServiceScope sector={sector} /> },
    checklist: { name: "Checklist", element: <Checklist sector={sector} /> },
    assessment: { name: "Getting started", element: <Assessment sector={sector} /> },
  };
  return (
    <PageTemplate
      layout="chapters"
      title={sector.title}
      subtitle={sector.subtitle}
      breadcrumbs={[{ label: "Industries", href: "/industries" }, { label: sector.name }]}
      actions={
        <HeroActions
          primary={{ label: "Book a 30-minute call", href: booking, testId: sector.heroTest }}
          secondary={phoneAction("Call " + PRIMARY_PHONE.display)}
        />
      }
      heroAsideOnMobile
      heroAside={<IndustryIntro sector={sector} selectStep={select} />}
    >
      <div className="sector-content" data-practice={sector.id}>
        <nav aria-label="On this page" className="sector-jump">
          <Container>
            {chapters[sector.id].map(id => <a key={id} href={"#" + id}>{sections[id].name}</a>)}
            <a href="#questions">Questions</a>
          </Container>
        </nav>
        {chapters[sector.id].map(id => <Fragment key={sector.id + id}>{sections[id].element}</Fragment>)}
      </div>
      <div id="questions" className="sector-questions" data-testid="section-faq">
        <FaqChapter title={sector.questions} faqs={sector.faqs} />
      </div>
      <div data-testid="section-final-cta">
        <ClosingCta
          title={sector.invitation}
          lede={invitationNotes[sector.id]}
          primary={{ label: "Book a free 30-minute call", href: booking, testId: sector.finalTest }}
          phoneTestId={"button-call-" + sector.id}
        />
      </div>
    </PageTemplate>
  );
}
