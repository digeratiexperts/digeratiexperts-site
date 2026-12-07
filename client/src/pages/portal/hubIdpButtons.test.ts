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
