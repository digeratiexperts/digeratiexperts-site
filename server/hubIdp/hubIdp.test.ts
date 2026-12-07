import express from "express";
import cookieParser from "cookie-parser";
import { generateKeyPairSync, sign as signData } from "node:crypto";
import { afterEach, describe, expect, it, vi } from "vitest";
import { hubIdpConfig, hubIdpReady, parseProviders, type HubIdpConfig } from "./config";
import { createOidcClient } from "./oidc";
import { createHubIdp, openTx, safeReturnTo, sealTx } from "./hubIdpRoutes";
import { portalCsrfGuard } from "../portalCsrfGuard";
import { createMemoryHubSessionStore } from "./sessionStore";
import { b64url, deSignature, randomToken, sha256b64url, verifyDeSignature } from "./signing";

const ISSUER = "https://id.example.test/api/portal-idp";
const SITE = "http://localhost:5000";

const env = {
  NODE_ENV: "test",
  PORTAL_HUB_IDP_ENABLED: "1",
  PORTAL_IDP_ISSUER: ISSUER,
  HUB_OIDC_CLIENT_SECRET: "test-client-secret",
  PORTAL_HUB_IDP_SITE_URL: SITE,
} as NodeJS.ProcessEnv;

const { privateKey, publicKey } = generateKeyPairSync("ec", { namedCurve: "P-256" });
const jwk = { ...(publicKey.export({ format: "jwk" }) as object), kid: "k1", use: "sig", alg: "ES256" };

function idToken(claims: Record<string, unknown>, header: Record<string, unknown> = { alg: "ES256", kid: "k1", typ: "JWT" }, key = privateKey) {
  const h = b64url(Buffer.from(JSON.stringify(header)));
  const p = b64url(Buffer.from(JSON.stringify(claims)));
  const sig = signData("sha256", Buffer.from(`${h}.${p}`), { key, dsaEncoding: "ieee-p1363" });
  return `${h}.${p}.${b64url(sig)}`;
}

const nowSec = () => Math.floor(Date.now() / 1000);
const baseClaims = (nonce: string) => ({
  iss: ISSUER,
  aud: "de-site",
  sub: "hub-user-1",
  email: "Owner@Client.test",
  nonce,
  iat: nowSec(),
  exp: nowSec() + 600,
  de_portal_client_id: "client-1",
  de_hub_account_id: 41,
  de_roles: ["owner"],
  de_billing_access: true,
});

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

type TokenHandler = (params: URLSearchParams, auth: string | null) => Response;

function fakeHub(handlers: { token?: TokenHandler; invoices?: (auth: string | null) => Response } = {}) {
  const calls: Array<{ url: string; params?: URLSearchParams; auth: string | null }> = [];
  const fetchImpl = vi.fn(async (url: string, init: RequestInit = {}) => {
    const headers = new Headers(init.headers);
    const auth = headers.get("authorization");
    const params = typeof init.body === "string" ? new URLSearchParams(init.body) : undefined;
    calls.push({ url, params, auth });
    if (url === `${ISSUER}/.well-known/openid-configuration`) {
      return json({
        issuer: ISSUER,
        authorization_endpoint: `${ISSUER}/authorize`,
        token_endpoint: `${ISSUER}/token`,
        jwks_uri: `${ISSUER}/jwks`,
        end_session_endpoint: `${ISSUER}/end-session`,
        revocation_endpoint: `${ISSUER}/revoke`,
      });
    }
    if (url === `${ISSUER}/jwks`) return json({ keys: [jwk] });
    if (url === `${ISSUER}/token` && handlers.token) return handlers.token(params!, auth);
    if (url === `${ISSUER}/revoke`) return json({});
    if (url.startsWith(`${ISSUER}/invoices`) && handlers.invoices) return handlers.invoices(auth);
    return json({ error: "not_found" }, 404);
  });
  return { fetchImpl, calls };
}

