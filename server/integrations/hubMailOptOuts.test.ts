import { describe, expect, it, vi } from "vitest";
import { signSiteRequest } from "./siteSignedRequest";
import {
  SITE_OPT_OUT_IMPORT_CONTRACT,
  SITE_OPT_OUT_IMPORT_PATH,
  SITE_SUPPRESSION_CHECK_CONTRACT,
  SITE_SUPPRESSION_CHECK_PATH,
  buildOptOutImportBody,
  buildSuppressionCheckBody,
  checkHubSuppression,
  importHubOptOuts,
  suppressionCheckAllowsSend,
} from "./hubMailOptOuts";

const SECRET = "test-secret";
const ORIGIN = "https://hub.example.com";
const NOW = new Date("2026-12-07T10:00:00.000Z");
const ENTRY = { email: "owner@example.com", optedOutAt: "2026-11-01T16:00:00.000Z" };

describe("request shapes", () => {
  it("builds the opt-out import body the Hub documents", () => {
    expect(JSON.parse(buildOptOutImportBody([ENTRY]))).toEqual({
      contract: SITE_OPT_OUT_IMPORT_CONTRACT,
      entries: [ENTRY],
    });
  });

  it("builds the suppression-check body the Hub documents", () => {
    expect(JSON.parse(buildSuppressionCheckBody({ scope: "marketing", emails: ["a@example.com", "b@example.com"] }))).toEqual({
      contract: SITE_SUPPRESSION_CHECK_CONTRACT,
      scope: "marketing",
      emails: ["a@example.com", "b@example.com"],
    });
  });

  it("refuses more than 500 import entries and more than 100 check addresses", () => {
    const many = Array.from({ length: 501 }, (_, i) => ({ email: `u${i}@example.com`, optedOutAt: ENTRY.optedOutAt }));
    expect(() => buildOptOutImportBody(many)).toThrow(/invalid opt-out import/);
    const emails = Array.from({ length: 101 }, (_, i) => `u${i}@example.com`);
    expect(() => buildSuppressionCheckBody({ scope: "transactional", emails })).toThrow(/invalid suppression check/);
  });

  it("refuses extra fields on an import entry", () => {
    expect(() =>
      buildOptOutImportBody([{ ...ENTRY, source: "site" } as { email: string; optedOutAt: string }]),
    ).toThrow(/invalid opt-out import/);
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

  it("posts a signed import and returns the counts", async () => {
    const fetchImpl = vi.fn(async (_url: string, init: RequestInit) => {
      const headers = new Headers(init.headers);
      const timestamp = headers.get("X-DE-Timestamp")!;
      expect(signSiteRequest({ secret: SECRET, timestamp, rawBody: String(init.body) })).toBe(headers.get("X-DE-Signature"));
      expect(new URL(_url).pathname).toBe(SITE_OPT_OUT_IMPORT_PATH);
      return new Response(
        JSON.stringify({ ok: true, contract: SITE_OPT_OUT_IMPORT_CONTRACT, received: 1, added: 1, alreadyListed: 0 }),
        { status: 200 },
      );
    });
    const result = await importHubOptOuts([ENTRY], {
      fetchImpl: fetchImpl as unknown as typeof fetch,
      resolveOrigin: () => ORIGIN,
      resolveSecret: () => SECRET,
      now: () => NOW,
      env: { SITE_OPT_OUT_IMPORT_ENABLED: "1" },
    });
    expect(result).toEqual({ ok: true, received: 1, added: 1, alreadyListed: 0 });
  });
});

describe("checkHubSuppression", () => {
  it("returns suppressed flags in input order", async () => {
    const fetchImpl = vi.fn(async (_url: string, init: RequestInit) => {
      expect(new URL(_url).pathname).toBe(SITE_SUPPRESSION_CHECK_PATH);
      const body = JSON.parse(String(init.body));
      expect(body).toEqual({
        contract: SITE_SUPPRESSION_CHECK_CONTRACT,
        scope: "transactional",
        emails: ["clear@example.com", "blocked@example.com"],
      });
      return new Response(
        JSON.stringify({
          ok: true,
          contract: SITE_SUPPRESSION_CHECK_CONTRACT,
          scope: "transactional",
          suppressed: [false, true],
        }),
        { status: 200 },
      );
    });
    const result = await checkHubSuppression(
      { scope: "transactional", emails: ["clear@example.com", "blocked@example.com"] },
      {
        fetchImpl: fetchImpl as unknown as typeof fetch,
        resolveOrigin: () => ORIGIN,
        resolveSecret: () => SECRET,
        env: { SITE_SUPPRESSION_CHECK_ENABLED: "1" },
      },
    );
    expect(result).toEqual({ ok: true, scope: "transactional", suppressed: [false, true] });
    expect(suppressionCheckAllowsSend(result)).toBe(false);
  });

  it("fails closed on 503 and on a network error", async () => {
    const unavailable = await checkHubSuppression(
      { scope: "marketing", emails: ["owner@example.com"] },
      {
        fetchImpl: (async () => new Response(JSON.stringify({ ok: false, code: "suppression_unavailable" }), { status: 503 })) as unknown as typeof fetch,
        resolveOrigin: () => ORIGIN,
        resolveSecret: () => SECRET,
        env: { SITE_SUPPRESSION_CHECK_ENABLED: "1" },
      },
    );
    expect(unavailable.ok).toBe(false);
    if (!unavailable.ok) expect(unavailable.kind).toBe("unavailable");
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
  });

  it("fails closed when the flag is on but the Hub is not configured", async () => {
    const result = await checkHubSuppression(
      { scope: "marketing", emails: ["owner@example.com"] },
      { resolveOrigin: () => null, resolveSecret: () => SECRET, env: { SITE_SUPPRESSION_CHECK_ENABLED: "1" } },
    );
    expect(result).toEqual({ ok: false, kind: "not_configured" });
    expect(suppressionCheckAllowsSend(result)).toBe(false);
  });
});
