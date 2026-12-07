import express from "express";
import { generateKeyPairSync } from "node:crypto";
import { describe, expect, it, vi } from "vitest";
import { createLegacyPasswordHandler, LEGACY_PASSWORD_CONTRACT, parseLegacyBody } from "./legacyPasswordRoute";
import {
  batches,
  buildImportPlan,
  identityItem,
  importRequest,
  importTargetAllowed,
  IMPORT_CONTRACT,
  knownHubAccountId,
  portalUserMaySeeInvoices,
  sendImport,
  sessionsValidAfterIso,
  spkiToCoseKey,
  summarizePlan,
  totpItem,
  type ImportSiteUser,
} from "./importClient";
import { b64url, b64urlDecode, deSignature, verifyDeSignature } from "./signing";

const SECRET = "hub-to-website-test";
const HASH = "$2b$12$" + "a".repeat(53);

function legacyApp(overrides: Partial<Parameters<typeof createLegacyPasswordHandler>[0]> = {}) {
  const compare = vi.fn(async (password: string, hash: string) => hash === HASH && password === "right-password");
  const dummyHash = vi.fn(async () => "$2b$12$" + "b".repeat(53));
  const app = express();
  app.post(
    "/verify",
    express.raw({ type: "application/json" }),
    createLegacyPasswordHandler({
      enabled: () => true,
      secret: () => SECRET,
      findUserById: (id) => (id === "u1" ? { password: HASH, isActive: true } : id === "off" ? { password: HASH, isActive: false } : null),
      compare,
      dummyHash,
      now: Date.now,
      ...overrides,
    }),
  );
  return { app, compare, dummyHash };
}

async function post(app: express.Express, body: string, headers: Record<string, string>) {
  const server = app.listen(0);
  try {
    const port = (server.address() as { port: number }).port;
    const res = await fetch(`http://127.0.0.1:${port}/verify`, { method: "POST", body, headers: { "Content-Type": "application/json", ...headers } });
    return { status: res.status, body: await res.json() };
  } finally {
    server.close();
  }
}

function signed(body: string, secret = SECRET, ts = new Date().toISOString()) {
  return { "X-DE-Timestamp": ts, "X-DE-Signature": deSignature(secret, ts, body) };
}

const body = (siteUserId: string, password: string, extra: Record<string, unknown> = {}) =>
  JSON.stringify({ contract: LEGACY_PASSWORD_CONTRACT, siteUserId, password, ...extra });

describe("legacy password check", () => {
  it("answers valid true or false for a signed request", async () => {
    const { app } = legacyApp();
    const ok = body("u1", "right-password");
    expect(await post(app, ok, signed(ok))).toEqual({ status: 200, body: { valid: true } });
    const wrong = body("u1", "wrong");
    expect(await post(app, wrong, signed(wrong))).toEqual({ status: 200, body: { valid: false } });
  });

  it("still runs a bcrypt compare for unknown or inactive users", async () => {
    const { app, compare, dummyHash } = legacyApp();
    const unknown = body("nobody", "right-password");
    expect(await post(app, unknown, signed(unknown))).toEqual({ status: 200, body: { valid: false } });
    const inactive = body("off", "right-password");
    expect(await post(app, inactive, signed(inactive))).toEqual({ status: 200, body: { valid: false } });
    expect(compare).toHaveBeenCalledTimes(2);
    expect(dummyHash).toHaveBeenCalledTimes(2);
  });

  it("refuses unsigned, stale and mis-signed requests with 401", async () => {
    const { app } = legacyApp();
    const b = body("u1", "right-password");
    expect((await post(app, b, {})).body).toEqual({ error: "missing_headers" });
    expect((await post(app, b, signed(b, SECRET, new Date(Date.now() - 10 * 60 * 1000).toISOString()))).body).toEqual({ error: "stale_timestamp" });
    expect((await post(app, b, signed(b, "other"))).status).toBe(401);
    // Signature covers the exact bytes.
    expect((await post(app, b.replace("u1", "u2"), signed(b))).status).toBe(401);
  });

  it("refuses unknown keys or another contract with 422", async () => {
    const { app } = legacyApp();
    const extra = body("u1", "right-password", { note: "x" });
    expect((await post(app, extra, signed(extra))).status).toBe(422);
    expect(parseLegacyBody(Buffer.from(JSON.stringify({ contract: "other", siteUserId: "u1", password: "p" })))).toEqual({ ok: false });
  });

  it("is 404 while off and 503 without a secret", async () => {
    const b = body("u1", "right-password");
    expect((await post(legacyApp({ enabled: () => false }).app, b, signed(b))).status).toBe(404);
    expect((await post(legacyApp({ secret: () => "" }).app, b, signed(b))).status).toBe(503);
  });
});