function buildApp(config: HubIdpConfig, fetchImpl: any, opts: { now?: () => number; ready?: boolean } = {}) {
  const store = createMemoryHubSessionStore({ newId: () => randomToken(32), now: opts.now });
  const events: string[] = [];
  const hub = createHubIdp({
    config,
    ready: opts.ready ?? hubIdpReady(config, env),
    oidc: createOidcClient(config, fetchImpl),
    store,
    findSiteUserByEmail: (email) => (email === "owner@client.test" ? { id: "site-user-1", email } : null),
    clearLegacySession: () => undefined,
    logEvent: (event) => events.push(event),
    now: opts.now ?? Date.now,
  });
  const app = express();
  app.use(cookieParser());
  app.use(function csrfProtection(req: express.Request, res: express.Response, next: express.NextFunction) {
    return portalCsrfGuard(req, res, next);
  });
  app.use(express.json());
  hub.register(app);
  app.get("/whoami", async (req, res) => {
    const r = await hub.resolveSession(req, res);
    res.json(r.status === "ok" ? { status: r.status, user: r.siteUser.id, access: r.record.accessToken } : { status: r.status });
  });
  return { app, store, events, hub };
}

async function withServer<T>(app: express.Express, fn: (base: string) => Promise<T>): Promise<T> {
  const server = app.listen(0);
  try {
    return await fn(`http://127.0.0.1:${(server.address() as { port: number }).port}`);
  } finally {
    server.close();
  }
}

function cookiesFrom(res: Response): Record<string, string> {
  const out: Record<string, string> = {};
  for (const line of res.headers.getSetCookie()) {
    const [pair] = line.split(";");
    const i = pair.indexOf("=");
    out[pair.slice(0, i)] = decodeURIComponent(pair.slice(i + 1));
  }
  return out;
}

afterEach(() => vi.restoreAllMocks());

describe("config", () => {
  it("is off unless the flag, issuer, secret and site URL are all set", () => {
    expect(hubIdpReady(hubIdpConfig(env), env)).toBe(true);
    expect(hubIdpReady(hubIdpConfig({ ...env, PORTAL_HUB_IDP_ENABLED: "" }), env)).toBe(false);
    expect(hubIdpReady(hubIdpConfig({ ...env, HUB_OIDC_CLIENT_SECRET: "" }), env)).toBe(false);
    expect(hubIdpReady(hubIdpConfig({ ...env, PORTAL_IDP_ISSUER: "http://id.example.test" }), env)).toBe(false);
  });

  it("uses the contract client, callback and post-logout paths", () => {
    const c = hubIdpConfig(env);
    expect(c.clientId).toBe("de-site");
    expect(c.redirectUri).toBe(`${SITE}/api/portal/auth/callback`);
    expect(c.postLogoutRedirectUri).toBe(`${SITE}/portal/signed-out`);
  });

  it("keeps providers in Microsoft, Google, SSO order and drops unknown ones", () => {
    expect(parseProviders(undefined)).toEqual(["microsoft", "google", "sso"]);
    expect(parseProviders("sso,google,github")).toEqual(["google", "sso"]);
  });

  it("only returns to same-site relative paths", () => {
    expect(safeReturnTo("/portal/invoices")).toBe("/portal/invoices");
    expect(safeReturnTo("//evil.example")).toBe("/portal/dashboard");
    expect(safeReturnTo("https://evil.example")).toBe("/portal/dashboard");
    expect(safeReturnTo("/\\evil.example")).toBe("/portal/dashboard");
  });

  it("seals the sign-in transaction and refuses tampered or expired cookies", () => {
    const c = hubIdpConfig(env);
    const sealed = sealTx(c, { state: "s", nonce: "n", verifier: "v", returnTo: "/portal", exp: Date.now() + 1000 });
    expect(openTx(c, sealed, Date.now())?.state).toBe("s");
    expect(openTx(c, sealed.replace(/.$/, (ch) => (ch === "A" ? "B" : "A")), Date.now())).toBeNull();
    expect(openTx(c, sealed, Date.now() + 5000)).toBeNull();
  });
});

