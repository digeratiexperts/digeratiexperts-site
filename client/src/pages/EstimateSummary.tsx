import { DE_LOGO_PRIMARY } from "@/lib/brandAssets";
import { useState } from "react";
import { createPortal } from "react-dom";
import { ArrowRight, Bookmark, Check, Copy, Printer } from "lucide-react";
import { Link } from "wouter";
import { TIER_ORDER } from "@/lib/proactiveCoverage";
import { pricing } from "@/data/pricing";
import { displayEstimate, estimateQuery, readEstimate, type Estimate } from "./estimateJourney";
import "./estimateJourney.css";

const storageKey = "de.proactive.estimate.v1";

function readSaved() {
  try {
    const query = localStorage.getItem(storageKey);
    return query ? readEstimate(new URLSearchParams(query)) : null;
  } catch { return null; }
}

function EstimateMath({ value }: { value: Estimate }) {
  const facts = displayEstimate(value);
  return (
    <div className="de-estimate-math">
      <div><span>Users · {facts.perUser}</span><b>{facts.userTotal}</b></div>
      <div><span>Sites · {facts.perSite}</span><b>{facts.siteTotal}</b></div>
      <p>{facts.reason} Only the higher amount applies.</p>
    </div>
  );
}

type Props = {
  value: Estimate | null;
  onRestore: (value: Estimate) => void;
  context: string;
};

export function EstimateSummary({ value, onRestore, context }: Props) {
  const [saved, setSaved] = useState(readSaved);
  const [status, setStatus] = useState("");
  const [manualLink, setManualLink] = useState("");
  const facts = value && displayEstimate(value);
  const query = value ? estimateQuery(value) : "";
  const savedCurrent = saved && query === estimateQuery(saved);
  const printSummary = value && facts && typeof document !== "undefined" && createPortal(
    <section className="de-estimate-print">
      <img src={DE_LOGO_PRIMARY} alt="Digerati Experts" width="205" />
      <p>Monthly estimate · {new Date().toLocaleDateString("en-US")}</p>
      <h1>{facts.label}</h1>
      <p>{facts.size}</p>
      <h2>{facts.monthly} per month to start</h2>
      <EstimateMath value={value} />
      <p>Discussion preferences · {facts.focus}</p>
      <p>The calculation uses the published plan rate and site minimum. Requested coverage, add-ons,
        hardware, setup and assessment costs may change the total. Final scope and pricing require a Cyber Risk Assessment.</p>
      <p>Planning estimate only. Visit digeratiexperts.com/pricing to refresh it.</p>
    </section>, document.body,
  );

  function save() {
    if (!value) return;
    try {
      localStorage.setItem(storageKey, query);
      setSaved(value);
      setStatus("Saved on this device. Restore it here when you return.");
    } catch { setStatus("Storage is unavailable. Use Copy link or Print instead."); }
  }

  function forget() {
    try {
      localStorage.removeItem(storageKey);
      setSaved(null);
      setStatus("Saved estimate removed from this device.");
    } catch { setStatus("Storage is unavailable. Check your browser settings."); }
  }

  async function copy() {
    const url = new URL("/pricing?" + query + context + "#monthly-estimate", window.location.origin).href;
    try {
      await navigator.clipboard.writeText(url);
      setStatus("Link copied. It includes the plan, counts and preferences only.");
      setManualLink("");
    } catch {
      setManualLink(url);
      setStatus("Select the link below and copy it manually.");
    }
  }

  return (
    <div className="de-estimator-controls" data-testid="estimate-summary">
      <div className="de-estimate-receipt">
        {value && facts ? <>
          <div>
            <label htmlFor="estimate-plan">Your selected plan</label>
            <select id="estimate-plan" value={value.plan} onChange={e => {
              const plan = TIER_ORDER.find(t => t === e.target.value);
              if (plan) onRestore({ ...value, plan });
              setManualLink(""); setStatus("");
            }}>
              {TIER_ORDER.map(t => <option key={t} value={t}>{pricing[t].label}</option>)}
            </select>
            <p>{facts.size}</p>
          </div>
          <EstimateMath value={value} />
          <div>
            <p aria-live="polite" aria-atomic="true" className="de-estimate-total">
              <span className="sr-only">{facts.label} starts at </span>
              <strong>{facts.monthly}</strong> / month
            </p>
            <Link href={"/book?" + query + context} className="de-estimate-next" data-testid="estimate-book">
              Discuss this estimate <ArrowRight aria-hidden="true" size={17}/>
            </Link>
          </div>
        </> : <p role="status">Enter a whole number of users and sites to see your estimate.</p>}
      </div>
      {facts && <p className="de-estimate-note">
        <strong>For discussion · {facts.focus}</strong> &nbsp; These preferences guide plan selection.
        The estimate uses the base rate only. Add-ons, setup, hardware and assessment costs are separate.
      </p>}
      <div className="de-estimate-tools">
        <button type="button" disabled={!value || !!savedCurrent} onClick={save}>
          {savedCurrent ? <Check aria-hidden="true" /> : <Bookmark aria-hidden="true" />}
          {savedCurrent ? "Saved on device" : saved ? "Replace saved estimate" : "Save on device"}
        </button>
        <button type="button" disabled={!value} onClick={copy}><Copy aria-hidden="true" />Copy link</button>
        <button type="button" disabled={!value} onClick={() => window.print()}><Printer aria-hidden="true" />Print</button>
        {saved && !savedCurrent && <button type="button" data-testid="estimate-restore" onClick={() => {
          onRestore(saved); setStatus("Saved settings restored at current rates."); setManualLink("");
        }}>Restore {pricing[saved.plan].label} · {displayEstimate(saved).size}</button>}
        {saved && <button type="button" onClick={forget}>Remove saved estimate</button>}
      </div>
      <p role="status" className="de-estimate-feedback">{status}</p>
      {manualLink && manualLink.includes("?" + query + context + "#") && <input
        type="text" readOnly value={manualLink} aria-label="Link to your estimate" autoFocus
        onFocus={e => e.currentTarget.select()} onClick={e => e.currentTarget.select()}
      />}
      {printSummary}
    </div>
  );
}

export function BookingEstimate({ value, context }: { value: Estimate; context: string }) {
  const facts = displayEstimate(value);
  return (
    <section className="de-booking-receipt" aria-label="Your pricing estimate" data-testid="booking-estimate">
      <div>
        <p>Estimate for your call</p>
        <h2>{facts.label} · {facts.monthly}/mo</h2>
        <p>{facts.size} · {facts.focus}</p>
        <p>Starting estimate based on current rates. Mention these details when you book.</p>
      </div>
      <Link href={"/pricing?" + estimateQuery(value) + context + "#monthly-estimate"}>Edit estimate</Link>
    </section>
  );
}
