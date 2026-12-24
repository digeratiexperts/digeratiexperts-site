/**
 * Optional SMS opt-in captured by website forms that collect a phone number.
 * The checkbox is never required to submit a form or buy anything.
 */
export const SMS_CONSENT_TEXT_VERSION = "sms-consent-v1" as const;

export const SMS_CONSENT_LABEL_TEXT =
  "Yes, Digerati Experts may text me at the number above about my quote, appointments, account, and support tickets. Message frequency varies. Msg & data rates may apply. Reply STOP to opt out or HELP for help. Consent is not a condition of purchase.";

export interface SmsConsentFields {
  smsConsent: boolean;
  smsConsentAt: string | null;
  smsConsentTextVersion: typeof SMS_CONSENT_TEXT_VERSION;
  smsConsentPageUrl: string;
}

/** Build the consent fields sent with a lead payload. */
export function buildSmsConsentFields(checked: boolean, pageUrl: string, now: Date = new Date()): SmsConsentFields {
  return {
    smsConsent: checked === true,
    smsConsentAt: checked === true ? now.toISOString() : null,
    smsConsentTextVersion: SMS_CONSENT_TEXT_VERSION,
    smsConsentPageUrl: typeof pageUrl === "string" ? pageUrl.slice(0, 500) : "",
  };
}

/** One line recording the SMS choice, for lead notes and CRM descriptions. */
export function describeSmsConsent(body: unknown): string {
  if (!body || typeof body !== "object") return "";
  const b = body as Record<string, unknown>;
  if (typeof b.smsConsent !== "boolean") return "";
  const version = typeof b.smsConsentTextVersion === "string" ? b.smsConsentTextVersion.slice(0, 40) : SMS_CONSENT_TEXT_VERSION;
  const page = typeof b.smsConsentPageUrl === "string" ? b.smsConsentPageUrl.slice(0, 500) : "";
  if (!b.smsConsent) return `SMS opt-in: no (${version})`;
  const at = typeof b.smsConsentAt === "string" && !Number.isNaN(Date.parse(b.smsConsentAt)) ? b.smsConsentAt : "";
  return [`SMS opt-in: yes (${version})`, at ? `at ${at}` : "", page ? `from ${page}` : ""].filter(Boolean).join(" ");
}

/** Append the SMS consent line to an existing note without dropping anything. */
export function appendSmsConsent(base: string | null | undefined, body: unknown): string {
  const line = describeSmsConsent(body);
  const text = typeof base === "string" ? base : "";
  if (!line) return text;
  return text ? `${text}\n${line}` : line;
}
