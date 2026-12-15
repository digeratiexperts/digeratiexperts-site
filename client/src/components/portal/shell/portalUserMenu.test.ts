import { describe, expect, it } from "vitest";
import { initialsOf, roleLabel } from "./PortalUserMenu";

describe("portal user menu labels", () => {
  it("shows the client hat when the org role is plain staff", () => {
    expect(roleLabel({ role: "user", orgRole: "staff", clientRoles: ["billing", "owner"] })).toBe("Owner");
    expect(roleLabel({ role: "user", orgRole: "staff", clientRoles: ["approver"] })).toBe("Approver");
    expect(roleLabel({ role: "user", orgRole: "staff", clientRoles: ["standard"] })).toBe("Staff");
  });

  it("keeps the IT contact and admin labels", () => {
    expect(roleLabel({ role: "user", orgRole: "company_it_contact", clientRoles: ["owner"] })).toBe("Company IT contact");
    expect(roleLabel({ role: "admin" })).toBe("DE administrator");
  });

  it("builds initials from the name or email", () => {
    expect(initialsOf({ fullName: "Alex Example" })).toBe("AE");
    expect(initialsOf({ email: "pat.lee@example.invalid" })).toBe("PL");
  });
});