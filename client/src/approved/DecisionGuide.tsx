import { useState } from "react";
import { ArrowRight, ArrowUpRight, Phone, MessageSquareText } from "lucide-react";
import { ReviewsList, ReviewChip } from "@/pages/homepage-v2/sections/Reviews";
import { PRIMARY_PHONE } from "@/data/companyContact";
import { TEAM_OWNER } from "@/data/teamProfile";
import "./decision.css";

const paths = [
  {
    label: "I own the business", heading: "One call when work stops.",
    description: "When email fails, your employees need someone to take ownership. With managed IT, DE handles support, follows up with vendors and plans the replacements you need to budget for.",
    line: "You approve priorities and spending. We coordinate the day-to-day work.",
    image: "managed", href: "/solutions/managed-it-support", action: "Explore managed IT",
  },
  {
    label: "I run the office", heading: "Ready for the next hire.",
    description: "Your new bookkeeper starts Monday. Who sets up the laptop, creates the mailbox and checks that only the right folders open? Put those handoffs into a repeatable process.",
    line: "You confirm the employee’s role. We prepare the device and check access.",
    image: "workplace", href: "/solutions/managed-workplace", action: "See workplace services",
  },
  {
    label: "I lead IT", heading: "Choose what to hand off.",
    description: "Keep your team’s relationship with employees. Bring in DE for a defined responsibility such as monitoring, escalation or testing whether a critical system can be restored.",
    line: "Together we name a lead, a backup and an escalation path for each task.",
    image: "continuity", href: "/solutions/co-managed-it", action: "Explore co-managed IT",
  },
] as const;

export function DecisionGuide() {
  const [choice, choose] = useState(0);
  const selected = paths[choice];
  return <section className="de-choice" aria-labelledby="choose-title">
    <div className="de-frame">
      <div className="de-overline">Ways to work together</div>
      <h2 id="choose-title">Where do you need a hand?</h2>
      <div className="de-switch" role="group" aria-label="Choose your role">
        {paths.map((item, i) => <button key={item.label} aria-pressed={choice === i} aria-controls="de-role" type="button" onClick={() => choose(i)}>{item.label}</button>)}
      </div>
      <div className="de-scene" id="de-role">
        <figure><img key={selected.image} loading="lazy" width="764" height="508" alt="" src={"/de-studio/" + selected.image + ".webp"}/></figure>
        <div aria-live="polite" aria-atomic="true">
          <h3>{selected.heading}</h3><p>{selected.description}</p><p className="de-ownership">{selected.line}</p>
          <a className="de-inline" href={selected.href}>{selected.action} <ArrowRight /></a>
        </div>
      </div>
      <details className="de-compare">
        <summary>Compare in-house, co-managed and fully managed IT</summary>
        <div className="de-options">
          <article><h3>In-house</h3><p>Your staff handles daily requests, systems and incident response. Plan for training, tools and coverage when a key person is away.</p></article>
          <article><h3>Co-managed</h3><p>Your IT lead owns the roadmap. DE takes specific work under an agreed scope. Start by deciding who handles escalations.</p></article>
          <article><h3>Fully managed</h3><p>DE manages the agreed systems and support queue. A person at your company still approves access, major changes and budget.</p></article>
        </div>
        <a className="de-inline" href="/pricing">Estimate your monthly cost <ArrowRight /></a>
      </details>
    </div>
  </section>;
}

export function Founder() {
  return <>
    <section className="de-founder de-frame" aria-labelledby="founder-title">
      <figure>
        <img src="/images/founder/joe-petro-studio-blazer-white.webp" width="768" height="1024" loading="lazy" alt={TEAM_OWNER.name + ", founder of Digerati Experts"} />
        <figcaption><strong>{TEAM_OWNER.name}</strong><span>{TEAM_OWNER.role}{TEAM_OWNER.title && " & " + TEAM_OWNER.title}</span></figcaption>
      </figure>
      <div>
        <div className="de-overline">Chandler, Arizona</div>
        <h2 id="founder-title">Meet the person behind your IT plan.</h2>
        <p>{TEAM_OWNER.name} works directly on your assessment, infrastructure design and key decisions. If a new system is recommended, you can ask him what problem it solves and what can wait.</p>
        <a href="/about/team" className="de-inline">Meet Joe <ArrowRight /></a>
        <div className="de-founder-links">
          <a href="/about/client-bill-of-rights">Your rights as a client <ArrowUpRight /></a>
          <a href="/about/guarantee">Managed services guarantee <ArrowUpRight /></a>
          <a href="/trust/trust-center">How DE handles security <ArrowUpRight /></a>
        </div>
        <ReviewChip />
      </div>
    </section>
    <div className="de-testimony de-frame"><ReviewsList /></div>
    <section className="de-place" aria-labelledby="de-local">
      <img loading="lazy" src="/de-studio/valley.webp" alt="" width="764" height="508"/>
      <div className="de-frame">
        <h2 id="de-local">Based in Chandler.<br/>Serving the Valley.</h2>
        <nav aria-label="Arizona service areas">
          {["Chandler","Phoenix","Mesa","Gilbert","Tempe","Scottsdale"].map(name=><a key={name} href={"/locations/"+name.toLowerCase()+"-az"}>{name}<ArrowUpRight/></a>)}
        </nav>
      </div>
    </section>
    <section className="de-begin de-frame" aria-labelledby="de-begin-title">
      <div>
        <h2 id="de-begin-title">Switching IT providers?</h2>
        <p>Keep your current support in place while you agree on access, backups and a handover date.</p>
        <a className="de-inline" href="/solutions/switching-it-providers">Plan your handover <ArrowRight/></a>
      </div>
      <ol>
        <li><h3>Start with a 30-minute call.</h3><p>Tell us what is getting in the way. The call is free and carries no obligation.</p></li>
        <li><h3>Agree on scope and cost.</h3><p>If a paid assessment makes sense, you see the proposed work and price before you decide.</p></li>
        <li><h3>Put a name next to each task.</h3><p>Confirm who owns your systems, the handoff schedule and the first checks after the switch.</p></li>
      </ol>
    </section>
    <aside className="de-help-now">
      <div className="de-frame"><strong>Already a client?</strong>
        <a href="/support/submit-ticket"><MessageSquareText/>Open a support ticket</a>
        <a href={PRIMARY_PHONE.telHref}><Phone/>Work stopped? Call {PRIMARY_PHONE.display}</a></div>
    </aside>
  </>;
}
