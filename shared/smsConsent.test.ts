import { describe, expect, it } from "vitest";
import { appendSmsConsent, buildSmsConsentFields, describeSmsConsent } from "./smsConsent";

describe("SMS consent fields", () => {
  it("records an unchecked box as no consent without a timestamp", () => {
    const f = buildSmsConsentFields(false, "https://digeratiexperts.com/contact");
    expect(f).toEqual({ smsConsent: false, smsConsentAt: null, smsConsentTextVersion: "sms-consent-v1", smsConsentPageUrl: "https://digeratiexperts.com/contact" });
  });
  it("records a checked box with an ISO timestamp", () => {
    const f = buildSmsConsentFields(true, "https://digeratiexperts.com/store", new Date("2026-12-24T03:00:00Z"));
    expect(f.smsConsent).toBe(true);
    expect(f.smsConsentAt).toBe("2026-12-24T03:00:00.000Z");
  });
  it("describes consent for lead notes and keeps existing notes", () => {
    expect(describeSmsConsent({})).toBe("");
    expect(describeSmsConsent({ smsConsent: false, smsConsentTextVersion: "sms-consent-v1" })).toBe("SMS opt-in: no (sms-consent-v1)");
    expect(appendSmsConsent("Call after 3", { smsConsent: true, smsConsentAt: "2026-12-24T03:00:00.000Z", smsConsentTextVersion: "sms-consent-v1", smsConsentPageUrl: "https://digeratiexperts.com/store" }))
      .toBe("Call after 3\nSMS opt-in: yes (sms-consent-v1) at 2026-12-24T03:00:00.000Z from https://digeratiexperts.com/store");
  });
});
