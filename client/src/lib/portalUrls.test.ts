import { describe, expect, it } from "vitest";
import {
  PORTAL_LOGIN,
  portalLoginBase,
  portalLoginWithReturn,
  portalMarketplaceLoginUrl,
} from "./portalUrls";
import { PORTAL_MARKETPLACE_PATH } from "@shared/portalReturnTo";

describe("portal marketplace login loop-back", () => {
  it("sends marketplace login through the portal host with returnTo", () => {
    const url = portalMarketplaceLoginUrl();
    expect(url.startsWith(PORTAL_LOGIN)).toBe(true);
    expect(url).not.toContain("//login");
    expect(url).toContain(`returnTo=${encodeURIComponent(PORTAL_MARKETPLACE_PATH)}`);
  });

  it("maps public Store paths to Client Marketplace instead of portal home", () => {
    const url = portalLoginWithReturn("/store");
    expect(url).toContain(`returnTo=${encodeURIComponent(PORTAL_MARKETPLACE_PATH)}`);
    expect(portalLoginWithReturn("https://digeratiexperts.com/store/checkout")).toContain(
      encodeURIComponent(PORTAL_MARKETPLACE_PATH),
    );
  });

  it("keeps generic portal login on dashboard when no return is given", () => {
    expect(portalLoginWithReturn()).toBe(PORTAL_LOGIN);
  });
});

describe("signed-out portal login host", () => {
  it("keeps the canonical portal login on the public site hosts", () => {
    expect(portalLoginBase("portal.digeratiexperts.com")).toBe(PORTAL_LOGIN);
    expect(portalLoginBase("digeratiexperts.com")).toBe(PORTAL_LOGIN);
    expect(portalLoginBase("")).toBe(PORTAL_LOGIN);
  });

  it("stays on the same host for a local run or a review copy", () => {
    expect(portalLoginBase("localhost")).toBe("/portal/login");
    expect(portalLoginBase("127.0.0.1")).toBe("/portal/login");
    expect(portalLoginBase("review.example.test")).toBe("/portal/login");
  });
});
