import { SmsConsentCheckbox } from "@/components/SmsConsentCheckbox";
import { useEffect, useRef, useState } from "react";
import {
  evaluateSmartQuoteForm,
  formatUsPhone,
  type DomainVerificationResult,
  type PersonalEmailChoice,
  type SmartFormEvaluation,
} from "@shared/smartFormValidation";

export interface SmartContactValues {
  fullName: string;
  email: string;
  company: string;
  phone: string;
  serviceState: string;
  notes: string;
  smsConsent?: boolean;
}

interface SmartQuoteContactFieldsProps {
  contact: SmartContactValues;
  onChange: (updater: (prev: SmartContactValues) => SmartContactValues) => void;
  personalEmailChoice: PersonalEmailChoice;
  onPersonalEmailChoiceChange: (choice: PersonalEmailChoice) => void;
  domainCheck: DomainVerificationResult | null;
  onDomainCheckChange: (res: DomainVerificationResult | null) => void;
  onEvaluationChange?: (ev: SmartFormEvaluation) => void;
  stateOptions: ReadonlyArray<{ code: string; name: string }>;
  onAnyEdit?: () => void;
}

const PROVIDER_LABELS: Record<string, string> = {
  microsoft_365: "Microsoft 365 detected",
  google_workspace: "Google Workspace detected",
  zoho_mail: "Zoho Mail detected",
  other: "Business mail server verified",
};

