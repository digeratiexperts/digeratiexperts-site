import React, { useState } from "react";
import { Building2, Globe2, Cloud } from "lucide-react";
import type { CuratedSolutionFamily } from "@/lib/businessNeeds";

type Family = CuratedSolutionFamily["id"];

/** Local planning examples. They never populate a draft, request, or estimate. */
export function BuyScope({ family }: { family: Family }) {
  const [choice, setChoice] = useState(0);
  const [hours, setHours] = useState(4);
  const [checks, setChecks] = useState<string[]>([]);
  const choose = (labels: string[], prompt: string) => (
    <div className="buy-options" role="group" aria-label={prompt}>
      {labels.map((label, i) => (
        <button type="button" key={label} aria-pressed={choice === i} onClick={() => setChoice(i)}>{label}</button>
      ))}
    </div>
  );
  const checklist = (items: string[]) => (
    <fieldset className="buy-checks">
      <legend className="sr-only">Planning checklist</legend>
      {items.map(item => (
        <label key={item}>
          <input type="checkbox" checked={checks.includes(item)}
            onChange={event => setChecks(event.target.checked ? [...checks, item] : checks.filter(x => x !== item))} />
          {item}
        </label>
      ))}
    </fieldset>
  );

  switch (family) {
    case "it_operations":
      return <>
        <h2>Who needs help?</h2>
        {choose(["One employee", "A department", "The entire office"], "Example support request")}
        <p aria-live="polite">{[
          "One person cannot print. Identify the device and printer, then check whether anyone else can use it.",
          "Accounting cannot open the shared folder. Record which group is affected and the next deadline.",
          "The office has lost internet access. Identify the site, critical work that has stopped and an alternate way to reach your staff.",
        ][choice]}</p>
      </>;
    case "endpoint_devices":
      return <>
        <h2>Separate ownership from access</h2>
        <dl className="buy-record">
          <div><dt>Company laptop</dt><dd>Who installs updates and verifies the device before handoff?</dd></div>
          <div><dt>Personal phone</dt><dd>Which work apps need access and what can be removed when the employee leaves?</dd></div>
          <div><dt>Shared workstation</dt><dd>How does each person sign in and end a shift?</dd></div>
        </dl>
      </>;
    case "identity_access":
      return <>
        <h2>When a job changes, so should access.</h2>
        <ol className="buy-steps">
          <li><strong>Join</strong>Confirm the role and who approves it.</li>
          <li><strong>Transfer</strong>Remove old permissions and check new ones.</li>
          <li><strong>Leave</strong>Revoke access and hand off files.</li>
        </ol>
      </>;
    case "email_collaboration":
      return <>
        <h2>Plan a shared inbox</h2>
        <div className="buy-inbox">
          <span>To</span><strong>accounts@example.com</strong>
          <span>Subject</span><strong>Invoice question</strong>
        </div>
        <p>Who should see this message and reply on behalf of accounting?</p>
      </>;
    case "cybersecurity_operations":
      return <>
        <h2>Who makes the call?</h2>
        <p>A sign-in alert arrives after closing. Walk through the handoff.</p>
        <details><summary>Who reviews the alert?</summary><p>Identify the responder and check which hours the agreement covers.</p></details>
        <details><summary>Who can authorize a lockout?</summary><p>Name the decision maker and a backup contact if the first person cannot be reached.</p></details>
      </>;
    case "network_connectivity":
      return <>
        <h2>Trace a lost connection</h2>
        <div className="buy-link-map" aria-label="Illustrative connection path">
          <span><Building2 aria-hidden="true"/>Office</span><i aria-hidden="true"/>
          <span><Globe2 aria-hidden="true"/>Internet</span><i aria-hidden="true"/>
          <span><Cloud aria-hidden="true"/>Cloud app</span>
        </div>
        {choose(["One device is offline", "Everyone is offline"], "Who lost the connection?")}
        <p aria-live="polite">{choice === 0
          ? "Check whether another device on the same network can reach the same application."
          : "Identify the affected locations, which applications must stay online and whether each office has a backup connection."}</p>
      </>;
    case "backup_continuity":
      return <>
        <h2>When does work have to resume?</h2>
        <div className="buy-clock"><span>Outage at 8 am</span>
          <output aria-live="polite">{(8 + hours) % 12 || 12} {(8 + hours) % 24 < 12 ? "am" : "pm"}{hours >= 16 ? " next day" : ""}</output>
        </div>
        <label>Recovery target · {hours} {hours === 1 ? "hour" : "hours"}
          <input type="range" min={1} max={24} value={hours} aria-valuetext={hours + (hours === 1 ? " hour" : " hours")} onChange={e => setHours(Number(e.currentTarget.value))} />
        </label>
        <p>This example sets a planning goal. Confirm achievable recovery times with a restore test.</p>
      </>;
    case "compliance_risk":
      return <>
        <h2>What supports an audit answer?</h2>
        <blockquote>“Who reviewed the list of administrators?”</blockquote>
        <p>Bring the date of the last review, the approver’s role and a record of actions taken. Keep sensitive documents out of the quote request.</p>
      </>;
    case "security_awareness":
      return <>
        <h2>A supplier changes their bank details.</h2>
        <p>Which first step would you take?</p>
        <div className="buy-options" role="group" aria-label="Practice question">
          {["Reply to the email", "Call a known number"].map((label,i) =>
            <button key={label} type="button" aria-pressed={choice === i + 1} onClick={() => setChoice(i + 1)}>{label}</button>
          )}
        </div>
        <p role="status">{choice === 1 ? "A reply can go straight to an impersonator. Verify with a trusted contact before changing payment details." : choice === 2 ? "Yes. Use a number you already had on file and follow the payment approval process." : "Try an answer to see why it matters."}</p>
      </>;
    case "business_communications":
      return <>
        <h2>Where should a caller land?</h2>
        <label className="buy-select">When a call comes in
          <select value={choice} onChange={e => setChoice(Number(e.currentTarget.value))}>
            <option value={0}>During office hours</option>
            <option value={1}>When everyone is busy</option>
            <option value={2}>After closing</option>
          </select>
        </label>
        <p aria-live="polite">{["Reception answers and transfers to the right department.", "The caller joins a queue with a callback option.", "A recorded message explains hours and the after-hours contact."][choice]}</p>
      </>;
    case "hardware_lifecycle":
      return <>
        <h2>Before the old laptop leaves</h2>
        {checklist(["Confirm the replacement works", "Verify the user can open their files", "Assign responsibility for secure disposal"])}
        <progress aria-label="Handoff checks completed" max={3} value={checks.length} />
        <p role="status">{checks.length} of 3 handoff checks complete. This list resets when you leave.</p>
      </>;
    case "documentation_standards":
      return <>
        <h2>Inside a useful runbook</h2>
        <div className="buy-page">
          <strong>Opening a new office</strong>
          <ol><li>Site contacts and service providers</li><li>Network diagram and equipment inventory</li><li>Opening checks, escalation and sign-off</li></ol>
          <small>Owner · Operations &nbsp; / &nbsp; Review · After each change</small>
        </div>
      </>;
    case "technology_strategy":
      return <>
        <h2>Put decisions on a calendar</h2>
        <dl className="buy-roadmap">
          <div><dt>Now</dt><dd>Inventory contracts, risks and renewal dates.</dd></div>
          <div><dt>Next quarter</dt><dd>Choose the projects that need a budget and an owner.</dd></div>
          <div><dt>Year end</dt><dd>Compare results with the original business goals.</dd></div>
        </dl>
      </>;
  }
}
