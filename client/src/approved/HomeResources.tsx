import { useEffect, useState } from "react";
import { ChevronDown } from "lucide-react";
import { blogs } from "@/data/resourceRegistry";
import "./HomeResources.css";

// Keep the review topics from the original homepage independent of the
// commercial plans. These are questions to discuss, not a coverage promise.
const areas = [
  {
    title: "Identity and access",
    questions: [
      "Which accounts require a second sign-in factor, and is it enforced?",
      "Who checks accounts with administrator rights? Are they separate from everyday logins?",
      "When someone leaves, who confirms they can no longer sign in?",
    ],
  },
  {
    title: "Computers and devices",
    questions: [
      "Which computers and phones does your provider manage?",
      "Can you see which devices are missing updates or protection?",
      "Who can isolate or rebuild a compromised device?",
    ],
  },
  {
    title: "Email and collaboration",
    questions: [
      "How do you verify that email sent in your name is genuine?",
      "Who checks for new inbox rules that forward messages outside the company?",
      "Where do employees get help after opening a suspicious message?",
    ],
  },
  {
    title: "Browsers and web access",
    questions: [
      "Which devices block known malicious websites?",
      "Who approves browser extensions and manages settings?",
      "How do staff keep business applications separate from personal browsing?",
    ],
  },
  {
    title: "Networks",
    questions: [
      "Who owns the network equipment and controls its settings?",
      "Are guest devices and connected equipment separate from business systems?",
      "Could someone restore the network configuration if a router failed?",
    ],
  },
  {
    title: "Detection and response",
    questions: [
      "Who monitors alerts outside business hours?",
      "Who can isolate a system, and when do they call you?",
      "Which alerts have been adjusted for the way your business works?",
    ],
  },
  {
    title: "Staff training",
    questions: [
      "Does everyone know how to report a suspicious message?",
      "Do people who handle payments get training on invoice fraud?",
      "What has your team changed after a training exercise?",
    ],
  },
  {
    title: "Risk and exposure",
    questions: [
      "Which systems can someone reach from the internet?",
      "Which findings are still open, and who owns each fix?",
      "How does each issue affect your business if it goes unresolved?",
    ],
  },
];

export function AssessmentQuestions() {
  const [selected, setSelected] = useState(0);
  const topic = areas[selected];
  return (
    <details className="home-assessment-questions" id="protection">
      <summary>Explore 24 assessment questions by topic <ChevronDown aria-hidden /></summary>
      <div className="home-question-body">
        <fieldset className="home-topics">
          <legend className="sr-only">Assessment topic</legend>
          {areas.map(({ title }, i) => (
            <label key={title}>
              <input type="radio" name="review-topic" checked={selected === i}
                onChange={() => setSelected(i)} aria-controls="home-questions" />
              <span>{title}</span>
            </label>
          ))}
        </fieldset>
        <label className="home-topic-picker">
          <span className="sr-only">Assessment topic</span>
          <select value={selected} onChange={e => setSelected(Number(e.target.value))}
            aria-controls="home-questions">
            {areas.map(({ title }, i) => <option key={title} value={i}>{title}</option>)}
          </select>
          <ChevronDown aria-hidden />
        </label>
        <div id="home-questions">
          <div aria-live="polite" aria-atomic="true">
            <h3>{topic.title}</h3>
            <ul>{topic.questions.map(question => <li key={question}>{question}</li>)}</ul>
          </div>
          <a className="de-inline" href="/resources/security-checklist">Start the security checklist</a>
        </div>
      </div>
    </details>
  );
}

const latest = [...blogs].sort((a, b) => b.date.localeCompare(a.date))[0];

export function HomeResources() {
  // Preserve shared links to sections that are now disclosures.
  useEffect(() => {
    function reveal() {
      const id = window.location.hash.slice(1);
      if (!["protection", "pricing", "detect", "how", "fit"].includes(id)) return;
      const panel = document.getElementById(id);
      if (panel instanceof HTMLDetailsElement) panel.open = true;
    }
    reveal();
    window.addEventListener("hashchange", reveal);
    return () => window.removeEventListener("hashchange", reveal);
  }, []);

  return (
    <section className="home-resources" aria-labelledby="faq-heading">
      <div className="de-frame">
        <div id="faq">
          <h2 id="faq-heading">Common questions</h2>
          <details id="pricing">
            <summary>How much will managed IT cost?<ChevronDown aria-hidden /></summary>
            <p>Start with the number of people and locations you support. Compare what each plan covers and check the monthly minimum. <a href="/pricing#pricing-tools">Estimate your monthly cost</a>.</p>
          </details>
          <details id="fit">
            <summary>Can we keep our IT team?<ChevronDown aria-hidden /></summary>
            <p>Yes. Your staff can keep handling day-to-day requests while we take responsibility for specific work, such as backup recovery. <a href="/solutions/co-managed-it">See how co-managed IT works</a>.</p>
          </details>
          <details id="how">
            <summary>Can we start with one service?<ChevronDown aria-hidden /></summary>
            <p>You can <a href="/solutions/standalone-services">choose a standalone service</a> for a specific need. For broader coverage, an assessment helps set priorities and agree on who handles each task.</p>
          </details>
          <details id="detect">
            <summary>Who responds to a security alert?<ChevronDown aria-hidden /></summary>
            <p>Check your agreement for monitoring hours, who can isolate a device and when they will call you. Review <a href="/solutions/security-operations">security operations</a> and <a href="/legal/sla">service levels</a> together.</p>
          </details>
        </div>
        <aside id="insights" aria-label="Articles and tools">
          <a className="de-overline" href="/resources/blog">The Digerati Experts Journal</a>
          {latest && <h3><a href={"/resources/blog/" + latest.slug}>{latest.title}</a></h3>}
          <nav aria-label="Business IT resources">
            <a href="/resources/blog">All articles</a>
            <a href="/resources/security-updates">Security updates</a>
            <a id="stats" href="/resources/cyber-facts">Cybersecurity facts</a>
            <a href="/resources/downtime-calculator">Downtime calculator</a>
          </nav>
        </aside>
      </div>
    </section>
  );
}
