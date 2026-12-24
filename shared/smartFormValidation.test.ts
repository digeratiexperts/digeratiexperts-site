import { describe, expect, it } from "vitest";
import {
  evaluateSmartQuoteForm,
  formatUsPhone,
  suggestCompanyFromDomain,
  validateFullName,
  validateSmartEmail,
  validateSmartPhone,
} from "./smartFormValidation";

describe("smartFormValidation", () => {
  it("catches keyboard mash names and placeholder 555-01xx phones", () => {
    expect(validateFullName("klnlkn").valid).toBe(false);
    expect(validateFullName("Jordan Rivera").valid).toBe(true);
    expect(validateSmartPhone("(480) 555-0199").valid).toBe(false);
    expect(validateSmartPhone("4808960033").valid).toBe(true);
    expect(formatUsPhone("4808960033")).toBe("(480) 896-0033");
  });

  it("classifies business, personal, disposable, and typo emails", () => {
    expect(validateSmartEmail("jane@desertpeaklaw.com").kind).toBe("business");
    expect(validateSmartEmail("lnlkn@gmail.com").kind).toBe("personal");
    expect(validateSmartEmail("spam@mailinator.com").kind).toBe("disposable");
    expect(validateSmartEmail("spam@mailinator.com").valid).toBe(false);
    expect(validateSmartEmail("joe@gmial.com").typoSuggestion).toBe("joe@gmail.com");
  });

  it("handles personal email conversion paths instead of blindly rejecting", () => {
    const undecided = evaluateSmartQuoteForm({
      fullName: "Jordan Rivera",
      email: "jordan@gmail.com",
      company: "Desert Peak Law",
      phone: "4808960033",
      serviceState: "AZ",
    });
    expect(undecided.canSubmit).toBe(false);
    expect(undecided.requiresPersonalEmailDecision).toBe(true);

    const perk = evaluateSmartQuoteForm({
      fullName: "Jordan Rivera",
      email: "jordan@gmail.com",
      company: "Desert Peak Law",
      phone: "4808960033",
      serviceState: "AZ",
      personalEmailChoice: "business_email_setup",
    });
    expect(perk.canSubmit).toBe(true);
    expect(perk.accountTrack).toBe("business");
    expect(perk.needsBusinessEmailSetup).toBe(true);

    const personal = evaluateSmartQuoteForm({
      fullName: "Jordan Rivera",
      email: "jordan@gmail.com",
      company: "",
      phone: "4808960033",
      serviceState: "AZ",
      personalEmailChoice: "personal_track",
    });
    expect(personal.canSubmit).toBe(true);
    expect(personal.accountTrack).toBe("personal");
  });

  it("flags dead business domains via MX check and suggests company from domain", () => {
    expect(suggestCompanyFromDomain("desert-peak.com")).toBe("Desert Peak");
    const dead = evaluateSmartQuoteForm({
      fullName: "Jordan Rivera",
      email: "jordan@notarealdomain-xyz.com",
      company: "Desert Peak",
      phone: "4808960033",
      serviceState: "AZ",
      domainCheck: { domain: "notarealdomain-xyz.com", hasMx: false, provider: "none" },
    });
    expect(dead.canSubmit).toBe(false);
    expect(dead.fields.email.error).toContain("MX");
  });
});
