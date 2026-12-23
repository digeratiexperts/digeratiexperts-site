import { Link } from "wouter";
import {
  CUSTOM_BUILDOUT_PER_SITE_MONTHLY_MIN,
  ESSENTIALS_PER_SITE_MONTHLY,
  ONBOARDING_CLASS_MINIMUMS,
  estimatePathMonthly,
  recommendServicePath,
} from "@shared/storePricingRules";
import { pricing } from "@/data/pricing";

/**
 * Diagnostic-first front door for the Store and public pricing.
 * Risk, gaps, and cost of inaction come before annualized tier numbers.
 * Every figure is an estimate (est.) aligned with the Intelligence Hub.
 */

export const DIAGNOSTIC_ENTRY_SKUS = [
  {
    sku: "DE-DIG-ASMT-DMARC-OT",
    name: "Email Authentication Check",
    price: "$249 est.",
    blurb: "SPF, DKIM, and DMARC review that shows whether your domain can be spoofed.",
  },
  {
    sku: "DE-DIG-ASMT-QUICK-OT",
    name: "Quick Security Posture Assessment",
    price: "$299 est.",
    blurb: "Fast risk score and ranked gaps across identity, endpoints, email, and backup.",
  },
  {
    sku: "DE-DIG-ASMT-CSRA-OT",
    name: "Cybersecurity Risk Assessment",
    price: "$2,500 est.",
    blurb: "Guided assessment with an executive report, ranked risks, and cost of inaction.",
  },
  {
    sku: "DE-SVC-BLK-5HR-OT",
    name: "Support Blocks",
    price: "$800–$2,800 est.",
    blurb: "Pre-paid 5, 10, or 20 hour blocks for focused fixes without a managed contract.",
  },
] as const;

export const SMALL_CLIENT_ONRAMPS = [
  {
    sku: "DE-SVC-ESSENTIALS-MON-MO",
    name: "DE Essentials Monitoring",
    price: "$" + ESSENTIALS_PER_SITE_MONTHLY + "/site/mo est.",
    blurb: "Baseline monitoring for 1–3 users. Not full managed IT.",
  },
  {
    sku: "DE-SVC-CUSTOM-BUILDOUT-MO",
    name: "Custom Buildout",
    price: "From $" + CUSTOM_BUILDOUT_PER_SITE_MONTHLY_MIN + "/site/mo est.",
    blurb: "Base services plus one selected module for up to 6 users.",
  },
] as const;

export const BASELINE_TIER_LINE =
  "ProActive baseline (est.): IT $" + pricing.it.user +
  " · Office $" + pricing.office.user + " / $" + pricing.office.monthlyMinimum.toLocaleString() + " min" +
  " · Business $" + pricing.business.user + " / $" + pricing.business.monthlyMinimum.toLocaleString() + " min" +
  " · Enterprise $" + pricing.enterprise.user + " / $" + pricing.enterprise.monthlyMinimum.toLocaleString() + " min (24/7 MDR included). Per user / month.";

const PATH_LABELS: Record<string, string> = {
  essentials: "DE Essentials Monitoring",
  custom_buildout: "Custom Buildout",
  proactive_it: "ProActive IT",
  office: "ProActive Office",
  business: "ProActive Business",
  enterprise: "ProActive Enterprise",
};

export function smallClientRouteLine(users: number, sites = 1): string | null {
  if (!Number.isFinite(users) || users < 1 || users > 6) return null;
  const rec = recommendServicePath(users);
  const monthly = estimatePathMonthly(rec.primary, users, sites);
  return (
    "For " + users + (users === 1 ? " user" : " users") + ", Digerati Experts recommends " +
    PATH_LABELS[rec.primary] + " at $" + monthly.toLocaleString() + "/mo est. — not a full-MSP minimum."
  );
}

type Props = {
  users?: number;
  sites?: number;
  tone?: "dark" | "light";
  compact?: boolean;
};

