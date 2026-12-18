import { useState } from "react";
import { Check, ChevronDown, Mail } from "lucide-react";
import type { CampaignSlug } from "@/data/campaigns";
import { pricingTiers, pricing, formatPrice, formatUserPrice } from "@/data/pricing";

function PlanPreview() {
  const [active, setActive] = useState(0);
  const tier = pricingTiers[active];
  return (
    <section className="action-plan">
      <h2>Compare managed plans</h2>
      <div role="group" aria-label="Choose a plan to preview">
        {pricingTiers.map((plan, i) => (
          <button type="button" key={plan.id} aria-pressed={i === active} onClick={() => setActive(i)}>{plan.name}</button>
        ))}
      </div>
      <div aria-live="polite">
        <h3>{tier.label}</h3>
        <p>{tier.idealBuyer}</p>
        <p><strong>{formatUserPrice(tier.id)}</strong> · {formatPrice(tier.monthlyMinimum)} monthly minimum</p>
        <a href={tier.learnMoreUrl}>Explore {tier.label}</a>
      </div>
    </section>
  );
}

const evidence = ["Account sign-in policy", "Endpoint coverage list", "Latest restore test", "Incident response contacts"];
function InsurancePrep() {
  const [gathered, setGathered] = useState<string[]>([]);
  return (
    <section className="action-prep">
      <h2>Gather your evidence</h2>
      <p>Mark what you already have for the renewal conversation. Your selections stay on this page.</p>
      {evidence.map(name => (
        <label key={name}>
          <input type="checkbox" checked={gathered.includes(name)} onChange={e => setGathered(e.target.checked ? [...gathered, name] : gathered.filter(n => n !== name))} />
          {name}
        </label>
      ))}
      <p aria-live="polite">{gathered.length === evidence.length ? "Bring these records to the discussion." : `${evidence.length - gathered.length} still to gather`}</p>
    </section>
  );
}

function TeamRoles() {
  return (
    <section className="action-team">
      <h2>Who owns what?</h2>
      <p>Draft a handoff for your next discussion. Selections stay on this page.</p>
      {["Daily requests", "Access changes", "Security alerts", "Recovery tests"].map((task, i) => (
        <label key={task}>
          {task}
          <select defaultValue={["Internal IT", "Shared", "Digerati Experts", "Decide later"][i]}>
            <option>Internal IT</option><option>Digerati Experts</option><option>Shared</option><option>Decide later</option>
          </select>
        </label>
      ))}
    </section>
  );
}

function RecoveryQuestion() {
  const options = [
    ["We have a recent test", "Find the record showing what was restored, how long it took and who confirmed it worked."],
    ["We only see backup logs", "Choose one important system and ask your provider to document a recovery test."],
    ["I’m not sure", "Start with your most time-sensitive business task. Who could bring it back, and which systems would they need?"],
  ];
  const [pick, setPick] = useState<number>();
  return (
    <fieldset className="action-restore">
      <legend>When did you last test a restore?</legend>
      {options.map(([label], i) => (
        <label key={label}><input type="radio" name="last-restore" onChange={() => setPick(i)} checked={pick === i} />{label}</label>
      ))}
      <p aria-live="polite">{pick === undefined ? "Choose an answer for a question to bring to your provider." : options[pick][1]}</p>
    </fieldset>
  );
}

export function CampaignExercise({ slug }: { slug: CampaignSlug }) {
  switch (slug) {
    case "managed-it": return <PlanPreview />;
    case "cyber-insurance": return <InsurancePrep />;
    case "co-managed-it": return <TeamRoles />;
    case "ransomware-readiness": return <RecoveryQuestion />;
    case "email-security": return (
      <article className="action-inbox" data-classification="EXAMPLE">
        <header><Mail aria-hidden="true" /> Example email</header>
        <h2>New bank details for Friday’s payment</h2>
        <p>We’ve changed banks. Please send Friday’s payment to the account in the new attachment. I’m traveling so just reply here.</p>
        <details>
          <summary>What should raise a flag? <ChevronDown aria-hidden="true" /></summary>
          <p>The sender changed payment instructions and discouraged a call. Verify the request using the vendor number already on file.</p>
        </details>
      </article>
    );
    case "healthcare-it": return (
      <section className="action-clinic" data-classification="EXAMPLE">
        <h2>Walk through a day at the practice</h2>
        <ol>
          <li><time>07:30</time><span>Opening shift<strong>Who can sign in at reception?</strong></span></li>
          <li><time>12:00</time><span>Staff handoff<strong>Can the next shift use its own accounts?</strong></span></li>
          <li><time>17:00</time><span>Closing checks<strong>When was a chart last restored in a test?</strong></span></li>
        </ol>
        <p>Illustrative schedule. Keep patient information out of your inquiry.</p>
      </section>
    );
    case "proactive-business": return (
      <section className="action-business">
        <h2>Office or Business?</h2>
        <dl>
          {[pricing.office, pricing.business].map(plan => (
            <div key={plan.id}>
              <dt>{plan.label}</dt>
              <dd>{plan.idealBuyer}</dd>
              <dd>{formatUserPrice(plan.id)} · {formatPrice(plan.monthlyMinimum)} monthly minimum</dd>
            </div>
          ))}
        </dl>
        <a href="/pricing">Compare all plan details</a>
      </section>
    );
    case "cyber-risk-assessment": return (
      <section className="action-finding" data-classification="EXAMPLE">
        <header>Example finding <Check aria-hidden="true" /></header>
        <h2>A former employee still has access</h2>
        <dl>
          <div><dt>Exposure</dt><dd>A shared drive remained available after the employee left.</dd></div>
          <div><dt>Owner</dt><dd>Office manager and IT lead</dd></div>
          <div><dt>Next step</dt><dd>Remove access and verify the result against the departure checklist.</dd></div>
        </dl>
        <a href="/resources/reports/cyber-risk-assessment-sample">Open the sample report</a>
      </section>
    );
  }
}
