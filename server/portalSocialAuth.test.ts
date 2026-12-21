import { generateKeyPairSync, sign as cryptoSign } from "node:crypto";
import express from "express";
import cookieParser from "cookie-parser";
import { createServer, type Server } from "node:http";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import {
  createSocialStart,
  exchangeSocialCode,
  openSocialTx,
  sealSocialTx,
  socialProviderConfig,
  verifySocialIdToken,
} from "./portalSocialAuth";
import { registerPortalSocialAuthRoutes, type SocialRouteUser } from "./portalSocialAuthRoutes";

const { privateKey, publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
const jwk = { ...publicKey.export({ format: "jwk" }), kid: "k1", use: "sig", alg: "RS256" };

function b64(obj: unknown) {
  return Buffer.from(JSON.stringify(obj)).toString("base64url");
}
function idToken(claims: Record<string, unknown>, header: Record<string, unknown> = { alg: "RS256", kid: "k1" }) {
  const body = b64(header) + "." + b64(claims);
  return body + "." + cryptoSign("RSA-SHA256", Buffer.from(body), privateKey).toString("base64url");
}
const jwksFetch = (async () => new Response(JSON.stringify({ keys: [jwk] }), { status: 200 })) as unknown as typeof fetch;

function googleEnv() {
  vi.stubEnv("PORTAL_GOOGLE_SSO_ENABLED", "1");
  vi.stubEnv("GOOGLE_OAUTH_CLIENT_ID", "google-client");
  vi.stubEnv("GOOGLE_OAUTH_CLIENT_SECRET", "google-secret");
  vi.stubEnv("GOOGLE_PORTAL_OIDC_REDIRECT_URI", "https://portal.example.test/api/portal/auth/google/callback");
}
function microsoftEnv() {
  vi.stubEnv("PORTAL_MICROSOFT_SSO_ENABLED", "1");
  vi.stubEnv("MICROSOFT_OAUTH_CLIENT_ID", "ms-client");
  vi.stubEnv("MICROSOFT_OAUTH_CLIENT_SECRET", "ms-secret");
  vi.stubEnv("MICROSOFT_OAUTH_TENANT_ID", "organizations");
  vi.stubEnv("MICROSOFT_PORTAL_OIDC_REDIRECT_URI", "https://portal.example.test/api/portal/auth/microsoft/callback");
}

afterEach(() => vi.unstubAllEnvs());

describe("Google and Microsoft portal sign-in config", () => {
  it("stays off when credentials exist but the flag is not set", () => {
    googleEnv();
    microsoftEnv();
    vi.stubEnv("PORTAL_GOOGLE_SSO_ENABLED", "");
    vi.stubEnv("PORTAL_MICROSOFT_SSO_ENABLED", "");
    expect(socialProviderConfig("google").configured).toBe(false);
    expect(socialProviderConfig("microsoft").configured).toBe(false);
  });

  it("turns on only for an explicit 1 with client id, secret and redirect URI", () => {
    googleEnv();
    microsoftEnv();
    expect(socialProviderConfig("google").configured).toBe(true);
    expect(socialProviderConfig("microsoft").configured).toBe(true);
    vi.stubEnv("GOOGLE_OAUTH_CLIENT_SECRET", "");
    expect(socialProviderConfig("google").configured).toBe(false);
  });
});

describe("Google and Microsoft start", () => {
  it("sends Google sign-in to accounts.google.com with PKCE and nonce", () => {
    googleEnv();
    const { authorizeUrl, sealed } = createSocialStart("google", "/portal/dashboard");
    const url = new URL(authorizeUrl);
    expect(url.origin + url.pathname).toBe("https://accounts.google.com/o/oauth2/v2/auth");
    expect(url.searchParams.get("code_challenge_method")).toBe("S256");
    expect(url.searchParams.get("redirect_uri")).toBe("https://portal.example.test/api/portal/auth/google/callback");
    const tx = openSocialTx(sealed, "google");
    expect(tx?.nonce).toBe(url.searchParams.get("nonce"));
  });

  it("sends Microsoft sign-in to login.microsoftonline.com", () => {
    microsoftEnv();
    const url = new URL(createSocialStart("microsoft", "/portal").authorizeUrl);
    expect(url.origin + url.pathname).toBe("https://login.microsoftonline.com/organizations/oauth2/v2.0/authorize");
  });

  it("rejects a tampered, expired, or cross-provider transaction cookie", () => {
    googleEnv();
    const { sealed } = createSocialStart("google", "/portal");
    expect(openSocialTx(sealed + "x", "google")).toBeNull();
    expect(openSocialTx(sealed, "microsoft")).toBeNull();
    const expired = sealSocialTx({ p: "google", state: "s", nonce: "n", verifier: "v", returnTo: "/portal", exp: Date.now() - 1 });
    expect(openSocialTx(expired, "google")).toBeNull();
  });

  it("never keeps an off-site returnTo", () => {
    googleEnv();
    const tx = openSocialTx(createSocialStart("google", "https://evil.example/").sealed, "google");
    expect(tx?.returnTo.startsWith("/")).toBe(true);
    expect(tx?.returnTo.startsWith("//")).toBe(false);
  });
});

describe("ID token verification", () => {
  const now = Math.floor(Date.now() / 1000);

  it("accepts a valid Google token with a verified email", async () => {
    googleEnv();
    const t = idToken({ iss: "https://accounts.google.com", aud: "google-client", exp: now + 300, iat: now, nonce: "n1", sub: "g1", email: "Client@Example.com", email_verified: true });
    await expect(verifySocialIdToken("google", t, "n1", jwksFetch)).resolves.toEqual({ email: "client@example.com", subject: "g1" });
  });

  it("refuses wrong nonce, wrong audience, unverified email and bad signatures", async () => {
    googleEnv();
    const base = { iss: "https://accounts.google.com", aud: "google-client", exp: now + 300, nonce: "n1", sub: "g1", email: "c@example.com", email_verified: true };
    await expect(verifySocialIdToken("google", idToken(base), "other", jwksFetch)).rejects.toThrow(/nonce/);
    await expect(verifySocialIdToken("google", idToken({ ...base, aud: "someone-else" }), "n1", jwksFetch)).rejects.toThrow(/audience/);
    await expect(verifySocialIdToken("google", idToken({ ...base, email_verified: false }), "n1", jwksFetch)).rejects.toThrow(/verified/);
    const forged = idToken(base).slice(0, -4) + "AAAA";
    await expect(verifySocialIdToken("google", forged, "n1", jwksFetch)).rejects.toThrow(/signature/);
    await expect(verifySocialIdToken("google", idToken(base, { alg: "none", kid: "k1" }), "n1", jwksFetch)).rejects.toThrow(/RS256/);
  });

  it("accepts a Microsoft work-account token and checks the tenant", async () => {
    microsoftEnv();
    const tid = "11111111-2222-3333-4444-555555555555";
    const t = idToken({ iss: "https://login.microsoftonline.com/" + tid + "/v2.0", tid, aud: "ms-client", exp: now + 300, nonce: "n2", sub: "m1", preferred_username: "user@contoso.com" });
    await expect(verifySocialIdToken("microsoft", t, "n2", jwksFetch)).resolves.toEqual({ email: "user@contoso.com", subject: "m1" });
    vi.stubEnv("MICROSOFT_OAUTH_TENANT_ID", "99999999-2222-3333-4444-555555555555");
    await expect(verifySocialIdToken("microsoft", t, "n2", jwksFetch)).rejects.toThrow(/tenant/);
  });
});

describe("token exchange", () => {
  it("reports only the provider error code", async () => {
    googleEnv();
    const f = (async () => new Response(JSON.stringify({ error: "invalid_grant", error_description: "secret detail" }), { status: 400 })) as unknown as typeof fetch;
    await expect(exchangeSocialCode("google", { code: "c", verifier: "v" }, f)).rejects.toThrow("google token exchange failed: invalid_grant");
  });
});

describe("routes", () => {
  let server: Server;
  let base = "";
  const users = new Map<string, SocialRouteUser>([["client@example.com", { id: "u1", email: "client@example.com" }]]);
  const completed: string[] = [];

  beforeAll(async () => {
    const app = express();
    app.use(cookieParser());
    registerPortalSocialAuthRoutes(app, {
      findUserByEmail: (e) => users.get(e) ?? null,
      signInStep: () => ({ kind: "none" }),
      issueMfaChallenge: () => "mfa",
      completeLogin: (u, _req, res, _r, p) => {
        completed.push(p + ":" + u.email);
        res.redirect("/done");
      },
      logEvent: () => {},
    });
    server = createServer(app);
    await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
    const addr = server.address();
    base = "http://127.0.0.1:" + (typeof addr === "object" && addr ? addr.port : 0);
  });
  afterAll(() => server.close());

  it("reports providers off and refuses start while flags are off", async () => {
    googleEnv();
    microsoftEnv();
    vi.stubEnv("PORTAL_GOOGLE_SSO_ENABLED", "");
    vi.stubEnv("PORTAL_MICROSOFT_SSO_ENABLED", "");
    vi.stubEnv("PORTAL_ZOHO_SSO_ENABLED", "");
    const status = await (await fetch(base + "/api/portal/auth/providers")).json();
    expect(status).toEqual({ zoho: false, google: false, microsoft: false });
    for (const p of ["google", "microsoft"]) {
      const res = await fetch(base + "/api/portal/auth/" + p + "/start", { redirect: "manual" });
      expect(res.status).toBe(302);
      expect(res.headers.get("location")).toContain(p + "_not_configured");
    }
  });

  it("redirects start to the provider and sets a signed transaction cookie", async () => {
    googleEnv();
    const res = await fetch(base + "/api/portal/auth/google/start?returnTo=/portal/dashboard", { redirect: "manual" });
    expect(res.status).toBe(302);
    expect(res.headers.get("location")).toMatch(/^https:\/\/accounts\.google\.com\//);
    expect(res.headers.get("set-cookie")).toMatch(/portal_google_tx=.*HttpOnly/);
  });

  it("refuses a callback without the transaction cookie", async () => {
    googleEnv();
    const res = await fetch(base + "/api/portal/auth/google/callback?code=c&state=s", { redirect: "manual" });
    expect(res.headers.get("location")).toContain("google_invalid_state");
    expect(completed).toEqual([]);
  });
});
