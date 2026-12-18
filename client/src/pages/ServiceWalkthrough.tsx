import { useId, useState } from "react";
import { ArrowUpRight, ArrowRight, Check, FileText } from "lucide-react";
import { Container } from "@/components/site/chapters";
import { DE_LOGO_PRIMARY } from "@/lib/brandAssets";
import { stories } from "./serviceStories";
import "./serviceWalkthrough.css";

export function ServiceWalkthrough({ topic }: { topic: string }) {
  const story = stories[topic];
  const [step, setStep] = useState(0);
  const id = useId();
  if (!story) return null;
  const selected = story.phases[step] ?? story.phases[0];
  return (
    <section className="de-case" id="example" aria-labelledby={id} data-testid="service-example">
      <Container>
        <div className="de-case-layout">
          <div>
            <div className="de-case-label">A working example</div>
            <h2 id={id}>{story.headline}</h2>
            <p>{story.opener}</p>
            <div role="group" aria-label="Choose a step" className="de-case-steps">
              {story.phases.map(([title], i) => (
                <button key={title} type="button" aria-pressed={step === i} aria-controls={id + "-detail"} onClick={() => setStep(i)}>
                  <span>0{i+1}</span>{title}<ArrowRight size={19} aria-hidden="true"/>
                </button>
              ))}
            </div>
          </div>
          <div className="de-case-paper" id={id + "-detail"}>
            <div className="de-case-letterhead">
              <img src={DE_LOGO_PRIMARY} width="2048" height="776" alt="Digerati Experts" loading="lazy"/>
              <small>Sample only</small>
            </div>
            <div aria-live="polite" aria-atomic="true">
              <div key={step} className="de-case-entry">
                <div className="de-case-label">{story.record} · {step + 1} of {story.phases.length}</div>
                <h3>{selected[0]}</h3>
                <p>{selected[1]}</p>
                <div className="de-case-note"><FileText size={21} aria-hidden="true"/><span>{selected[2]}</span></div>
              </div>
            </div>
            <button type="button" className="de-case-next" onClick={() => setStep((step + 1) % story.phases.length)}>
              {step === story.phases.length - 1 ? "Start again" : "Next step"} <ArrowRight size={17} aria-hidden="true"/>
            </button>
          </div>
          <ol className="de-case-print">{story.phases.map(([name,body,note]) => <li key={name}><strong>{name}</strong><p>{body}</p><p>{note}</p></li>)}</ol>
        </div>
      </Container>
    </section>
  );
}

export function ServiceNext({ topic }: { topic: string }) {
  const story = stories[topic];
  if (!story) return null;
  const [name,href,summary] = story.related;
  return (
    <section className="de-case-more" aria-label="Explore related services">
      <Container>
        <div className="de-case-links">
          <a href={href}>
            <span className="de-case-label">Related service</span>
            <strong>{name} <ArrowUpRight size={22} aria-hidden="true"/></strong>
            <span>{summary}</span>
          </a>
          <a href="/resources/reports/cyber-risk-assessment-sample">
            <span className="de-case-label">Before you book</span>
            <strong>Read a sample assessment <ArrowUpRight size={22} aria-hidden="true"/></strong>
            <span>See how findings, priorities and next steps appear in a report.</span>
          </a>
        </div>
      </Container>
    </section>
  );
}

const paths = [
  { label: "I run the business", title: "Give one team responsibility for IT.", reason: "Start with the systems you rely on, the work that stops during an outage and the recurring costs you need to plan for.", items: ["Named owners for day-to-day support", "A plan for maintenance and recovery", "Coverage matched to your sites and people"], next: "Explore managed IT", href: "/solutions/proactive-ecosystem", other: "Compare monthly costs", otherHref: "/pricing" },
  { label: "I manage the office", title: "Get people set up and keep work moving.", reason: "Start with the next employee joining your office. List the equipment, email, applications and permissions they need on their first day.", items: ["Equipment and licenses for each role", "An approval path for access changes", "A clear contact for support requests"], next: "Explore managed workplace", href: "/solutions/managed-workplace", other: "Equip a new hire", otherHref: "/store/solutions/endpoint-devices" },
  { label: "I lead IT", title: "Keep control and share the workload.", reason: "Start with the work your team wants to retain. Identify escalation gaps, projects that keep slipping and systems that need another pair of eyes.", items: ["Documented division of responsibilities", "Specialist escalation when you need it", "Security coverage with agreed hours"], next: "Explore co-managed IT", href: "/solutions/co-managed-it", other: "Review security operations", otherHref: "/solutions/security-operations" },
];

export function ServiceChooser() {
  const [index, setIndex] = useState(0);
  const path = paths[index];
  const id = useId();
  return (
    <section className="de-case de-case-chooser" aria-labelledby={id} id="choose-service">
      <Container>
        <div className="de-case-layout">
          <div>
            <div className="de-case-label">Find your starting point</div>
            <h2 id={id}>What’s your role?</h2>
            <div role="group" aria-label="Choose your role" className="de-case-steps">
              {paths.map(({label},i) => (
                <button key={label} type="button" aria-pressed={index === i} aria-controls={id + "-choice"} onClick={() => setIndex(i)}>
                  <span>0{i+1}</span>{label}<ArrowRight size={19} aria-hidden="true"/>
                </button>
              ))}
            </div>
          </div>
          <div className="de-case-advice" id={id + "-choice"} aria-live="polite" aria-atomic="true">
            <h3>{path.title}</h3><p>{path.reason}</p>
            <ul>{path.items.map(item => <li key={item}><Check size={18} aria-hidden="true"/>{item}</li>)}</ul>
            <div className="de-case-options"><a href={path.href}>{path.next} <ArrowRight size={18} aria-hidden="true"/></a><a href={path.otherHref}>{path.other}</a></div>
          </div>
        </div>
      </Container>
    </section>
  );
}
