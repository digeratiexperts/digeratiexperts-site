import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const here = path.dirname(fileURLToPath(import.meta.url));
const read = (name: string) => readFileSync(path.join(here, name), "utf8");

describe("portal auth screens", () => {
  it("shows Zoho sign-in only after the server says it is on", () => {
    const src = read("PortalLogin.tsx");
    expect(src).toContain("const showZoho = zohoConfigured === true;");
    expect(src).not.toMatch(/zohoConfigured !== false/);
  });

  it("keeps the test ids the production check and smoke scripts use", () => {
    const login = read("PortalLogin.tsx");
    for (const id of ["input-email", "input-password", "button-login", "link-forgot-password", "link-signup", "input-mfa-code", "button-verify-mfa"]) {
      expect(login).toContain(`data-testid="${id}"`);
    }
    expect(read("PortalSignup.tsx")).toContain('data-testid="button-signup"');
    expect(read("PortalForgotPassword.tsx")).toContain('data-testid="button-send-reset"');
    expect(read("PortalResetPassword.tsx")).toContain('data-testid="button-reset-password"');
  });

  it("every auth screen uses the shared layout with the legal line", () => {
    for (const name of ["PortalLogin.tsx", "PortalSignup.tsx", "PortalForgotPassword.tsx", "PortalResetPassword.tsx"]) {
      expect(read(name)).toContain("<AuthLayout");
    }
    const kit = readFileSync(path.join(here, "../../components/portal/auth/AuthKit.tsx"), "utf8");
    expect(kit).toContain('href="/legal/terms-of-use">Terms of Service');
    expect(kit).toContain('href="/legal/privacy-policy">Privacy Policy');
  });
});