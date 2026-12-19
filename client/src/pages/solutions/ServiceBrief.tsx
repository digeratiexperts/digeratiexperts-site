import { useId, useState } from "react";
import { CalendarDays, CircleCheck, File, FolderClosed, Inbox, KeyRound, LockKeyhole, Mail, Monitor, Network, UserRound } from "lucide-react";
import { InteriorVisual } from "@/approved/InteriorVisual";
import { pricingTiers, formatPrice, formatUserPrice, type ProActiveTier } from "@/data/pricing";
import { industryStories } from "../industries/industryStories";
import "./ServiceBrief.css";

// Each scene is a self-contained example. Nothing here sends an email, changes
// an account, reads a client's activity or stores the visitor's choices.
function MailExercise() {
  const [answer, choose] = useState("");
  return <article className="svc-mail">
    <header><span><Inbox /> Inbox</span> Training example</header>
    <p className="svc-mail-subject">Revised payment details</p>
    <p>“We’ve switched banks. Please use the new account for today’s invoice.”</p>
    <fieldset>
      <legend>What would you do first?</legend>
      <div>
        <button type="button" aria-pressed={answer === "reply"} onClick={() => choose("reply")}>Reply to this email</button>
        <button type="button" aria-pressed={answer === "call"} onClick={() => choose("call")}>Call a known number</button>
      </div>
    </fieldset>
    <p role="status">{answer === "reply" ? "A reply could reach the same person who sent the request. Try an independent channel." : answer === "call" ? "Good choice. Use a number already on file and check with the authorized approver." : "Choose an action to see how it affects the payment."}</p>
  </article>;
}

function SharingPreview() {
  const [limited, setLimited] = useState(true);
  return <figure className="svc-share">
    <figcaption>Example file permissions</figcaption>
    <div className="svc-share-doc"><File /> Project proposal.pdf</div>
    <div className="svc-share-path"><span /><LockKeyhole /><span /></div>
    <label>Who can open the link?
      <select value={limited ? "client" : "all"} onChange={e=>setLimited(e.target.value === "client")}>
        <option value="client">Only the named client</option>
        <option value="all">Anyone with the link</option>
      </select>
    </label>
    <p role="status">{limited ? "The client must sign in. Forwarding the link alone won’t give a colleague access." : "A forwarded link could expose the file to someone the owner never approved."}</p>
  </figure>;
}

function IncidentReview() {
  const [step, setStep] = useState(0);
  const events = [
    ["08:41", "New sign-in", "A sign-in comes from an unfamiliar device."],
    ["08:45", "Owner check", "The employee confirms they did not sign in."],
    ["08:52", "Response", "The authorized responder ends the session and starts a review."],
  ];
  return <figure className="svc-event">
    <figcaption>Example incident timeline</figcaption>
    <svg viewBox="0 0 440 124" aria-hidden="true" fill="none">
      <path d="M20 28H420M20 62H420M20 96H420" stroke="#4f4956" strokeDasharray="2 5"/>
      <path d="M20 96h43l8-12 6 20 9-69 10 61h29l9-18 9 21 16-5h28l16-26 6 39 11-89 14 80 9-10 12 8h63l12-14 7 19 17-39 9 34h57" stroke="#ff83bb" strokeWidth="2.8" strokeLinejoin="round"/>
      {[[86,35],[220,18],[354,62]].map(([x,y],i)=><circle key={x} cx={x} cy={y} r={i===step?8:4} stroke="#171721" strokeWidth="2" fill={i===step?"#fff":"#ff83bb"}/>)}
    </svg>
    <div role="group" aria-label="Inspect an event">
      {events.map(([time,name],i)=><button key={name} type="button" aria-pressed={step===i} onClick={()=>setStep(i)}><time>{time}</time>{name}</button>)}
    </div>
    <p role="status">{events[step][2]}</p>
    <small>Illustrative times only. Response terms depend on the agreement.</small>
  </figure>;
}

function RenewalSchedule() {
  return <figure className="svc-calendar">
    <figcaption><CalendarDays/> Example renewal calendar</figcaption>
    <ol>
      <li><time>Mar 05</time><b>File sharing</b><span>Check active seats</span></li>
      <li><time>Mar 12</time><b>Backup</b><span>Review retention</span></li>
      <li><time>Mar 27</time><b>Collaboration</b><span>Check for overlap</span></li>
    </ol>
    <p>Put the decision on the calendar before the earliest cancellation deadline.</p>
  </figure>;
}

function CoverageMap() {
  const paths = [
    { name:"Identity", icon:KeyRound, task:"Confirm which applications close when the company account is disabled." },
    { name:"Work device", icon:Monitor, task:"Confirm device return and check how locally stored files will be handed over." },
    { name:"Email", icon:Mail, task:"Review forwarding, delegated permissions and who should receive incoming requests." },
    { name:"Other apps", icon:Network, task:"Ask the vendor to confirm removal of accounts with separate passwords." },
  ];
  const [step,setStep] = useState(0);
  return <figure className="svc-map">
    <figcaption>Example access review</figcaption>
    <div role="group" aria-label="Explore what happens when an employee leaves">
      <span><UserRound/> Employee leaving</span>
      {paths.map(({icon:Icon,name},i)=><button type="button" key={name} aria-pressed={step===i} onClick={()=>setStep(i)}><Icon/>{name}</button>)}
    </div>
    <p role="status">{paths[step].task}</p>
  </figure>;
}