export function SmartQuoteContactFields({
  contact,
  onChange,
  personalEmailChoice,
  onPersonalEmailChoiceChange,
  domainCheck,
  onDomainCheckChange,
  onEvaluationChange,
  stateOptions,
  onAnyEdit,
}: SmartQuoteContactFieldsProps) {
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [checkingDomain, setCheckingDomain] = useState(false);
  const lastCheckedDomainRef = useRef<string>("");

  const evaluation = evaluateSmartQuoteForm({
    fullName: contact.fullName,
    email: contact.email,
    company: contact.company,
    phone: contact.phone,
    serviceState: contact.serviceState,
    personalEmailChoice,
    domainCheck,
  });

  useEffect(() => {
    onEvaluationChange?.(evaluation);
  }, [
    evaluation.canSubmit,
    evaluation.accountTrack,
    evaluation.needsBusinessEmailSetup,
    evaluation.summaryError,
    evaluation.detectedProvider,
  ]);

  // Reset personalEmailChoice if user switches back to a business email
  useEffect(() => {
    if (evaluation.fields.email.kind !== "personal" && personalEmailChoice !== "undecided") {
      onPersonalEmailChoiceChange("undecided");
    }
  }, [evaluation.fields.email.kind, personalEmailChoice, onPersonalEmailChoiceChange]);

  const verifyBusinessDomain = async (domain: string | undefined) => {
    if (!domain || evaluation.fields.email.kind !== "business") return;
    if (lastCheckedDomainRef.current === domain) return;
    lastCheckedDomainRef.current = domain;
    setCheckingDomain(true);
    try {
      const res = await fetch("/api/public/forms/verify-domain", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ domain }),
      });
      if (res.ok) {
        const data = (await res.json()) as DomainVerificationResult;
        onDomainCheckChange(data);
      }
    } catch {
      // Fail open on network issues
    } finally {
      setCheckingDomain(false);
    }
  };

  const markTouched = (field: string) => setTouched((t) => ({ ...t, [field]: true }));

  const fieldHintStyle = {
    fontSize: 11.5,
    marginTop: 4,
    lineHeight: 1.35,
  } as const;

  return (
    <>
      <div className="de-store-form-grid">
        <div className="de-store-field">
          <label htmlFor="store-name">Full Name *</label>
          <input
            id="store-name"
            className="de-store-input"
            type="text"
            required
            placeholder="Jordan Rivera"
            value={contact.fullName}
            onBlur={() => markTouched("fullName")}
            onChange={(e) => {
              onAnyEdit?.();
              const val = e.target.value;
              onChange((c) => ({ ...c, fullName: val }));
            }}
          />
          {touched.fullName && evaluation.fields.fullName.error && (
            <div style={{ ...fieldHintStyle, color: "#f87171" }} data-testid="err-fullName">
              {evaluation.fields.fullName.error}
            </div>
          )}
        </div>

        <div className="de-store-field">
          <label htmlFor="store-email">
            {evaluation.accountTrack === "personal" ? "Personal Email *" : "Work Email *"}
          </label>
          <input
            id="store-email"
            className="de-store-input"
            type="email"
            required
            placeholder="jordan@yourcompany.com"
            value={contact.email}
            onBlur={() => {
              markTouched("email");
              void verifyBusinessDomain(evaluation.fields.email.domain);
            }}
            onChange={(e) => {
              onAnyEdit?.();
              const val = e.target.value;
              onDomainCheckChange(null);
              lastCheckedDomainRef.current = "";
              onChange((c) => ({ ...c, email: val }));
            }}
          />
          {evaluation.fields.email.typoSuggestion && (
            <div style={{ ...fieldHintStyle, color: "#fbbf24" }}>
              Did you mean{" "}
              <button
                type="button"
                onClick={() => {
                  onAnyEdit?.();
                  onChange((c) => ({ ...c, email: evaluation.fields.email.typoSuggestion! }));
                }}
                style={{ textDecoration: "underline", color: "#fde68a", background: "none", border: 0, cursor: "pointer", padding: 0 }}
              >
                {evaluation.fields.email.typoSuggestion}
              </button>
              ?
            </div>
          )}
          {touched.email && evaluation.fields.email.error && !evaluation.fields.email.typoSuggestion && (
            <div style={{ ...fieldHintStyle, color: "#f87171" }} data-testid="err-email">
              {evaluation.fields.email.error}
            </div>
          )}
          {checkingDomain && (
            <div style={{ ...fieldHintStyle, color: "#a1a1aa" }}>Checking domain mail servers…</div>
          )}
          {!checkingDomain &&
            evaluation.fields.email.kind === "business" &&
            domainCheck?.hasMx &&
            PROVIDER_LABELS[domainCheck.provider] && (
              <div style={{ ...fieldHintStyle, color: "#4ade80" }} data-testid="domain-verified-badge">
                ✓ {PROVIDER_LABELS[domainCheck.provider]}
              </div>
            )}
        </div>

        <div className="de-store-field">
          <label htmlFor="store-company">
            {evaluation.accountTrack === "personal" ? "Company (optional for personal)" : "Company *"}
          </label>
          <input
            id="store-company"
            className="de-store-input"
            type="text"
            required={evaluation.accountTrack === "business"}
            placeholder={evaluation.suggestedCompany || "Desert Peak Law PLLC"}
            value={contact.company}
            onBlur={() => markTouched("company")}
            onChange={(e) => {
              onAnyEdit?.();
              const val = e.target.value;
              onChange((c) => ({ ...c, company: val }));
            }}
          />
          {evaluation.suggestedCompany && !contact.company.trim() && evaluation.accountTrack === "business" && (
            <div style={{ ...fieldHintStyle, color: "#fbbf24" }}>
              Use{" "}
              <button
                type="button"
                onClick={() => {
                  onAnyEdit?.();
                  onChange((c) => ({ ...c, company: evaluation.suggestedCompany! }));
                }}
                style={{ textDecoration: "underline", color: "#fde68a", background: "none", border: 0, cursor: "pointer", padding: 0 }}
              >
                {evaluation.suggestedCompany}
              </button>{" "}
              from your domain?
            </div>
          )}
          {touched.company && evaluation.fields.company.error && (
            <div style={{ ...fieldHintStyle, color: "#f87171" }} data-testid="err-company">
              {evaluation.fields.company.error}
            </div>
          )}
        </div>

        <div className="de-store-field">
          <label htmlFor="store-phone">Phone *</label>
          <input
            id="store-phone"
            className="de-store-input"
            type="tel"
            required
            placeholder="(480) 896-0033"
            value={contact.phone}
            onBlur={() => markTouched("phone")}
            onChange={(e) => {
              onAnyEdit?.();
              const formatted = formatUsPhone(e.target.value);
              onChange((c) => ({ ...c, phone: formatted }));
            }}
          />
          {touched.phone && evaluation.fields.phone.error && (
            <div style={{ ...fieldHintStyle, color: "#f87171" }} data-testid="err-phone">
              {evaluation.fields.phone.error}
            </div>
          )}
        </div>

        <div className="de-store-field">
          <SmsConsentCheckbox
            checked={contact.smsConsent === true}
            onChange={(checked) => {
              onAnyEdit?.();
              onChange((c) => ({ ...c, smsConsent: checked }));
            }}
          />
        </div>

        <div className="de-store-field">
          <label htmlFor="store-state">Primary State *</label>
          <select
            id="store-state"
            className="de-store-select"
            value={contact.serviceState}
            onChange={(e) => {
              onAnyEdit?.();
              const val = e.target.value;
              onChange((c) => ({ ...c, serviceState: val }));
            }}
          >
            {stateOptions.map((s) => (
              <option key={s.code} value={s.code}>
                {s.name} ({s.code})
              </option>
            ))}
          </select>
        </div>

        <div className="de-store-field">
          <label htmlFor="store-notes">Optional Notes (Timeline, current setup)</label>
          <input
            id="store-notes"
            className="de-store-input"
            type="text"
            placeholder="e.g., Target start next month, 2 new hires joining"
            value={contact.notes}
            onChange={(e) => {
              onAnyEdit?.();
              const val = e.target.value;
              onChange((c) => ({ ...c, notes: val }));
            }}
          />
        </div>
      </div>

      {/* Personal email smart conversion prompt — never blindly rejects */}
      {evaluation.fields.email.kind === "personal" && (
        <div
          data-testid="personal-email-conversion-panel"
          style={{
            padding: "12px 14px",
            borderRadius: 12,
            border: "1px solid rgba(232,184,75,0.45)",
            background: "rgba(232,184,75,0.09)",
            display: "flex",
            flexDirection: "column",
            gap: 8,
            fontSize: 12.5,
            lineHeight: 1.45,
          }}
        >
          <div style={{ fontWeight: 700, color: "#fde68a" }}>
            Personal email detected ({evaluation.fields.email.domain})
          </div>
          <div style={{ color: "#e4e4e7" }}>
            Business quotes work best with a company domain email — or choose one of the options below and we&apos;ll route you cleanly:
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            <button
              type="button"
              data-testid="choice-business-email-setup"
              onClick={() => {
                onAnyEdit?.();
                onPersonalEmailChoiceChange("business_email_setup");
              }}
              style={{
                padding: "7px 12px",
                borderRadius: 9,
                border:
                  personalEmailChoice === "business_email_setup"
                    ? "1.5px solid #e8b84b"
                    : "1px solid rgba(255,255,255,0.2)",
                background:
                  personalEmailChoice === "business_email_setup"
                    ? "rgba(232,184,75,0.22)"
                    : "rgba(255,255,255,0.05)",
                color: "#ffffff",
                fontWeight: 600,
                fontSize: 12,
                cursor: "pointer",
              }}
            >
              {personalEmailChoice === "business_email_setup" ? "✓ " : ""}
              Need business email setup (reduced-rate signup perk)
            </button>
            <button
              type="button"
              data-testid="choice-personal-track"
              onClick={() => {
                onAnyEdit?.();
                onPersonalEmailChoiceChange("personal_track");
              }}
              style={{
                padding: "7px 12px",
                borderRadius: 9,
                border:
                  personalEmailChoice === "personal_track"
                    ? "1.5px solid #e8b84b"
                    : "1px solid rgba(255,255,255,0.2)",
                background:
                  personalEmailChoice === "personal_track"
                    ? "rgba(232,184,75,0.22)"
                    : "rgba(255,255,255,0.05)",
                color: "#ffffff",
                fontWeight: 600,
                fontSize: 12,
                cursor: "pointer",
              }}
            >
              {personalEmailChoice === "personal_track" ? "✓ " : ""}
              Continue as Personal / Home (not a business)
            </button>
          </div>
        </div>
      )}
    </>
  );
}
