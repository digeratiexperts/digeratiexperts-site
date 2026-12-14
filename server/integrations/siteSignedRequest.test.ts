import { describe, expect, it } from "vitest";
import { signSiteRequest, siteRequestHeaders, flagEnabled } from "./siteSignedRequest";

const SECRET = "test-secret";
const TIMESTAMP = "2026-12-07T10:00:00.000Z";
const BODY = '{"contract":"de.site.transactional-mail/v1"}';
const PINNED = "c543df5f6f3a4f34623033ca5e500c32c61a953ad312d076ea25d4899baa0e92";

describe("signSiteRequest", () => {
  it("is hex HMAC-SHA256 over timestamp + '.' + the exact body bytes", () => {
    expect(signSiteRequest({ secret: SECRET, timestamp: TIMESTAMP, rawBody: BODY })).toBe(PINNED);
    expect(signSiteRequest({ secret: SECRET, timestamp: TIMESTAMP, rawBody: Buffer.from(BODY, "utf8") })).toBe(PINNED);
  });

  it("changes when the body or timestamp changes", () => {
    const base = signSiteRequest({ secret: SECRET, timestamp: TIMESTAMP, rawBody: BODY });
    expect(signSiteRequest({ secret: SECRET, timestamp: TIMESTAMP, rawBody: BODY + " " })).not.toBe(base);
    expect(signSiteRequest({ secret: SECRET, timestamp: "2026-12-07T10:00:01.000Z", rawBody: BODY })).not.toBe(base);
  });

  it("puts the signature and timestamp on the request headers and signs the bytes that will be sent", () => {
    const now = new Date(TIMESTAMP);
    const headers = siteRequestHeaders({ secret: SECRET, rawBody: BODY, now });
    expect(headers["X-DE-Timestamp"]).toBe(TIMESTAMP);
    expect(headers["X-DE-Signature"]).toBe(PINNED);
    expect(headers["Content-Type"]).toBe("application/json");
    expect(headers["Idempotency-Key"]).toBeUndefined();
  });
});

describe("flagEnabled", () => {
  it("is on only for the exact string 1", () => {
    expect(flagEnabled("SITE_TRANSACTIONAL_MAIL_ENABLED", { SITE_TRANSACTIONAL_MAIL_ENABLED: "1" })).toBe(true);
    expect(flagEnabled("SITE_TRANSACTIONAL_MAIL_ENABLED", { SITE_TRANSACTIONAL_MAIL_ENABLED: "true" })).toBe(false);
    expect(flagEnabled("SITE_TRANSACTIONAL_MAIL_ENABLED", {})).toBe(false);
  });
});
