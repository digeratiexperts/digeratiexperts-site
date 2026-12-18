import { useState } from "react";
import { HardDrive, Laptop, Router, ShieldCheck, UserRound } from "lucide-react";
import { type ProActiveTier, formatPrice, monthlyForSeats } from "@/data/pricing";
import "./ServiceTier.css";

// This is a base-rate illustration only. The canonical pricing module applies
// the plan minimum and the full estimator owns all additional scope.
function EntryEstimate({tier}:{tier:ProActiveTier}) {
  const [count,setCount]=useState(10);
  const base=monthlyForSeats(tier.id,count);
  return <div className="svc-seat-cost">
    <label htmlFor="entry-headcount">Example team size <span>{count} {count===1?"person":"people"}</span></label>
    <input id="entry-headcount" type="range" min="1" max="75" value={count} onChange={event=>setCount(Number(event.target.value))}/>
    <output htmlFor="entry-headcount"><b>{formatPrice(base)}</b> / month</output>
    <p>{count} × {formatPrice(tier.user)} = {formatPrice(count*tier.user)}. {count*tier.user<tier.monthlyMinimum?"The monthly minimum applies.":"The per-user total meets the monthly minimum."}</p>
    <small>Base rate only. Site requirements, setup, equipment and additional services can change the total.</small>
  </div>;
}

function OfficeMap(){
  return <figure className="svc-office-map">
    <figcaption>What the Office plan connects</figcaption>
    <div>
      <span><Router/> Office network</span>
      <span><UserRound/> User access</span>
      <span><Laptop/> Workstation</span>
      <span><HardDrive/> Device backup</span>
    </div>
    <p>Endpoint backup protects the device. Discuss separate recovery options for servers and cloud storage.</p>
  </figure>;
}

function BusinessReviews(){
  return <figure className="svc-year">
    <figcaption>A year of security reviews</figcaption>
    <ol aria-hidden="true">{Array.from({length:12},(_,i)=><li key={i}>{i+1}</li>)}</ol>
    <dl>
      <div><dt>Each month</dt><dd>Health and security report</dd></div>
      <div><dt>Twice a year</dt><dd>Technology and security review with leadership</dd></div>
    </dl>
    <p>Business includes business-hours alert triage. Around-the-clock managed detection and response is a paid add-on.</p>
  </figure>;
}

function ExecutiveAgenda(){
  return <article className="svc-board">
    <div><ShieldCheck/> Example board agenda</div>
    <h2>Quarterly risk review</h2>
    <dl>
      <div><dt>Incidents</dt><dd>What changed since the last review?</dd></div>
      <div><dt>Readiness</dt><dd>Which recovery paths still need testing?</dd></div>
      <div><dt>Investment</dt><dd>Which risks need a budget decision?</dd></div>
    </dl>
    <p>Executive reviews include vCIO and vCISO input.</p>
  </article>;
}

export function ServiceTier({tier}:{tier:ProActiveTier}) {
  switch(tier.id){
    case "it":return <EntryEstimate tier={tier}/>;
    case "office":return <OfficeMap/>;
    case "business":return <BusinessReviews/>;
    case "enterprise":return <ExecutiveAgenda/>;
  }
}
