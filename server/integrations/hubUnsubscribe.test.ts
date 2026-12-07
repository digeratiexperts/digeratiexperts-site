import { describe, expect, it } from "vitest";
import { hubUnsubscribeUrl, signUnsubscribeToken, verifyUnsubscribeToken } from "./hubUnsubscribe";

const SECRET = "unsubscribe-test-secret";
const ADDRESS = "Owner@Example.com";

describe("unsubscribe tokens", () => {
  it("binds a token to the lower-cased address and verifies it", () => {
    const token = signUnsubscribeToken(ADDRESS, SECRET);
    expect(token.startsWith("v1.")).toBe(true);
    expect(token.split(".")).toHaveLength(3);
    expect(verifyUnsubscribeToken(token, SECRET)).toBe("owner@example.com");
    expect(verifyUnsubscribeToken(token, "other-secret")).toBeNull();
    expect(signUnsubscribeToken("owner@example.com", SECRET)).toBe(token);
  });

  it("rejects a token whose address has been swapped", () => {
    const token = signUnsubscribeToken("owner@example.com", SECRET);
    const parts = token.split(".");
    const other = Buffer.from("other@example.com", "utf8").toString("base64url");
    expect(verifyUnsubscribeToken(`v1.${other}.${parts[2]}`, SECRET)).toBeNull();
  });

  it("builds the Hub unsubscribe URL only when the flag, secret and origin are set", () => {
    const env = { SITE_HUB_UNSUBSCRIBE_LINKS: "1", MAIL_UNSUBSCRIBE_SECRET: SECRET };
    const url = hubUnsubscribeUrl({ address: ADDRESS, origin: "https://hub.example.com", env });
    const token = signUnsubscribeToken(ADDRESS, SECRET);
    expect(url).toBe(`https://hub.example.com/api/mail/unsubscribe/${token}`);
    expect(hubUnsubscribeUrl({ address: ADDRESS, origin: "https://hub.example.com", env: {} })).toBeNull();
    expect(hubUnsubscribeUrl({ address: ADDRESS, origin: null, env })).toBeNull();
  });
});