function ProjectAccess() {
  const [role,setRole] = useState(1);
  const story = industryStories["professional-services"];
  return <figure className="svc-project" data-testid="featured-industry-scenario">
    <figcaption>
      <div>
        <small className="mb-3 block text-sm font-semibold tracking-normal text-[#a6004c]">Illustrative scenario</small>
        <h2>{story.headline}</h2>
      </div>
    </figcaption>
    <p>{story.lead}</p>
    <div role="group" aria-label="View example workspace as">
      {["Project lead","Contractor","Client"].map((name,i)=><button key={name} type="button" aria-pressed={role===i} onClick={()=>setRole(i)}>{name}</button>)}
    </div>
    <ul aria-live="polite">
      {["Internal estimates","Working drawings","Approved deliverables"].map((file,i)=>{
        const visible=role===0||i===role;
        return <li key={file}><FolderClosed/>{file}<span>{visible?<CircleCheck/>:<LockKeyhole/>}{visible?"Visible":"Restricted"}</span></li>;
      })}
    </ul>
    <p>Switch roles to check each view. <a className="font-semibold text-[#a6004c] underline underline-offset-4" href="#example">Follow the contractor’s access review</a></p>
  </figure>;
}

function FileRestore() {
  const id=useId();
  const [point,pick] = useState(1);
  const versions = [["8 am","Before corrections"],["11 am","Approved totals"],["2 pm","Worksheet missing"]];
  return <figure className="svc-restore">
    <figcaption>Payroll.xlsx <span>Example version history</span></figcaption>
    <div role="group" aria-label="Review a recovery point">{versions.map(([time],i)=><button type="button" key={time} aria-controls={id} aria-pressed={point===i} onClick={()=>pick(i)}>{time}</button>)}</div>
    <p role="status" id={id}><b>{versions[point][1]}</b>{["An older copy still needs the morning’s corrections.","Restore this version to a separate folder for the owner to verify.","The current version is missing a worksheet. Check an earlier copy."][point]}</p>
  </figure>;
}

export function ServiceBrief({topic}:{topic:string}) {
  switch(topic){
    case "security-awareness": return <MailExercise/>;
    case "data-encryption": return <SharingPreview/>;
    case "threat-detection": return <IncidentReview/>;
    case "vcio-strategy": return <RenewalSchedule/>;
    case "unified-security": return <CoverageMap/>;
    case "professional-services": return <ProjectAccess/>;
    case "cloud-backup": return <FileRestore/>;
    case "managed-it-support": return <div className="svc-desk"><InteriorVisual/><a href="/support/submit-ticket">Already a client? Submit a ticket</a></div>;
    case "security-operations": return <div className="svc-ops"><InteriorVisual/></div>;
    case "compliance-reports": return <div className="svc-evidence"><InteriorVisual/><a href="/resources/reports/cyber-risk-assessment-sample">View a sample risk assessment</a></div>;
    default: return null;
  }
}

export const scopeHeadings:Record<string,string> = {
  "managed-it-support":"Which requests can the team handle?",
  "security-awareness":"What your staff will practice",
  "data-encryption":"Where your data needs protection",
  "threat-detection":"From first alert to follow-up",
  "vcio-strategy":"Decisions for your next business review",
  "unified-security":"Systems we review together",
  "professional-services":"How we support client work",
  "cloud-backup":"What gets backed up and tested?",
  "security-operations":"Who monitors, investigates and reports?",
  "compliance-reports":"What goes into the evidence file?",
};

export function ServiceScope({topic,features}:{topic:string;features:{title:string;description:string}[]}) {
  const rows = ["security-operations","vcio-strategy","compliance-reports","professional-services"];
  if(rows.includes(topic)) return <dl className="svc-scope-rows">{features.map(f=><div key={f.title}><dt>{f.title}</dt><dd>{f.description}</dd></div>)}</dl>;
  return <div className="svc-scope-answers">{features.map(f=><details key={f.title}><summary>{f.title}</summary><p>{f.description}</p></details>)}</div>;
}

// The old fixed matrix carried prices and coverage separately from the
// catalog. Reuse the same source as Pricing for the summary and all choices.
export function ServiceComparison({initialPlan}:{initialPlan:ProActiveTier}) {
  const [plan, setPlan] = useState(initialPlan);
  const id = useId();
  return <div className="svc-price-summary" data-testid="service-capability-matrix">
    <div>
      <h2>Compare plan coverage</h2>
      <p>Start with {initialPlan.label}, then select another plan to see what changes. The assessment confirms scope and any extra costs.</p>
      <div role="group" aria-label="Choose a plan to compare">
        {pricingTiers.map(tier=><button key={tier.id} type="button" aria-pressed={plan.id===tier.id}
          aria-controls={id} onClick={()=>setPlan(tier)}>
          <strong>{tier.name}</strong>
          <span>{formatUserPrice(tier.id)}</span>
        </button>)}
      </div>
      <a href="/pricing">Compare all four plans and estimate costs</a>
    </div>
    <div id={id} aria-live="polite" aria-atomic="true" data-testid="service-matrix-full">
      <div data-testid={`plan-${plan.id}`}>
        <h3>{plan.label}</h3>
        <p>From <strong>{formatUserPrice(plan.id)}</strong> with a <strong>{formatPrice(plan.monthlyMinimum)}</strong> monthly minimum.</p>
        <ul>{plan.inclusions.map(item=><li key={item}>{item}</li>)}</ul>
        <a href={plan.learnMoreUrl} data-testid={`button-learn-more-${plan.id}`}>Explore {plan.label}</a>
      </div>
    </div>
  </div>;
}
