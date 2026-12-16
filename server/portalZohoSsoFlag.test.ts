import { afterEach, describe, expect, it, vi } from "vitest";
import { getZohoPortalConfig, portalZohoSsoEnabled } from "./portalZohoAuth";

describe("portal Zoho sign-in flag", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  function withCredentials() {
    vi.stubEnv("ZOHO_CLIENT_ID", "example-client-id");
    vi.stubEnv("ZOHO_CLIENT_SECRET", "example-client-secret");
    vi.stubEnv("ZOHO_PORTAL_OIDC_REDIRECT_URI", "https://portal.example.test/api/portal/auth/zoho/callback");
  }

  it("is off by default even when Zoho credentials are present", () => {
    withCredentials();
    vi.stubEnv("PORTAL_ZOHO_SSO_ENABLED", "");
    expect(portalZohoSsoEnabled()).toBe(false);
    expect(getZohoPortalConfig().configured).toBe(false);
  });

  it("only turns on for an explicit 1", () => {
    withCredentials();
    for (const value of ["true", "yes", "0", " on "]) {
      vi.stubEnv("PORTAL_ZOHO_SSO_ENABLED", value);
      expect(getZohoPortalConfig().configured).toBe(false);
    }
    vi.stubEnv("PORTAL_ZOHO_SSO_ENABLED", "1");
    expect(getZohoPortalConfig().configured).toBe(true);
  });

  it("still needs credentials when switched on", () => {
    vi.stubEnv("PORTAL_ZOHO_SSO_ENABLED", "1");
    vi.stubEnv("ZOHO_CLIENT_ID", "");
    vi.stubEnv("ZOHO_CLIENT_ID_API", "");
    vi.stubEnv("ZOHO_CLIENT_SECRET", "");
    vi.stubEnv("ZOHO_CLIENT_SECRET_API", "");
    expect(getZohoPortalConfig().configured).toBe(false);
  });
});