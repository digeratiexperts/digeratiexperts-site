/**
 * Client Portal sign-in with Google and Microsoft (OpenID Connect
 * authorization code + PKCE).
 *
 * Routes (wired in portalSocialAuthRoutes.ts):
 *   GET /api/portal/auth/providers           which of the federated providers to show
 *   GET /api/portal/auth/google/start       -> accounts.google.com
 *   GET /api/portal/auth/google/callback    (GOOGLE_PORTAL_OIDC_REDIRECT_URI)
 *   GET /api/portal/auth/microsoft/start    -> login.microsoftonline.com
 *   GET /api/portal/auth/microsoft/callback (MICROSOFT_PORTAL_OIDC_REDIRECT_URI)
 *
 * Each provider is off unless its own flag is exactly "1" AND its client id,
 * client secret and redirect URI are set, so a button never appears before
 * the provider can finish sign-in. Only existing, active portal accounts can
 * sign in this way; nothing is created from a Google or Microsoft sign-in.
 */
import { createHash, createHmac, createPublicKey, randomBytes, timingSafeEqual, verify as verifySignature, type JsonWebKey } from "node:crypto";
import type { Request, Response } from "express";
import { resolveJwtSecret } from "./config/authSecrets";
import { marketplaceReturnTo } from "@shared/portalReturnTo";

export type SocialProvider = "google" | "microsoft";
export const SOCIAL_PROVIDERS: readonly SocialProvider[] = ["google", "microsoft"];

export interface SocialProviderConfig {
  provider: SocialProvider;
  enabled: boolean;
  configured: boolean;
  clientId: string;
  clientSecret: string;
  redirectUri: string;
  authorizationEndpoint: string;
  tokenEndpoint: string;
  jwksUri: string;
  /** Microsoft tenant segment ("organizations", "common", or a tenant id). */
  tenant: string;
}

type Env = NodeJS.ProcessEnv;

const clean = (v: string | undefined) => (v ?? "").trim();

export function socialProviderConfig(provider: SocialProvider, env: Env = process.env): SocialProviderConfig {
  if (provider === "google") {
    const clientId = clean(env.GOOGLE_OAUTH_CLIENT_ID);
    const clientSecret = clean(env.GOOGLE_OAUTH_CLIENT_SECRET);
    const redirectUri = clean(env.GOOGLE_PORTAL_OIDC_REDIRECT_URI);
    const enabled = clean(env.PORTAL_GOOGLE_SSO_ENABLED) === "1";
    return {
      provider,
      enabled,
      configured: enabled && Boolean(clientId && clientSecret && redirectUri),
      clientId,
      clientSecret,
      redirectUri,
      authorizationEndpoint: "https://accounts.google.com/o/oauth2/v2/auth",
      tokenEndpoint: "https://oauth2.googleapis.com/token",
      jwksUri: "https://www.googleapis.com/oauth2/v3/certs",
      tenant: "",
    };
  }
  const clientId = clean(env.MICROSOFT_OAUTH_CLIENT_ID);
  const clientSecret = clean(env.MICROSOFT_OAUTH_CLIENT_SECRET);
  const redirectUri = clean(env.MICROSOFT_PORTAL_OIDC_REDIRECT_URI);
  const tenantRaw = clean(env.MICROSOFT_OAUTH_TENANT_ID) || "organizations";
  const tenant = /^[A-Za-z0-9.-]+$/.test(tenantRaw) ? tenantRaw : "organizations";
  const enabled = clean(env.PORTAL_MICROSOFT_SSO_ENABLED) === "1";
  return {
    provider,
    enabled,
    configured: enabled && Boolean(clientId && clientSecret && redirectUri),
    clientId,
    clientSecret,
    redirectUri,
    authorizationEndpoint: "https://login.microsoftonline.com/" + tenant + "/oauth2/v2.0/authorize",
    tokenEndpoint: "https://login.microsoftonline.com/" + tenant + "/oauth2/v2.0/token",
    jwksUri: "https://login.microsoftonline.com/" + tenant + "/discovery/v2.0/keys",
    tenant,
  };
}

function b64url(buf: Buffer | string): string {
  return (Buffer.isBuffer(buf) ? buf : Buffer.from(buf, "utf8")).toString("base64url");
}

function stateSecret(): string {
  return process.env.SESSION_SECRET || resolveJwtSecret();
}

