import { useState } from "react";
import { formatPrice } from "@/data/pricing";
import type { StorePlanId, StorePlanOption } from "./storeAppModel";

/**
 * Concept 1: tier switcher pills, a dark hero card for the tier being viewed,
 * and three numbered accordions that replace the long bullet lists.
 * Government (GCCH) tiers only appear when the buyer turned them on.
 */
type Section = { title: string; items: string[] };

const SECTIONS: Record<StorePlanOption["baseTier"], Section[]> = {
  office: [
    {
      title: "Endpoint & Security",
      items: [
        "DE CoreStack Network & managed endpoint detection",
        "Stronger MFA, SSO, and advanced email anti-phishing",
      ],
    },
    {
      title: "Support & Device Lifecycle",
      items: ["DE Service Desk & accountable issue ownership"],
    },
    {
      title: "Compliance & Backup",
      items: ["Endpoint backup & annual technology + cyber review"],
    },
  ],
  business: [
    {
      title: "Endpoint & Security",
      items: ["Everything in ProActive Office", "DE Security Foundation with business-hours triage"],
    },
    {
      title: "Support & Device Lifecycle",
      items: ["Semi-annual technology & security reviews"],
    },
    {
      title: "Compliance & Backup",
      items: [
        "Backup & disaster recovery posture + compliance reporting",
        "24/7 MDR available as a paid add-on",
      ],
    },
  ],
  enterprise: [
    {
      title: "Endpoint & Security",
      items: ["Everything in ProActive Business", "Unified security posture & advanced compliance reporting"],
    },
    {
      title: "Support & Device Lifecycle",
      items: ["Quarterly executive reviews"],
    },
    {
      title: "24/7 MDR & Threat Response",
      items: ["24/7 MDR included across your environment", "Custom BCDR architecture"],
    },
  ],
};

function pillLabel(plan: StorePlanOption): string {
  const base = plan.baseTier === "office" ? "Office" : plan.baseTier === "business" ? "Business" : "Enterprise";
  return plan.isGcch ? base + " GCCH" : base;
}

function TierAccent() {
  return (
    <svg className="de-tier-accent" viewBox="0 0 160 120" aria-hidden="true" focusable="false">
      <g fill="none" stroke="#e8b84b" strokeWidth="1">
        <path d="M150 10 L110 10 L90 30 L90 70 L110 90 L150 90" opacity="0.55" />
        <path d="M160 26 L122 26 L106 42 L106 62 L122 78 L160 78" opacity="0.35" />
        <path d="M160 42 L134 42 L122 54 L134 66 L160 66" opacity="0.25" />
      </g>
      <circle cx="90" cy="50" r="3" fill="#e8b84b" opacity="0.8" />
    </svg>
  );
}

export default function StoreTierShowcase({
  plans,
  activePlanId,
  recommendedPlanId,
  users,
  sites,
  onSelect,
}: {
  plans: readonly StorePlanOption[];
  activePlanId: StorePlanId;
  recommendedPlanId: StorePlanId | null;
  users: number;
  sites: number;
  onSelect: (id: StorePlanId) => void;
}) {
  const initial = plans.find((p) => p.id === activePlanId) ?? plans[0];
  const [viewId, setViewId] = useState<StorePlanId>(initial.id);
  const [openSection, setOpenSection] = useState(0);
  const viewed = plans.find((p) => p.id === viewId) ?? initial;
  const inBuild = viewed.id === activePlanId;
  const sections = SECTIONS[viewed.baseTier];
  const priced = viewed.userRate !== null && viewed.siteMinimum !== null;
  const monthly = priced ? Math.max(users * (viewed.userRate ?? 0), sites * (viewed.siteMinimum ?? 0)) : null;

  return (
    <div className="de-tier" data-testid="tier-showcase">
      <div className="de-tier-switch" role="tablist" aria-label="ProActive plans">
        {plans.map((plan) => (
          <button
            key={plan.id}
            type="button"
            role="tab"
            aria-selected={plan.id === viewed.id}
            className={"de-tier-pill" + (plan.id === viewed.id ? " is-active" : "")}
            onClick={() => {
              setViewId(plan.id);
              setOpenSection(0);
            }}
            data-testid={"tier-pill-" + plan.id}
          >
            {pillLabel(plan)}
            {plan.id === activePlanId && (
              <span className="de-tier-pill-dot" aria-label="In your build">
                ✓
              </span>
            )}
          </button>
        ))}
      </div>

      <div className="de-tier-hero" data-testid="tier-hero">
        <TierAccent />
        <div className="de-tier-hero-top">
          <span className="de-tier-kicker">{viewed.shortTier}</span>
          {viewed.baseTier === "business" && <span className="de-tier-reco">Recommended</span>}
          {inBuild && <span className="de-tier-inbuild">✓ In your build</span>}
        </div>
        <div className="de-tier-name">{viewed.label}</div>
        <p className="de-tier-summary">{viewed.summary}</p>
        <div className="de-tier-price">
          {priced ? (
            <>
              <span className="de-tier-price-main">{formatPrice(viewed.userRate ?? 0)}/user est.</span>
              <span className="de-tier-price-sub">{formatPrice(viewed.siteMinimum ?? 0)}/site min</span>
            </>
          ) : (
            <>
              <span className="de-tier-price-main">Custom quote</span>
              <span className="de-tier-price-sub">
                {viewed.mdrIncluded ? "24/7 MDR included" : "Priced after review"}
              </span>
            </>
          )}
        </div>
        {monthly !== null && (
          <div className="de-tier-live">
            For {users} {users === 1 ? "user" : "users"} at {sites} {sites === 1 ? "site" : "sites"}:{" "}
            <strong>{formatPrice(monthly)}/mo est.</strong>
          </div>
        )}
        {recommendedPlanId === viewed.id && viewed.baseTier !== "business" && (
          <div className="de-tier-live">Suggested from your answers.</div>
        )}
      </div>

      <div className="de-tier-accordions">
        {sections.map((section, i) => {
          const open = openSection === i;
          return (
            <div key={section.title} className={"de-tier-acc" + (open ? " is-open" : "")}>
              <button
                type="button"
                className="de-tier-acc-head"
                aria-expanded={open}
                onClick={() => setOpenSection(open ? -1 : i)}
                data-testid={"tier-acc-" + (i + 1)}
              >
                <span className="de-tier-acc-num">0{i + 1}</span>
                <span className="de-tier-acc-title">{section.title}</span>
                <span className="de-tier-acc-icon" aria-hidden="true">
                  {open ? "−" : "+"}
                </span>
              </button>
              {open && (
                <ul className="de-tier-acc-list">
                  {section.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              )}
            </div>
          );
        })}
      </div>

      <button
        type="button"
        className={"de-tier-cta" + (inBuild ? " is-active" : "")}
        onClick={() => onSelect(viewed.id)}
        aria-pressed={inBuild}
        data-testid="tier-cta"
      >
        {inBuild ? "✓ " + viewed.label + " is in your build" : "Select " + viewed.label + " →"}
      </button>
      <p className="de-tier-note">
        Estimates only. Digerati Experts confirms final pricing before anything is billed.{" "}
        {viewed.mdrIncluded
          ? "24/7 MDR is included in this plan."
          : "24/7 MDR is available as a paid add-on on this plan."}
      </p>
    </div>
  );
}
