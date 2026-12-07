import { describe, expect, it, vi } from "vitest";
import { signSiteRequest } from "./siteSignedRequest";
import {
  SITE_OPT_OUT_IMPORT_CONTRACT,
  SITE_OPT_OUT_IMPORT_PATH,
  SITE_SUPPRESSION_CHECK_CONTRACT,
  SITE_SUPPRESSION_CHECK_PATH,
  SITE_UNSUBSCRIBE_LINKS_CONTRACT,
  SITE_UNSUBSCRIBE_LINKS_PATH,
  buildOptOutImportBody,
  buildSuppressionCheckBody,
  buildUnsubscribeLinksBody,
  checkHubSuppression,
  fetchHubUnsubscribeLinks,
  importHubOptOuts,
  suppressionCheckAllowsSend,
  unsubscribeUrlFromCheck,
} from "./hubMailOptOuts";

const SECRET = "test-secret";
const ORIGIN = "https://hub.example.com";
const NOW = new Date("2026-12-07T10:00:00.000Z");
const ENTRY = { email: "owner@example.com", optedOutAt: "2026-11-01T16:00:00.000Z" };

describe("request shapes", () => {
  it("builds the opt-out import body the Hub documents, without pre-judging entries", () => {
    expect(JSON.parse(buildOptOutImportBody([ENTRY]))).toEqual({
      contract: SITE_OPT_OUT_IMPORT_CONTRACT,
      entries: [ENTRY],
    });
    const mixed = [ENTRY, { email: "bad" }, { extra: true }];
    expect(JSON.parse(buildOptOutImportBody(mixed)).entries).toEqual(mixed);
  });

  it("builds the suppression-check and unsubscribe-links bodies the Hub documents", () => {
    expect(JSON.parse(buildSuppressionCheckBody({ scope: "marketing", emails: ["a@example.com", "b@example.com"] }))).toEqual({
      contract: SITE_SUPPRESSION_CHECK_CONTRACT,
      scope: "marketing",
      emails: ["a@example.com", "b@example.com"],
    });
    expect(JSON.parse(buildUnsubscribeLinksBody(["a@example.com"]))).toEqual({
      contract: SITE_UNSUBSCRIBE_LINKS_CONTRACT,
      emails: ["a@example.com"],
    });
  });

  it("refuses more than 500 import entries and more than 100 check or link addresses", () => {
    const many = Array.from({ length: 501 }, (_, i) => ({ email: `u${i}@example.com`, optedOutAt: ENTRY.optedOutAt }));
    expect(() => buildOptOutImportBody(many)).toThrow(/invalid opt-out import/);
    const emails = Array.from({ length: 101 }, (_, i) => `u${i}@example.com`);
    expect(() => buildSuppressionCheckBody({ scope: "transactional", emails })).toThrow(/invalid suppression check/);
    expect(() => buildUnsubscribeLinksBody(emails)).toThrow(/invalid unsubscribe link request/);
  });
});