const ecSpki = () => b64url(generateKeyPairSync("ec", { namedCurve: "P-256" }).publicKey.export({ format: "der", type: "spki" }) as Buffer);

function user(i: number, extra: Partial<ImportSiteUser> = {}): ImportSiteUser {
  return { id: `u${i}`, email: `User${i}@Client.test`, fullName: `User ${i}`, role: "user", clientId: "c1", ...extra };
}

describe("account import", () => {
  it("maps identities with lower-cased email, numeric Hub account and roles", () => {
    const item = identityItem(
      user(1, { clientRoles: ["owner"], emailVerified: true, sessionsValidAfter: new Date("2026-12-06T19:00:00Z") }),
      new Map([["c1", { id: "c1", hubAccountId: "41" }]]),
    );
    expect(item).toEqual({
      siteUserId: "u1",
      email: "user1@client.test",
      fullName: "User 1",
      emailVerified: true,
      portalClientId: "c1",
      hubAccountId: 41,
      roles: ["owner", "user"],
      billingAccess: true,
      active: true,
      sessionsValidAfter: "2026-12-06T19:00:00.000Z",
    });
  });

  it("sends billingAccess as an explicit boolean for portal invoice visibility", () => {
    expect(portalUserMaySeeInvoices(user(1))).toBe(false);
    expect(portalUserMaySeeInvoices(user(2, { clientRoles: ["billing"] }))).toBe(true);
    expect(portalUserMaySeeInvoices(user(3, { clientRoles: ["owner"] }))).toBe(true);
    expect(portalUserMaySeeInvoices(user(4, { isCompanyItContact: true }))).toBe(true);
    expect(portalUserMaySeeInvoices(user(5, { orgRole: "company_it_contact" }))).toBe(true);
    expect(portalUserMaySeeInvoices(user(6, { orgRole: "dept_it_contact" }))).toBe(true);
    expect(portalUserMaySeeInvoices(user(7, { role: "admin" }))).toBe(true);
    expect(portalUserMaySeeInvoices(user(8, { clientRoles: ["purchaser"], orgRole: "staff" }))).toBe(false);

    const denied = identityItem(user(1), new Map());
    expect(denied.billingAccess).toBe(false);
    expect(Object.prototype.hasOwnProperty.call(denied, "billingAccess")).toBe(true);
    expect(denied).not.toHaveProperty("hubAccountId");
    expect(denied).not.toHaveProperty("sessionsValidAfter");
  });

  it("sends hubAccountId only when known and sessionsValidAfter only when there is a cutoff", () => {
    expect(knownHubAccountId("41")).toBe(41);
    expect(knownHubAccountId(" 42 ")).toBe(42);
    expect(knownHubAccountId(7)).toBe(7);
    expect(knownHubAccountId(null)).toBeUndefined();
    expect(knownHubAccountId("")).toBeUndefined();
    expect(knownHubAccountId("acme")).toBeUndefined();
    expect(sessionsValidAfterIso(null)).toBeUndefined();
    expect(sessionsValidAfterIso(undefined)).toBeUndefined();
    expect(sessionsValidAfterIso("2026-12-06T19:00:00Z")).toBe("2026-12-06T19:00:00.000Z");

    const unknown = identityItem(user(1, { sessionsValidAfter: null }), new Map([["c1", { id: "c1", hubAccountId: null }]]));
    expect(unknown).not.toHaveProperty("hubAccountId");
    expect(unknown).not.toHaveProperty("sessionsValidAfter");
    expect(JSON.stringify(unknown)).not.toMatch(/hubAccountId|sessionsValidAfter/);

    const known = identityItem(
      user(1, { sessionsValidAfter: new Date("2026-12-06T19:00:00Z") }),
      new Map([["c1", { id: "c1", hubAccountId: "41" }]]),
    );
    expect(known.hubAccountId).toBe(41);
    expect(known.sessionsValidAfter).toBe("2026-12-06T19:00:00.000Z");
  });

  it("sends TOTP only for enabled authenticator users and never backup codes", () => {
    expect(totpItem(user(1, { mfaEnabled: true, mfaMethod: "totp", mfaTotpSecret: "JBSWY3DPEHPK3PXP" }))).toEqual({ siteUserId: "u1", enabled: true, secret: "JBSWY3DPEHPK3PXP" });
    expect(totpItem(user(2, { mfaEnabled: true, mfaMethod: "email" }))).toEqual({ siteUserId: "u2", enabled: false });
  });

  it("converts stored SPKI passkeys to COSE keys", () => {
    const cose = b64urlDecode(spkiToCoseKey(ecSpki(), -7));
    // map(5) {1:2, 3:-7, -1:1, -2:bstr(32), -3:bstr(32)}
    expect(cose[0]).toBe(0xa5);
    expect(cose.subarray(1, 7)).toEqual(Buffer.from([0x01, 0x02, 0x03, 0x26, 0x20, 0x01]));
    expect(cose.length).toBe(77);
  });

  it("splits into batches of at most 200 and summarizes with counts only", () => {
    const users = Array.from({ length: 450 }, (_, i) =>
      user(i, i === 0 ? { mfaPasskeys: [{ id: "cred", publicKey: ecSpki(), algorithm: -7, signCount: 3, transports: ["internal"], rpId: "digeratiexperts.com" }] } : {}),
    );
    const plan = buildImportPlan(users, [{ id: "c1", hubAccountId: null }]);
    expect(batches(plan.identities).map((b) => b.length)).toEqual([200, 200, 50]);
    const summary = summarizePlan(plan);
    expect(summary).toMatchObject({ identities: 450, usersWithPasskeys: 1, passkeys: 1, batches: { identities: 3, totp: 3, passkeys: 1 } });
    expect(JSON.stringify(summary)).not.toMatch(/@|cred/);
    expect(() => importRequest("https://id.staging.test", "identities", plan.identities, "s")).toThrow(/200/);
  });

  it("signs each batch with the website-to-Hub secret", async () => {
    const plan = buildImportPlan([user(1)], []);
    const req = importRequest("https://id.staging.test/api/portal-idp/", "identities", plan.identities, "w2h");
    expect(req.url).toBe("https://id.staging.test/api/portal-idp/import/identities");
    expect(JSON.parse(req.body).contract).toBe(IMPORT_CONTRACT);
    expect(verifyDeSignature({ secret: "w2h", timestamp: req.headers["X-DE-Timestamp"], signature: req.headers["X-DE-Signature"], rawBody: Buffer.from(req.body) })).toEqual({ ok: true });

    const fetchImpl = vi.fn(async () => new Response(JSON.stringify({ ok: true, results: [{ siteUserId: "u1", result: "created" }] }), { status: 200 }));
    const report = await sendImport("https://id.staging.test", plan, "w2h", fetchImpl as any);
    expect(report.map((r) => r.kind)).toEqual(["identities", "totp"]);
    expect(report[0].results).toEqual({ created: 1 });
  });

  it("never sends to production", () => {
    expect(importTargetAllowed("https://id.staging.digeratiexperts.com", { NODE_ENV: "development" } as any).ok).toBe(true);
    expect(importTargetAllowed("http://localhost:8080", { NODE_ENV: "development" } as any).ok).toBe(true);
    expect(importTargetAllowed("https://id.digeratiexperts.com", { NODE_ENV: "development" } as any).ok).toBe(false);
    expect(importTargetAllowed("https://id.staging.test", { NODE_ENV: "production" } as any).ok).toBe(false);
  });
});
