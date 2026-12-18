import { useState } from "react";
import { ArrowDown, ArrowRight, ArrowUpRight, Check, ChevronRight, ClipboardList, Copy, Printer } from "lucide-react";
import { PageTemplate } from "@/components/PageTemplate";
import { ClosingCta, Container, FaqChapter, HeroActions } from "@/components/site/chapters";
import { PRIMARY_PHONE, phoneAction } from "@/data/companyContact";
import { useSEO } from "@/hooks/useSEO";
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

function Walkthrough({ sector }: { sector: Sector }) {
  const [current, select] = useState(0);
  const stage = sector.steps[current];
  const last = current === sector.steps.length - 1;
  return (
    <section id="scenario" className="sector-story sector-band" aria-labelledby="sector-story-title">
      <Container className="sector-split">
        <div>
          <p className="sector-eyebrow">An example from daily work</p>
          <h2 id="sector-story-title">{sector.scenario}</h2>
          <p className="sector-standfirst">{sector.situation}</p>
          <div className="sector-stages" role="group" aria-label="Example steps">
            {sector.steps.map(({ action }, i) => (
              <button type="button" key={action} aria-controls="sector-record" aria-pressed={current === i} onClick={() => select(i)}>
                <span>0{i + 1}</span>{action}<ChevronRight size={19} aria-hidden="true" />
              </button>
            ))}
          </div>
        </div>
        <div className="sector-desk">
          <div className="sector-record">
            <div className="sector-record-head"><ClipboardList size={23} aria-hidden="true" />{sector.document}<span>Example</span></div>
            <div id="sector-record" aria-live="polite" aria-atomic="true">
              <p className="sector-eyebrow">Step {current + 1} of 3 · {stage.owner}</p>
              <h3>{stage.task}</h3>
              <div className="sector-entry" key={stage.action}>
                <strong>Sample note</strong>
                <p>“{stage.entry}”</p>
              </div>
              <p className="sector-why">{stage.reason}</p>
            </div>
            <button type="button" className="sector-link" onClick={() => select(last ? 0 : current + 1)}>
              {last ? "Start again" : "Next step"} <ArrowRight size={18} aria-hidden="true" />
            </button>
          </div>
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
          <p className="sector-eyebrow">Digerati Experts · {sector.name}</p>
          <h2 id="sector-check-title">{sector.checklist}</h2>
          <p className="sector-standfirst">Check the items you can confirm. Bring the open questions to a team meeting or your first call with us.</p>
          <p className="sector-disclaimer">This guide helps you prepare for a review. Selections stay in this browser tab.</p>
          <a className="sector-source" href={href} target="_blank" rel="noopener noreferrer">{resource}<ArrowUpRight aria-hidden="true" size={17} /></a>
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

export function IndustryPage({ sector }: { sector: Sector }) {
  useSEO({ title: sector.seo, description: sector.subtitle, canonical: sector.canonical,
    ogImage: "https://digeratiexperts.com/de-studio/sector-" + sector.id + ".webp" });
  const booking = "/book?industry=" + sector.id;
  return (
    <PageTemplate
      layout="chapters"
      title={sector.title}
      eyebrow="Chandler, Arizona"
      subtitle={sector.subtitle}
      breadcrumbs={[{ label: "Industries", href: "/industries" }, { label: sector.name }]}
      actions={
        <HeroActions
          primary={{ label: "Book a 30-minute call", href: booking, testId: sector.heroTest }}
          secondary={phoneAction("Call " + PRIMARY_PHONE.display)}
        />
      }
      heroAsideOnMobile
      heroAside={<figure className="sector-hero"><img src={"/de-studio/sector-" + sector.id + ".webp"} width={1200} height={800} alt="" /></figure>}
    >
      <div className="sector-content">
        <nav aria-label="On this page" className="sector-jump">
          <Container>
            <strong><ArrowDown aria-hidden="true" size={18} />On this page</strong>
            <a href="#scenario">Example</a>
            <a href="#services">Services</a>
            <a href="#checklist">Checklist</a>
            <a href="#assessment">Getting started</a>
            <a href="#questions">Questions</a>
          </Container>
        </nav>
        <Walkthrough key={sector.id} sector={sector} />
        <section id="services" className="sector-work sector-band" aria-labelledby="sector-work-title" data-testid="section-services">
          <Container className="sector-split">
            <div>
              <p className="sector-eyebrow">What we manage</p>
              <h2 id="sector-work-title">{sector.work}</h2>
              <a href={"/pricing?industry=" + sector.id} className="sector-link">Compare plans and pricing <ArrowRight size={18} aria-hidden="true" /></a>
            </div>
            <div>
              {sector.services.map(([slug, title, detail]) => (
                <article key={slug}>
                  <h3>{title}</h3><p>{detail}</p>
                  <a href={"/solutions/" + slug} className="sector-link">{services[slug]} <ArrowRight size={16} aria-hidden="true" /></a>
                </article>
              ))}
            </div>
          </Container>
        </section>
        <Checklist sector={sector} key={"check-" + sector.id} />
        <section id="assessment" className="sector-start sector-band" data-testid="section-assessment" aria-labelledby="sector-start-title">
          <Container>
            <p className="sector-eyebrow">Getting started</p>
            <h2 id="sector-start-title">What happens after you call?</h2>
            <ol>
              <li><h3>Talk through one concern</h3><p>{sector.firstCall}</p></li>
              <li><h3>Agree on the scope</h3><p>If a paid assessment makes sense, we agree on systems, access, price and timing before work begins. Your current provider can participate.</p></li>
              <li><h3>Decide what to fix first</h3><p>After the assessment, you get prioritized findings and next actions to share with your team. You choose who does the work.</p></li>
            </ol>
            <a className="sector-link" href="/resources/reports/cyber-risk-assessment-sample">View a sample risk assessment <ArrowRight aria-hidden="true" size={18} /></a>
          </Container>
        </section>
      </div>
      <div id="questions" className="sector-questions" data-testid="section-faq">
        <FaqChapter title={sector.questions} faqs={sector.faqs} />
      </div>
      <div data-testid="section-final-cta">
        <ClosingCta
          title={sector.invitation}
          lede="The first 30-minute conversation is free, with no obligation. Bring your questions and leave confidential records out of the booking form."
          primary={{ label: "Choose a time", href: booking, testId: sector.finalTest }}
          phoneTestId={"button-call-" + sector.id}
        />
      </div>
    </PageTemplate>
  );
}