describe("DE header signatures", () => {
  const secret = "s3cret";
  const body = Buffer.from('{"a":1}');
  it("accepts a fresh, correct signature", () => {
    const ts = new Date().toISOString();
    expect(verifyDeSignature({ secret, timestamp: ts, signature: deSignature(secret, ts, body), rawBody: body })).toEqual({ ok: true });
  });
  it("refuses missing, stale and wrong signatures", () => {
    const ts = new Date().toISOString();
    expect(verifyDeSignature({ secret, timestamp: undefined, signature: "x", rawBody: body })).toEqual({ ok: false, error: "missing_headers" });
    const old = new Date(Date.now() - 6 * 60 * 1000).toISOString();
    expect(verifyDeSignature({ secret, timestamp: old, signature: deSignature(secret, old, body), rawBody: body })).toEqual({ ok: false, error: "stale_timestamp" });
    expect(verifyDeSignature({ secret, timestamp: ts, signature: deSignature("other", ts, body), rawBody: body })).toEqual({ ok: false, error: "bad_signature" });
  });
});

describe("ID token verification", () => {
  const client = () => createOidcClient(hubIdpConfig(env), fakeHub().fetchImpl as any);

  it("accepts an ES256 token with the right iss, aud, exp and nonce", async () => {
    const claims = await client().verifyIdToken(idToken(baseClaims("n1")), { nonce: "n1" });
    expect(claims.sub).toBe("hub-user-1");
  });

  it.each([
    ["wrong nonce", () => idToken(baseClaims("other"))],
    ["wrong audience", () => idToken({ ...baseClaims("n1"), aud: "someone-else" })],
    ["wrong issuer", () => idToken({ ...baseClaims("n1"), iss: "https://evil.example" })],
    ["expired", () => idToken({ ...baseClaims("n1"), exp: nowSec() - 3600 })],
    ["another key", () => idToken(baseClaims("n1"), undefined, generateKeyPairSync("ec", { namedCurve: "P-256" }).privateKey)],
    ["alg none", () => idToken(baseClaims("n1"), { alg: "none" })],
  ])("refuses %s", async (_label, make) => {
    await expect(client().verifyIdToken(make(), { nonce: "n1" })).rejects.toThrow();
  });
});