export interface SocialTx {
  p: SocialProvider;
  state: string;
  nonce: string;
  verifier: string;
  returnTo: string;
  exp: number;
}

export function sealSocialTx(tx: SocialTx): string {
  const body = b64url(JSON.stringify(tx));
  const mac = createHmac("sha256", stateSecret()).update("de.portal-social/v1." + body).digest("base64url");
  return body + "." + mac;
}

export function openSocialTx(sealed: unknown, provider: SocialProvider, nowMs = Date.now()): SocialTx | null {
  if (typeof sealed !== "string" || sealed.length > 4096) return null;
  const [body, mac] = sealed.split(".");
  if (!body || !mac) return null;
  const expected = createHmac("sha256", stateSecret()).update("de.portal-social/v1." + body).digest("base64url");
  const a = Buffer.from(mac);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const tx = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as SocialTx;
    if (tx.p !== provider) return null;
    if (typeof tx.exp !== "number" || tx.exp < nowMs) return null;
    if (![tx.state, tx.nonce, tx.verifier].every((v) => typeof v === "string" && v.length > 0)) return null;
    return { ...tx, returnTo: marketplaceReturnTo(tx.returnTo) };
  } catch {
    return null;
  }
}

export function socialTxCookieName(provider: SocialProvider): string {
  return "portal_" + provider + "_tx";
}

function cookieOpts() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
  };
}

export function setSocialTxCookie(res: Response, provider: SocialProvider, sealed: string): void {
  res.cookie(socialTxCookieName(provider), sealed, { ...cookieOpts(), maxAge: 10 * 60 * 1000 });
}

export function clearSocialTxCookie(res: Response, provider: SocialProvider): void {
  res.clearCookie(socialTxCookieName(provider), cookieOpts());
}

export function readSocialTxCookie(req: Request, provider: SocialProvider): string | undefined {
  const v = (req as Request & { cookies?: Record<string, unknown> }).cookies?.[socialTxCookieName(provider)];
  return typeof v === "string" && v.length > 0 ? v : undefined;
}

export function createSocialStart(provider: SocialProvider, returnTo: unknown, env: Env = process.env): { authorizeUrl: string; sealed: string } {
  const cfg = socialProviderConfig(provider, env);
  const state = b64url(randomBytes(32));
  const nonce = b64url(randomBytes(32));
  const verifier = b64url(randomBytes(32));
  const challenge = b64url(createHash("sha256").update(verifier).digest());
  const sealed = sealSocialTx({ p: provider, state, nonce, verifier, returnTo: marketplaceReturnTo(returnTo), exp: Date.now() + 10 * 60 * 1000 });
  const params = new URLSearchParams({
    response_type: "code",
    client_id: cfg.clientId,
    redirect_uri: cfg.redirectUri,
    scope: "openid email profile",
    state,
    nonce,
    code_challenge: challenge,
    code_challenge_method: "S256",
  });
  if (provider === "google") params.set("prompt", "select_account");
  else params.set("response_mode", "query");
  return { authorizeUrl: cfg.authorizationEndpoint + "?" + params.toString(), sealed };
}

export function safeEqualStr(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

type FetchLike = typeof fetch;

export async function exchangeSocialCode(
  provider: SocialProvider,
  opts: { code: string; verifier: string },
  fetchImpl: FetchLike = fetch,
  env: Env = process.env,
): Promise<{ idToken: string }> {
  const cfg = socialProviderConfig(provider, env);
  const body = new URLSearchParams({
    grant_type: "authorization_code",
    client_id: cfg.clientId,
    client_secret: cfg.clientSecret,
    redirect_uri: cfg.redirectUri,
    code: opts.code,
    code_verifier: opts.verifier,
  });
  const resp = await fetchImpl(cfg.tokenEndpoint, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" },
    body: body.toString(),
  });
  const json = (await resp.json().catch(() => ({}))) as Record<string, unknown>;
  if (!resp.ok || typeof json.id_token !== "string") {
    const code = typeof json.error === "string" ? json.error : String(resp.status);
    throw new Error(provider + " token exchange failed: " + code);
  }
  return { idToken: json.id_token };
}

const jwksCache = new Map<string, { keys: JsonWebKey[]; at: number }>();
const JWKS_TTL_MS = 60 * 60 * 1000;