describe("importHubOptOuts", () => {
  it("does nothing when the flag is off", async () => {
    const fetchImpl = vi.fn();
    const result = await importHubOptOuts([ENTRY], {
      fetchImpl: fetchImpl as unknown as typeof fetch,
      resolveOrigin: () => ORIGIN,
      resolveSecret: () => SECRET,
      env: {},
    });
    expect(result).toEqual({ ok: false, kind: "disabled" });
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("posts a signed import and reports added, already listed and rejected entries", async () => {
    const fetchImpl = vi.fn(async (_url: string, init: RequestInit) => {
      const headers = new Headers(init.headers);
      const timestamp = headers.get("X-DE-Timestamp")!;
      expect(signSiteRequest({ secret: SECRET, timestamp, rawBody: String(init.body) })).toBe(headers.get("X-DE-Signature"));
      expect(new URL(_url).pathname).toBe(SITE_OPT_OUT_IMPORT_PATH);
      return new Response(
        JSON.stringify({
          ok: true,
          contract: SITE_OPT_OUT_IMPORT_CONTRACT,
          received: 3,
          added: 1,
          alreadyListed: 1,
          rejected: [{ index: 2, reason: "invalid_email" }],
        }),
        { status: 200 },
      );
    });
    const result = await importHubOptOuts([ENTRY, ENTRY, { email: "not-an-email" }], {
      fetchImpl: fetchImpl as unknown as typeof fetch,
      resolveOrigin: () => ORIGIN,
      resolveSecret: () => SECRET,
      now: () => NOW,
      env: { SITE_OPT_OUT_IMPORT_ENABLED: "1" },
    });
    expect(result).toEqual({
      ok: true,
      received: 3,
      added: 1,
      alreadyListed: 1,
      rejected: [{ index: 2, reason: "invalid_email" }],
    });
  });

  it("treats a malformed whole request as invalid (400)", async () => {
    const result = await importHubOptOuts([ENTRY], {
      fetchImpl: (async () =>
        new Response(JSON.stringify({ ok: false, code: "invalid_body" }), { status: 400 })) as unknown as typeof fetch,
      resolveOrigin: () => ORIGIN,
      resolveSecret: () => SECRET,
      env: { SITE_OPT_OUT_IMPORT_ENABLED: "1" },
    });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.kind).toBe("invalid");
  });
});

describe("checkHubSuppression", () => {
  it("returns suppressed flags in input order and marketing unsubscribe URLs when present", async () => {
    const fetchImpl = vi.fn(async (_url: string, init: RequestInit) => {
      expect(new URL(_url).pathname).toBe(SITE_SUPPRESSION_CHECK_PATH);
      const body = JSON.parse(String(init.body));
      expect(body).toEqual({
        contract: SITE_SUPPRESSION_CHECK_CONTRACT,
        scope: "marketing",
        emails: ["clear@example.com", "blocked@example.com"],
      });
      return new Response(
        JSON.stringify({
          ok: true,
          contract: SITE_SUPPRESSION_CHECK_CONTRACT,
          scope: "marketing",
          suppressed: [false, true],
          unsubscribeUrls: ["https://hub.example.com/api/mail/unsubscribe/v1.aaa", null],
        }),
        { status: 200 },
      );
    });
    const result = await checkHubSuppression(
      { scope: "marketing", emails: ["clear@example.com", "blocked@example.com"] },
      {
        fetchImpl: fetchImpl as unknown as typeof fetch,
        resolveOrigin: () => ORIGIN,
        resolveSecret: () => SECRET,
        env: { SITE_SUPPRESSION_CHECK_ENABLED: "1" },
      },
    );
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.suppressed).toEqual([false, true]);
      expect(result.unsubscribeUrls).toHaveLength(2);
      expect(unsubscribeUrlFromCheck(result, 0)).toMatch(/^https:\/\//);
      expect(unsubscribeUrlFromCheck(result, 1)).toBeNull();
    }
    expect(suppressionCheckAllowsSend(result)).toBe(false);
  });

  it("fails closed on 503 and on a network error, without logging a URL or address", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const unavailable = await checkHubSuppression(
      { scope: "marketing", emails: ["owner@example.com"] },
      {
        fetchImpl: (async () =>
          new Response(JSON.stringify({ ok: false, code: "suppression_unavailable" }), { status: 503 })) as unknown as typeof fetch,
        resolveOrigin: () => ORIGIN,
        resolveSecret: () => SECRET,
        env: { SITE_SUPPRESSION_CHECK_ENABLED: "1" },
      },
    );
    expect(unavailable.ok).toBe(false);
    if (!unavailable.ok) {
      expect(unavailable.kind).toBe("unavailable");
      expect(unavailable.code).toBe("suppression_unavailable");
    }
    expect(suppressionCheckAllowsSend(unavailable)).toBe(false);

    const network = await checkHubSuppression(
      { scope: "marketing", emails: ["owner@example.com"] },
      {
        fetchImpl: (async () => {
          throw new Error("offline");
        }) as unknown as typeof fetch,
        resolveOrigin: () => ORIGIN,
        resolveSecret: () => SECRET,
        env: { SITE_SUPPRESSION_CHECK_ENABLED: "1" },
      },
    );
    expect(network.ok).toBe(false);
    if (!network.ok) expect(network.kind).toBe("network");
    expect(suppressionCheckAllowsSend(network)).toBe(false);
    const dumped = JSON.stringify(warn.mock.calls);
    expect(dumped).not.toContain("owner@example.com");
    warn.mockRestore();
  });
});

describe("fetchHubUnsubscribeLinks", () => {
  it("does nothing when the flag is off and never mints a token", async () => {
    const fetchImpl = vi.fn();
    const result = await fetchHubUnsubscribeLinks(["owner@example.com"], {
      fetchImpl: fetchImpl as unknown as typeof fetch,
      resolveOrigin: () => ORIGIN,
      resolveSecret: () => SECRET,
      env: { MAIL_UNSUBSCRIBE_SECRET: "must-not-be-used" },
    });
    expect(result).toEqual({ ok: false, kind: "disabled" });
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("posts a signed request and returns URLs in input order", async () => {
    const fetchImpl = vi.fn(async (_url: string, init: RequestInit) => {
      expect(new URL(_url).pathname).toBe(SITE_UNSUBSCRIBE_LINKS_PATH);
      const headers = new Headers(init.headers);
      expect(
        signSiteRequest({ secret: SECRET, timestamp: headers.get("X-DE-Timestamp")!, rawBody: String(init.body) }),
      ).toBe(headers.get("X-DE-Signature"));
      expect(JSON.parse(String(init.body))).toEqual({
        contract: SITE_UNSUBSCRIBE_LINKS_CONTRACT,
        emails: ["a@example.com", "b@example.com"],
      });
      return new Response(
        JSON.stringify({
          ok: true,
          contract: SITE_UNSUBSCRIBE_LINKS_CONTRACT,
          urls: [
            "https://hub.example.com/api/mail/unsubscribe/v1.aaa",
            "https://hub.example.com/api/mail/unsubscribe/v1.bbb",
          ],
        }),
        { status: 200 },
      );
    });
    const result = await fetchHubUnsubscribeLinks(["a@example.com", "b@example.com"], {
      fetchImpl: fetchImpl as unknown as typeof fetch,
      resolveOrigin: () => ORIGIN,
      resolveSecret: () => SECRET,
      env: { SITE_UNSUBSCRIBE_LINKS_ENABLED: "1" },
    });
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.urls).toHaveLength(2);
  });

  it("fails closed on 503 unsubscribe_not_configured", async () => {
    const result = await fetchHubUnsubscribeLinks(["owner@example.com"], {
      fetchImpl: (async () =>
        new Response(JSON.stringify({ ok: false, code: "unsubscribe_not_configured" }), { status: 503 })) as unknown as typeof fetch,
      resolveOrigin: () => ORIGIN,
      resolveSecret: () => SECRET,
      env: { SITE_UNSUBSCRIBE_LINKS_ENABLED: "1" },
    });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.kind).toBe("unavailable");
      expect(result.code).toBe("unsubscribe_not_configured");
    }
  });
});
