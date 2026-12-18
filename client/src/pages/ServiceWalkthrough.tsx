import { useId, useState } from "react";
import { ArrowUpRight, ArrowRight, Check, FileText } from "lucide-react";
import { Container } from "@/components/site/chapters";
import { DE_LOGO_PRIMARY } from "@/lib/brandAssets";
import { stories, type ServiceStory } from "./serviceStories";
import "./serviceWalkthrough.css";

// Exercises prompt a decision before revealing the sample response. Review
// records put the evidence beside each action so teams can read across rows.
const exercises: Partial<Record<string, string[]>> = {
  "security-awareness": [
    "What would make you pause before updating the account?",
    "Who checks the change before a payment goes out?",
    "What happens if the usual approver is away?",
  ],
  "backup-disaster-recovery": [
    "How long can the order desk wait?",
    "Which systems does it need first?",
    "Who can confirm the team can take orders again?",
  ],
  "managed-workplace": [
    "Who approves the new employee’s tools?",
    "What needs to be ready before Monday?",
    "How will the employee check their access?",
  ],
  "co-managed-it": [
    "Who sets the priority while the IT lead is away?",
    "Who calls the application vendor?",
    "What should the IT lead see on return?",
  ],
};

const registers = new Set([
  "compliance-reports", "security-operations", "unified-security",
  "vcio-strategy", "proactive-ecosystem", "data-encryption",
]);

type ExampleProps = { id: string; story: ServiceStory };

function TeamExercise({ id, story, questions }: ExampleProps & { questions: string[] }) {
  const [open, setOpen] = useState<number | null>(null);
  return (
    <section className="de-case de-exercise" id="example" aria-labelledby={id} data-testid="service-example">
      <Container>
        <div className="de-exercise-inner">
          <div>
            <div className="de-case-label">Team exercise</div>
            <h2 id={id}>{story.headline}</h2>
            <p>{story.opener}</p>
          </div>
          <div>
            <p className="de-exercise-prompt">Discuss each question, then open it to compare your answer.</p>
            {story.phases.map(([title, body, note], i) => (
              <div className="de-exercise-item" key={title}>
                <h3>
                  <button type="button" aria-expanded={open === i} aria-controls={id + "-response-" + i}
                    onClick={() => setOpen(open === i ? null : i)}>
                    {questions[i] ?? title}<span aria-hidden="true">{open === i ? "−" : "+"}</span>
                  </button>
                </h3>
                <div className="de-exercise-answer" id={id + "-response-" + i} data-expanded={open === i}>
                  <strong>{title}</strong>
                  <p>{body}</p>
                  <p className="de-exercise-note">{note}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </Container>
    </section>
  );
}

function SampleRegister({ id, story }: ExampleProps) {
  return (
    <section className="de-case de-register" id="example" aria-labelledby={id} data-testid="service-example">
      <Container>
        <div className="de-register-intro">
          <div>
            <div className="de-case-label">Example · {story.record}</div>
            <h2 id={id}>{story.headline}</h2>
          </div>
          <p>{story.opener}</p>
        </div>
        <ol className="de-register-rows" role="list">
          {story.phases.map(([title, body, note]) => {
            const [field, value] = note.split(" · ");
            return (
              <li key={title}>
                <h3>{title}</h3>
                <p>{body}</p>
                <p className="de-register-value">{value ? <><strong>{field}</strong>{value}</> : note}</p>
              </li>
            );
          })}
        </ol>
      </Container>
    </section>
  );
}

export function ServiceWalkthrough({ topic }: { topic: string }) {
  const story = stories[topic];
  const [step, setStep] = useState(0);
  const id = useId();
  if (!story) return null;
  const questions = exercises[topic];
  if (questions) return <TeamExercise id={id} story={story} questions={questions} />;
  if (registers.has(topic)) return <SampleRegister id={id} story={story} />;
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
