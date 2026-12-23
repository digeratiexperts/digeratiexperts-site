import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const read = (rel: string) => readFileSync(path.resolve(__dirname, rel), "utf8");

describe("Hub sign-in buttons", () => {
  const buttons = read("../../components/portal/auth/HubProviderButtons.tsx");
  const login = read("./PortalLogin.tsx");
  const signup = read("./PortalSignup.tsx");

  it("labels Microsoft, Google and SSO as asked and starts the server flow", () => {
    expect(buttons).toMatch(/microsoft: "Continue with Microsoft"/);
    expect(buttons).toMatch(/google: "Continue with Google"/);
    expect(buttons).toMatch(/sso: "Sign in with SSO"/);
    expect(buttons).toMatch(/hubLoginHref\(/);
  });

  it("renders only when the server says Hub sign-in is on", () => {
    expect(login).toMatch(/hubIdp\.enabled && <HubProviderButtons/);
    expect(signup).toMatch(/hubIdp\.enabled && hubIdp\.providers\.length > 0 &&/);
    expect(buttons).toMatch(/if \(providers\.length === 0\) return null;/);
  });
});

describe("Zoho, Google and Microsoft buttons on portal login", () => {
  const login = read("./PortalLogin.tsx");
  const routes = read("../../../../server/portalSocialAuthRoutes.ts");

  it("offers Continue with Zoho, Google and Microsoft", () => {
    expect(login).toMatch(/Continue with Zoho/);
    expect(login).toMatch(/Continue with Google/);
    expect(login).toMatch(/Continue with Microsoft/);
  });

  it("shows Google and Microsoft only after the server confirms each provider", () => {
    expect(login).toMatch(/fetch\("\/api\/portal\/auth\/providers"/);
    expect(login).toMatch(/const showGoogle = socialProviders\.google/);
    expect(login).toMatch(/const showMicrosoft = socialProviders\.microsoft/);
    expect(login).toMatch(/showZoho = zohoConfigured === true/);
  });

  it("starts each provider on the site's own server route", () => {
    expect(login).toMatch(/\/api\/portal\/auth\/google\/start/);
    expect(login).toMatch(/\/api\/portal\/auth\/microsoft\/start/);
    expect(login).toMatch(/\/api\/portal\/auth\/zoho\/start/);
    expect(routes).toMatch(/"\/api\/portal\/auth\/" \+ provider \+ "\/start"/);
  });

  it("always says Digerati Experts, never bare Digerati", () => {
    expect(login).not.toMatch(/Digerati(?! Experts)/);
  });
});