async function getJwks(uri: string, fetchImpl: FetchLike, force = false): Promise<JsonWebKey[]> {
  const hit = jwksCache.get(uri);
  if (!force && hit && Date.now() - hit.at < JWKS_TTL_MS) return hit.keys;
  const resp = await fetchImpl(uri, { headers: { Accept: "application/json" } });
  const json = (await resp.json().catch(() => ({}))) as { keys?: JsonWebKey[] };
  if (!resp.ok || !Array.isArray(json.keys)) throw new Error("signing keys unavailable");
  jwksCache.set(uri, { keys: json.keys, at: Date.now() });
  return json.keys;
}

export interface SocialIdentity {
  email: string;
  subject: string;
}

const GUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Verifies signature (RS256), issuer, audience, expiry and nonce, then returns the vouched-for email. */
export async function verifySocialIdToken(
  provider: SocialProvider,
  idToken: string,
  expectedNonce: string,
  fetchImpl: FetchLike = fetch,
  env: Env = process.env,
  nowSec = Math.floor(Date.now() / 1000),
): Promise<SocialIdentity> {
  const cfg = socialProviderConfig(provider, env);
  const parts = idToken.split(".");
  if (parts.length !== 3) throw new Error("malformed id token");
  let header: Record<string, unknown>;
  let claims: Record<string, unknown>;
  try {
    header = JSON.parse(Buffer.from(parts[0], "base64url").toString("utf8"));
    claims = JSON.parse(Buffer.from(parts[1], "base64url").toString("utf8"));
  } catch {
    throw new Error("malformed id token");
  }
  if (header.alg !== "RS256") throw new Error("id token must be RS256");
  const pick = (keys: JsonWebKey[]) =>
    keys.filter((k) => (k as { kty?: string }).kty === "RSA" && (!(k as { kid?: string }).kid || !header.kid || (k as { kid?: string }).kid === header.kid));
  let candidates = pick(await getJwks(cfg.jwksUri, fetchImpl));
  if (candidates.length === 0) candidates = pick(await getJwks(cfg.jwksUri, fetchImpl, true));
  const signed = Buffer.from(parts[0] + "." + parts[1]);
  const signature = Buffer.from(parts[2], "base64url");
  const valid = candidates.some((jwk) => {
    try {
      return verifySignature("RSA-SHA256", signed, createPublicKey({ key: jwk, format: "jwk" }), signature);
    } catch {
      return false;
    }
  });
  if (!valid) throw new Error("id token signature invalid");

  const skew = 60;
  const iss = typeof claims.iss === "string" ? claims.iss : "";
  if (provider === "google") {
    if (iss !== "https://accounts.google.com" && iss !== "accounts.google.com") throw new Error("issuer mismatch");
  } else {
    const m = /^https:\/\/login\.microsoftonline\.com\/([0-9a-f-]{36})\/v2\.0$/i.exec(iss);
    if (!m) throw new Error("issuer mismatch");
    const tid = typeof claims.tid === "string" ? claims.tid : "";
    if (tid.toLowerCase() !== m[1].toLowerCase()) throw new Error("tenant mismatch");
    if (GUID.test(cfg.tenant) && cfg.tenant.toLowerCase() !== tid.toLowerCase()) throw new Error("tenant not allowed");
  }
  const aud = Array.isArray(claims.aud) ? claims.aud : [claims.aud];
  if (!aud.includes(cfg.clientId)) throw new Error("audience mismatch");
  if (typeof claims.exp !== "number" || claims.exp + skew < nowSec) throw new Error("id token expired");
  if (typeof claims.iat === "number" && claims.iat - skew > nowSec) throw new Error("id token issued in the future");
  if (typeof claims.nonce !== "string" || !safeEqualStr(claims.nonce, expectedNonce)) throw new Error("nonce mismatch");
  if (typeof claims.sub !== "string" || !claims.sub) throw new Error("no subject");

  let email = "";
  if (provider === "google") {
    if (claims.email_verified !== true && claims.email_verified !== "true") throw new Error("email not verified");
    email = typeof claims.email === "string" ? claims.email : "";
  } else {
    // Microsoft: prefer the email claim; fall back to an email-shaped preferred_username.
    const emailCandidates = [claims.email, claims.preferred_username].filter((v): v is string => typeof v === "string");
    email = emailCandidates.find((v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim())) ?? "";
  }
  email = email.trim().toLowerCase();
  if (!email) throw new Error("no email");
  return { email, subject: claims.sub };
}