describe("sign-in flow", () => {
  it("is invisible while the flag is off", async () => {
    const { app } = buildApp(hubIdpConfig({ ...env, PORTAL_HUB_IDP_ENABLED: "" }), fakeHub().fetchImpl);
    await withServer(app, async (base) => {
      expect(await (await fetch(`${base}/api/portal/auth/hub/status`)).json()).toEqual({ enabled: false, providers: [] });
      expect((await fetch(`${base}/api/portal/auth/login`, { redirect: "manual" })).status).toBe(404);
      expect((await fetch(`${base}/api/portal/auth/callback?code=x&state=y`, { redirect: "manual" })).status).toBe(404);
      expect((await fetch(`${base}/api/portal/hub/invoices`)).status).toBe(404);
    });
  });

  it("runs code + PKCE, keeps tokens server-side and refreshes with rotation", async () => {
    let issuedNonce = "";
    let refreshCount = 0;
    const hubSide = fakeHub({
      token: (params, auth) => {
        expect(auth).toBe(`Basic ${Buffer.from("de-site:test-client-secret").toString("base64")}`);
        if (params.get("grant_type") === "authorization_code") {
          expect(params.get("code")).toBe("code-1");
          expect(params.get("redirect_uri")).toBe(`${SITE}/api/portal/auth/callback`);
          expect(params.get("code_verifier")?.length).toBeGreaterThanOrEqual(43);
          return json({ access_token: "at-1", refresh_token: "rt-1", expires_in: 600, id_token: idToken(baseClaims(issuedNonce)) });
        }
        refreshCount += 1;
        if (params.get("refresh_token") === "rt-1") return json({ access_token: "at-2", refresh_token: "rt-2", expires_in: 600 });
        return json({ error: "invalid_grant" }, 400);
      },
    });
    let clock = Date.now();
    const { app } = buildApp(hubIdpConfig(env), hubSide.fetchImpl, { now: () => clock });

    await withServer(app, async (base) => {
      const login = await fetch(`${base}/api/portal/auth/login?provider=microsoft&returnTo=/portal/invoices`, { redirect: "manual" });
      expect(login.status).toBe(302);
      const authorize = new URL(login.headers.get("location")!);
      expect(authorize.origin + authorize.pathname).toBe(`${ISSUER}/authorize`);
      expect(authorize.searchParams.get("response_type")).toBe("code");
      expect(authorize.searchParams.get("client_id")).toBe("de-site");
      expect(authorize.searchParams.get("scope")).toBe("openid profile email offline_access portal invoices:read");
      expect(authorize.searchParams.get("code_challenge_method")).toBe("S256");
      expect(authorize.searchParams.get("idp_hint")).toBe("entra");
      const state = authorize.searchParams.get("state")!;
      issuedNonce = authorize.searchParams.get("nonce")!;
      expect(state.length).toBeGreaterThanOrEqual(43);
      const loginCookies = cookiesFrom(login);
      const tx = loginCookies["de_portal_tx"];
      expect(tx).toBeTruthy();
      expect(login.headers.getSetCookie()[0]).toMatch(/HttpOnly/i);

      // Wrong state is refused.
      const bad = await fetch(`${base}/api/portal/auth/callback?code=code-1&state=nope`, { redirect: "manual", headers: { cookie: `de_portal_tx=${tx}` } });
      expect(bad.headers.get("location")).toMatch(/error=signin_expired/);

      const cb = await fetch(`${base}/api/portal/auth/callback?code=code-1&state=${state}&iss=${encodeURIComponent(ISSUER)}`, {
        redirect: "manual",
        headers: { cookie: `de_portal_tx=${tx}` },
      });
      expect(cb.status).toBe(302);
      expect(cb.headers.get("location")).toBe("/portal/invoices");
      const sessionCookie = cookiesFrom(cb)["de_portal"];
      expect(sessionCookie).toMatch(/^[A-Za-z0-9_-]{43}$/);
      expect(sessionCookie).not.toContain("at-1");
      const setCookie = cb.headers.getSetCookie().find((c) => c.startsWith("de_portal="))!;
      expect(setCookie).toMatch(/HttpOnly/i);
      expect(setCookie).toMatch(/SameSite=Lax/i);
      expect(setCookie).toMatch(/Path=\//);
      expect(setCookie).not.toMatch(/Domain=/i);

      const cookie = { cookie: `de_portal=${sessionCookie}` };
      expect(await (await fetch(`${base}/whoami`, { headers: cookie })).json()).toEqual({ status: "ok", user: "site-user-1", access: "at-1" });

      // Within a minute of expiry: refresh, rotate, then use the new access token.
      clock += 9.5 * 60 * 1000;
      expect(await (await fetch(`${base}/whoami`, { headers: cookie })).json()).toEqual({ status: "ok", user: "site-user-1", access: "at-2" });
      expect(refreshCount).toBe(1);

      // The rotated refresh token is what gets sent next; the Hub refuses it here, so the session ends.
      clock += 10 * 60 * 1000;
      const ended = await fetch(`${base}/whoami`, { headers: cookie });
      expect(await ended.json()).toEqual({ status: "ended" });
      expect(hubSide.calls.filter((c) => c.params?.get("grant_type") === "refresh_token").map((c) => c.params?.get("refresh_token"))).toEqual(["rt-1", "rt-2"]);
      expect(ended.headers.getSetCookie().join(";")).toMatch(/de_portal=;/);
    });
  });

  it("refuses a Hub identity with no portal account", async () => {
    let nonce = "";
    const hubSide = fakeHub({
      token: () => json({ access_token: "at", id_token: idToken({ ...baseClaims(nonce), email: "stranger@else.test" }), expires_in: 600 }),
    });
    const { app } = buildApp(hubIdpConfig(env), hubSide.fetchImpl);
    await withServer(app, async (base) => {
      const login = await fetch(`${base}/api/portal/auth/login`, { redirect: "manual" });
      const loc = new URL(login.headers.get("location")!);
      nonce = loc.searchParams.get("nonce")!;
      const cb = await fetch(`${base}/api/portal/auth/callback?code=c&state=${loc.searchParams.get("state")}`, {
        redirect: "manual",
        headers: { cookie: `de_portal_tx=${cookiesFrom(login)["de_portal_tx"]}` },
      });
      expect(cb.headers.get("location")).toMatch(/error=no_portal_account/);
      expect(cookiesFrom(cb)["de_portal"]).toBeFalsy();
    });
  });

  it("signs out to the Hub end-session page and serves read-only invoices", async () => {
    let nonce = "";
    const hubSide = fakeHub({
      token: () => json({ access_token: "at-9", refresh_token: "rt-9", expires_in: 600, id_token: idToken(baseClaims(nonce)) }),
      invoices: (auth) =>
        auth === "Bearer at-9"
          ? json({ accountId: 41, readOnly: true, invoices: [{ invoiceNumber: "INV-1", status: "sent", invoiceDate: "2026-11-01", dueDate: "2026-12-01", currencyCode: "USD", total: 10, balance: 10, extra: "x" }] })
          : json({ error: "invalid_token" }, 401),
    });
    const { app } = buildApp(hubIdpConfig(env), hubSide.fetchImpl);
    await withServer(app, async (base) => {
      const login = await fetch(`${base}/api/portal/auth/login?provider=sso&login_hint=a@client.test`, { redirect: "manual" });
      const loc = new URL(login.headers.get("location")!);
      expect(loc.searchParams.get("idp_hint")).toBe("oidc");
      expect(loc.searchParams.get("login_hint")).toBe("a@client.test");
      nonce = loc.searchParams.get("nonce")!;
      const cb = await fetch(`${base}/api/portal/auth/callback?code=c&state=${loc.searchParams.get("state")}`, {
        redirect: "manual",
        headers: { cookie: `de_portal_tx=${cookiesFrom(login)["de_portal_tx"]}` },
      });
      const cookie = { cookie: `de_portal=${cookiesFrom(cb)["de_portal"]}` };

      const inv = await fetch(`${base}/api/portal/hub/invoices`, { headers: cookie });
      expect(inv.status).toBe(200);
      expect(await inv.json()).toEqual({
        accountId: 41,
        readOnly: true,
        invoices: [{ invoiceNumber: "INV-1", status: "sent", invoiceDate: "2026-11-01", dueDate: "2026-12-01", currencyCode: "USD", total: 10, balance: 10 }],
      });
      expect(hubSide.calls.some((c) => c.url === `${ISSUER}/invoices?hubAccountId=41`)).toBe(true);

      const out = await fetch(`${base}/api/portal/auth/logout`, { method: "POST", headers: cookie });
      const { redirectTo } = await out.json();
      const end = new URL(redirectTo);
      expect(end.origin + end.pathname).toBe(`${ISSUER}/end-session`);
      expect(end.searchParams.get("id_token_hint")).toBeTruthy();
      expect(end.searchParams.get("post_logout_redirect_uri")).toBe(`${SITE}/portal/signed-out`);
      expect(end.searchParams.get("state")).toBeTruthy();
      expect(await (await fetch(`${base}/whoami`, { headers: cookie })).json()).toEqual({ status: "ended" });
      expect((await fetch(`${base}/api/portal/hub/invoices`, { headers: cookie })).status).toBe(401);
    });
  });
});

describe("helpers", () => {
  it("derives the S256 challenge from the verifier", () => {
    expect(sha256b64url("dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk")).toBe("E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM");
  });
});
