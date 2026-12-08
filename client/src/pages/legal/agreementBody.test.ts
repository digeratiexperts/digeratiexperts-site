import { describe, expect, it } from "vitest";
import { COMPANY, PRIMARY_PHONE, ROLE_EMAIL_DOMAIN, hasPublicPhone } from "@/data/companyContact";
import { resolveAgreementContacts } from "./AgreementBody";

describe("resolveAgreementContacts", () => {
  it("moves every role address in the agreement text onto the one role-email domain", () => {
    const out = resolveAgreementContacts(
      '<a href="mailto:legal@digeratiexperts.com">legal@digerati-experts.com</a> billing@digeratiexperts.com support@digerati-experts.com',
    );
    expect(out).toContain(`mailto:${COMPANY.legalEmail}`);
    expect(out).toContain(COMPANY.billingEmail);
    expect(out).toContain(COMPANY.supportEmail);
    const other = ROLE_EMAIL_DOMAIN === "digeratiexperts.com" ? "digerati-experts.com" : "digeratiexperts.com";
    expect(out).not.toContain(`@${other}`);
  });

  it("shows the public phone in place of the contact token and leaves the address token alone", () => {
    const out = resolveAgreementContacts("Call [DE_PUBLIC_PHONE]. Mail to [BUSINESS_POSTAL_ADDRESS].");
    if (hasPublicPhone()) expect(out).toContain(`Call ${PRIMARY_PHONE.display}.`);
    expect(out).toContain("[BUSINESS_POSTAL_ADDRESS]");
  });
});