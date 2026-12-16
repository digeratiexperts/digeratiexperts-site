import { describe, expect, it } from "vitest";
import { isPortalDemoModeEnabled } from "./portalDemoMode";

const env = (o: Record<string, string | undefined>) => o as NodeJS.ProcessEnv;

describe("portal demo mode gate", () => {
  it("is off unless PORTAL_DEMO_MODE=1", () => {
    expect(isPortalDemoModeEnabled(env({ NODE_ENV: "development" }))).toBe(false);
    expect(isPortalDemoModeEnabled(env({ NODE_ENV: "development", PORTAL_DEMO_MODE: "true" }))).toBe(false);
  });

  it("is on in local memory mode with the flag", () => {
    expect(isPortalDemoModeEnabled(env({ NODE_ENV: "development", PORTAL_DEMO_MODE: "1" }))).toBe(true);
  });

  it("never turns on in production", () => {
    expect(isPortalDemoModeEnabled(env({ NODE_ENV: "production", PORTAL_DEMO_MODE: "1" }))).toBe(false);
  });

  it("stays off when a database is configured", () => {
    expect(isPortalDemoModeEnabled(env({ NODE_ENV: "development", PORTAL_DEMO_MODE: "1", DATABASE_URL: "postgres://example" }))).toBe(false);
  });
});
