import { useId } from "react";

/**
 * Optional, unchecked-by-default SMS opt-in. Never required to submit or buy.
 */
export function SmsConsentCheckbox({
  checked,
  onChange,
  className,
  tone = "light",
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  className?: string;
  tone?: "light" | "dark";
}) {
  const id = useId();
  const color = tone === "dark" ? "rgba(255,255,255,0.82)" : "inherit";
  return (
    <div className={className} style={{ display: "flex", gap: 10, alignItems: "flex-start", margin: "10px 0" }} data-testid="sms-consent">
      <input
        id={id}
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        data-testid="checkbox-sms-consent"
        style={{ marginTop: 3, width: 16, height: 16, flex: "0 0 auto" }}
      />
      <label htmlFor={id} style={{ fontSize: 12, lineHeight: 1.45, color, fontWeight: 400 }}>
        Yes, Digerati Experts may text me at the number above about my quote, appointments, account, and support tickets. Message frequency varies. Msg &amp; data rates may apply. Reply STOP to opt out or HELP for help. Consent is not a condition of purchase. See our{" "}
        <a href="/legal/privacy-policy" target="_blank" rel="noopener noreferrer" style={{ textDecoration: "underline" }}>Privacy Policy</a>{" "}
        and{" "}
        <a href="/legal/sms-terms" target="_blank" rel="noopener noreferrer" style={{ textDecoration: "underline" }}>SMS Terms</a>.
      </label>
    </div>
  );
}

export function smsConsentPageUrl(): string {
  return typeof window !== "undefined" ? window.location.href : "";
}