export default function DiagnosticFirstPanel({ users, sites = 1, tone = "dark", compact = false }: Props) {
  const dark = tone === "dark";
  const text = dark ? "#ffffff" : "#141418";
  const muted = dark ? "rgba(255,255,255,0.7)" : "#524c44";
  const cardBg = dark ? "rgba(18,18,25,0.88)" : "#ffffff";
  const border = dark ? "1px solid rgba(255,255,255,0.12)" : "1px solid #ece4d8";
  const accent = dark ? "#e8b84b" : "#8f6d1e";
  const route = users !== undefined ? smallClientRouteLine(users, sites) : null;

  return (
    <section
      aria-labelledby="diagnostic-first-heading"
      data-testid="diagnostic-first-panel"
      style={{ borderRadius: 14, padding: compact ? "14px 16px" : "18px 20px", background: cardBg, border, color: text, display: "flex", flexDirection: "column", gap: 12 }}
    >
      <div>
        <p style={{ margin: 0, fontSize: 10.5, fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase", color: accent }}>
          Start here · Risk &amp; cost of inaction first
        </p>
        <h2 id="diagnostic-first-heading" style={{ margin: "4px 0 0", fontSize: compact ? 17 : 20, fontWeight: 700 }}>
          See your risks and gaps before you compare plan prices.
        </h2>
        <p style={{ margin: "6px 0 0", fontSize: 12.5, lineHeight: 1.45, color: muted }}>
          A short diagnostic shows what is exposed and what downtime or a breach would cost, so any plan you choose is sized to real findings instead of worst-case guesses.
        </p>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 10 }}>
        {DIAGNOSTIC_ENTRY_SKUS.map((item) => (
          <div key={item.sku} style={{ borderRadius: 10, padding: "10px 12px", border, background: dark ? "rgba(255,255,255,0.03)" : "#fbf8f3" }}>
            <div style={{ fontSize: 13, fontWeight: 700 }}>{item.name}</div>
            <div style={{ fontSize: 12, fontWeight: 700, color: accent, marginTop: 2 }}>{item.price}</div>
            {!compact && <p style={{ margin: "4px 0 0", fontSize: 11.5, lineHeight: 1.4, color: muted }}>{item.blurb}</p>}
          </div>
        ))}
      </div>

      <div>
        <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", color: accent }}>
          Small teams (1–6 users)
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 10, marginTop: 6 }}>
          {SMALL_CLIENT_ONRAMPS.map((item) => (
            <div key={item.sku} style={{ borderRadius: 10, padding: "10px 12px", border }}>
              <div style={{ fontSize: 13, fontWeight: 700 }}>{item.name}</div>
              <div style={{ fontSize: 12, fontWeight: 700, color: accent, marginTop: 2 }}>{item.price}</div>
              <p style={{ margin: "4px 0 0", fontSize: 11.5, lineHeight: 1.4, color: muted }}>{item.blurb}</p>
            </div>
          ))}
        </div>
        <p style={{ margin: "6px 0 0", fontSize: 11.5, lineHeight: 1.4, color: muted }}>
          {"Small-client onboarding: single service from $" + ONBOARDING_CLASS_MINIMUMS.single_service + " est. · MSP Starter from $" + ONBOARDING_CLASS_MINIMUMS.msp_starter.toLocaleString() + " est. Hardware and kit orders carry no MSP onboarding minimum."}
        </p>
        {route && (
          <p data-testid="small-client-route" style={{ margin: "6px 0 0", fontSize: 12, fontWeight: 600, color: text }}>
            {route}
          </p>
        )}
      </div>

      <p style={{ margin: 0, fontSize: 11.5, lineHeight: 1.4, color: muted }}>{BASELINE_TIER_LINE}</p>
      <div>
        <Link href="/pricing" style={{ fontSize: 12, fontWeight: 700, color: accent, textDecoration: "underline" }}>
          Compare ProActive plan estimates
        </Link>
      </div>
    </section>
  );
}
