import { useState } from "react";
import { ArrowRight, ChevronRight, UserPlus, Laptop, KeyRound, UserRoundMinus, Replace, ClipboardCheck } from "lucide-react";
import { pricingTiers, formatPrice, formatUserPrice } from "@/data/pricing";
import "./ServiceTools.css";

export function RecoveryTargets({items}:{items:{name:string;rpo:string;rto:string}[]}) {
  return <figure className="svc-recovery">
    <figcaption>How much work could you lose?</figcaption>
    <div className="svc-interval" aria-hidden="true"><span>Last good copy</span><span>Outage</span><span>Work resumes</span></div>
    <table>
      <thead><tr><th>Plan</th><th>Data loss limit <small>(RPO)</small></th><th>Time to recover <small>(RTO)</small></th></tr></thead>
      <tbody>{items.map(item=><tr key={item.name}><th scope="row">{item.name.replace("BCDR ","")}</th><td>{item.rpo}</td><td>{item.rto}</td></tr>)}</tbody>
    </table>
    <p>These are targets. Your agreement sets the terms and scheduled restore tests check the results.</p>
    <a href="#picker">Set your recovery targets</a>
  </figure>;
}

const changes = [
  { label: "New hire", icon: UserPlus, title:"Ready for the first sign-in", details:["Confirm the role and who approves access.","Set up the device and assigned applications.","Test sign-in with the employee."] },
  { label: "Role change", icon: Replace, title:"A clean move between teams", details:["Identify files the employee still owns.","Remove access from the previous role.","Verify the new team’s tools with the manager."] },
  { label: "Departure", icon: UserRoundMinus, title:"A documented handoff", details:["Agree on the timing with the manager.","Transfer work and revoke account access.","Confirm device return and flag exceptions."] },
];

export function EmployeeChange({items}:{items:{name:string;starting_price:number|null}[]}) {
  const [action,choose]=useState(0);
  return <div className="svc-hire">
    <div role="group" aria-label="Example employee change">
      {changes.map(({label,icon:Icon},i)=><button type="button" aria-pressed={i===action} onClick={()=>choose(i)} key={label}><Icon/>{label}</button>)}
    </div>
    <div role="status">
      <strong>{changes[action].title}</strong>
      <ul>{changes[action].details.map((step,i)=>{
        const Icon=[ClipboardCheck,KeyRound,Laptop][i];
        return <li key={step}><Icon/>{step}</li>;
      })}</ul>
    </div>
    <details><summary>View package starting rates</summary>
      {items.map(item=><p key={item.name}><b>{item.name}</b> {item.starting_price ? "From $" + item.starting_price + "/user/mo" : "Custom pricing"}</p>)}
      <p>A monthly minimum applies. Confirm scope on a discovery call.</p>
    </details>
  </div>;
}

const jobs = ["First response","Vendor coordination","System maintenance","Escalations"];
const owners = ["Your team","DE","Shared"];
export function ResponsibilityPlanner() {
  const initial=[0,2,1,2];
  const [assigned,setAssigned]=useState(initial);
  const total=assigned.filter(v=>v===0).length;
  const shared=assigned.filter(v=>v===2).length;
  return <div className="svc-handoff">
    <h2>Draft a division of work</h2>
    <p>Choose who you’d like to handle each task. Your business keeps approval authority.</p>
    <div>{jobs.map((task,i)=><label key={task}>{task}
      <select value={assigned[i]} onChange={e=>setAssigned(assigned.map((v,j)=>i===j?Number(e.target.value):v))}>
        {owners.map((owner,j)=><option key={owner} value={j}>{owner}</option>)}
      </select>
    </label>)}</div>
    <p role="status">Your team {total} · DE {jobs.length-total-shared} · Shared {shared}</p>
    <p><small>For discussion only. Your choices stay on this page.</small></p>
    <button type="button" onClick={()=>setAssigned(initial)}>Reset assignments</button>
  </div>;
}

export function TransferChecklist({items}:{items:string[]}) {
  const [checks,setChecks]=useState(()=>items.map(()=>false));
  const done=checks.filter(Boolean).length;
  return <fieldset className="svc-transition">
    <legend className="sr-only">Records in our control</legend>
    <div>
      <span role="status">{done} of {items.length} confirmed</span>
      <button type="button" onClick={()=>setChecks(items.map(()=>false))}>Reset checklist</button>
    </div>
    <progress value={done} max={items.length} aria-label="Records confirmed"/>
    {items.map((item,i)=><label key={item}><input type="checkbox" checked={checks[i]} onChange={()=>setChecks(checks.map((v,j)=>i===j?!v:v))}/>{item}</label>)}
    <p>Check off records you already control. Keep passwords in your own secure system. This page does not save your answers.</p>
  </fieldset>;
}

export function PlanSelector(){
  const [active,select]=useState(0);
  const plan=pricingTiers[active];
  return <div className="svc-plan-browser">
    <div role="group" aria-label="Preview a ProActive plan">
      {pricingTiers.map(({name,user},index)=><button key={name} type="button" aria-pressed={active===index} onClick={()=>select(index)}>{name}<span>${user}/user/mo</span></button>)}
    </div>
    <div role="status">
      <div><strong>{plan.label}</strong><p>{plan.idealBuyer}</p></div>
      <div><b>{formatUserPrice(plan.id)}</b><p>{formatPrice(plan.monthlyMinimum)} monthly minimum</p></div>
      <a href={plan.learnMoreUrl}>See {plan.name} coverage</a>
    </div>
    <p>Starting rates. We confirm scope for your team and sites after a Cyber Risk Assessment.</p>
  </div>;
}

const serviceTasks = [
  { name:"Run the office", links:[
    ["Day-to-day IT support", "managed-it-support"], ["Set up employees", "managed-workplace"], ["Share tasks with DE","co-managed-it"], ["Switch providers","switching-it-providers"], ["Route calls and meetings","/services/ucaas"],
  ]},
  { name:"Protect the business", links:[
    ["Train employees","security-awareness"], ["Investigate an alert","threat-detection"], ["Monitor security","security-operations"], ["Review account and device protection","unified-security"],
  ]},
  { name:"Protect and recover data", links:[
    ["Control file sharing","data-encryption"], ["Back up cloud files","cloud-backup"], ["Recover after an outage","backup-disaster-recovery"],
  ]},
  { name:"Plan ahead", links:[
    ["Prepare for an audit","compliance-reports"], ["Plan an IT budget","vcio-strategy"], ["Evaluate an AI investment","efficiency-before-ai"], ["Scope a one-time project","standalone-services"],
  ]},
];

export function ServiceDirectory(){
  const [selected,setSelected]=useState(0);
  return <section className="svc-directory" aria-labelledby="service-index-title">
    <h2 id="service-index-title">Find a service by task</h2>
    <div>
      <div role="group" aria-label="Select a goal">
        {serviceTasks.map(({name},i)=><button type="button" aria-controls="service-options" aria-pressed={selected===i} key={name} onClick={()=>setSelected(i)}>{name}<ChevronRight aria-hidden="true" size={20}/></button>)}
      </div>
      <ul id="service-options" aria-live="polite">
        {serviceTasks[selected].links.map(([task,slug])=><li key={slug}><a href={slug.startsWith("/")?slug:"/solutions/"+slug}>{task}<ArrowRight aria-hidden="true" size={19}/></a></li>)}
      </ul>
    </div>
  </section>;
}
