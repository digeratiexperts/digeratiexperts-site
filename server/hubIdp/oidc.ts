import { createPublicKey, verify as verifySignature, type JsonWebKey } from "node:crypto";
import type { HubIdpConfig, HubIdpProvider } from "./config";
import { HUB_IDP_SCOPES } from "./config";
import { b64urlDecode, randomToken, safeEqual, sha256b64url } from "./signing";

export type FetchLike = (url: string, init?: RequestInit) => Promise<Response>;

export interface HubDiscovery {
  issuer: string;
  authorization_endpoint: string;
  token_endpoint: string;
  jwks_uri: string;
  end_session_endpoint?: string;
  revocation_endpoint?: string;
  userinfo_endpoint?: string;
}

export interface AuthTransaction {
  state: string;
  nonce: string;
  verifier: string;
  challenge: string;
}

export class HubIdpError extends Error {
  constructor(
    public readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = "HubIdpError";
  }
}

const DISCOVERY_TTL_MS = 60 * 60 * 1000;
const JWKS_TTL_MS = 10 * 60 * 1000;
const FETCH_TIMEOUT_MS = 8000;

/** state and nonce: 32 random bytes; PKCE verifier: 64 chars (43–128 allowed). */
export function createAuthTransaction(): AuthTransaction {
  const verifier = randomToken(48);
  return { state: randomToken(32), nonce: randomToken(32), verifier, challenge: sha256b64url(verifier) };
}

async function fetchJson(fetchImpl: FetchLike, url: string, init: RequestInit = {}): Promise<{ status: number; body: any }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const res = await fetchImpl(url, { ...init, signal: controller.signal });
    const text = await res.text();
    let body: any = null;
    try {
      body = text ? JSON.parse(text) : null;
    } catch {
      body = null;
    }
    return { status: res.status, body };
  } catch {
    throw new HubIdpError("hub_unreachable", "The Hub sign-in service could not be reached.");
  } finally {
    clearTimeout(timer);
  }
}

export function createOidcClient(config: HubIdpConfig, fetchImpl: FetchLike = fetch) {
  let discovery: { value: HubDiscovery; at: number } | null = null;
  let jwks: { keys: JsonWebKey[]; at: number } | null = null;

  async function getDiscovery(now = Date.now()): Promise<HubDiscovery> {
    if (discovery && now - discovery.at < DISCOVERY_TTL_MS) return discovery.value;
    const { status, body } = await fetchJson(fetchImpl, `${config.issuer}/.well-known/openid-configuration`);
    if (status !== 200 || !body) throw new HubIdpError("discovery_failed", "The Hub discovery document is unavailable.");
    if (body.issuer !== config.issuer) throw new HubIdpError("issuer_mismatch", "The Hub discovery issuer does not match.");
    for (const key of ["authorization_endpoint", "token_endpoint", "jwks_uri"]) {
      if (typeof body[key] !== "string" || !body[key]) throw new HubIdpError("discovery_failed", `Discovery is missing ${key}.`);
    }
    discovery = { value: body as HubDiscovery, at: now };
    return discovery.value;
  }

  async function getKeys(forceRefresh = false, now = Date.now()): Promise<JsonWebKey[]> {
    if (!forceRefresh && jwks && now - jwks.at < JWKS_TTL_MS) return jwks.keys;
    const { jwks_uri } = await getDiscovery(now);
    const { status, body } = await fetchJson(fetchImpl, jwks_uri);
    if (status !== 200 || !Array.isArray(body?.keys)) throw new HubIdpError("jwks_failed", "The Hub signing keys are unavailable.");
    jwks = { keys: body.keys, at: now };
    return jwks.keys;
  }

  async function verifyIdToken(idToken: string, expected: { nonce?: string; nowSec?: number }): Promise<Record<string, any>> {
    const parts = idToken.split(".");
    if (parts.length !== 3) throw new HubIdpError("invalid_id_token", "Malformed ID token.");
    let header: any;
    let claims: any;
    try {
      header = JSON.parse(b64urlDecode(parts[0]).toString("utf8"));
      claims = JSON.parse(b64urlDecode(parts[1]).toString("utf8"));
    } catch {
      throw new HubIdpError("invalid_id_token", "Malformed ID token.");
    }
    if (header?.alg !== "ES256") throw new HubIdpError("invalid_id_token", "ID token must be ES256.");

    const pick = (keys: JsonWebKey[]) =>
      keys.filter((k: any) => k.kty === "EC" && k.crv === "P-256" && (!k.use || k.use === "sig") && (!header.kid || k.kid === header.kid));
    let candidates = pick(await getKeys());
    if (candidates.length === 0 && header.kid) candidates = pick(await getKeys(true));
    if (candidates.length === 0) throw new HubIdpError("invalid_id_token", "No Hub key matches the ID token.");

    const signed = Buffer.from(`${parts[0]}.${parts[1]}`);
    const signature = b64urlDecode(parts[2]);
    const valid = candidates.some((jwk) => {
      try {
        const key = createPublicKey({ key: jwk, format: "jwk" });
        return verifySignature("sha256", signed, { key, dsaEncoding: "ieee-p1363" }, signature);
      } catch {
        return false;
      }
    });
    if (!valid) throw new HubIdpError("invalid_id_token", "ID token signature is invalid.");

    const now = expected.nowSec ?? Math.floor(Date.now() / 1000);
    const skew = 60;
    if (claims.iss !== config.issuer) throw new HubIdpError("invalid_id_token", "ID token issuer mismatch.");
    const aud = Array.isArray(claims.aud) ? claims.aud : [claims.aud];
    if (!aud.includes(config.clientId)) throw new HubIdpError("invalid_id_token", "ID token audience mismatch.");
    if (aud.length > 1 && claims.azp !== config.clientId) throw new HubIdpError("invalid_id_token", "ID token azp mismatch.");
    if (typeof claims.exp !== "number" || claims.exp + skew < now) throw new HubIdpError("invalid_id_token", "ID token expired.");
    if (typeof claims.iat === "number" && claims.iat - skew > now) throw new HubIdpError("invalid_id_token", "ID token issued in the future.");
    if (expected.nonce !== undefined && (typeof claims.nonce !== "string" || !safeEqual(claims.nonce, expected.nonce))) {
      throw new HubIdpError("invalid_id_token", "ID token nonce mismatch.");
    }
    if (typeof claims.sub !== "string" || !claims.sub) throw new HubIdpError("invalid_id_token", "ID token has no subject.");
    return claims;
  }

  function basicAuth(): string {
    const id = encodeURIComponent(config.clientId);
    const secret = encodeURIComponent(config.clientSecret);
    return `Basic ${Buffer.from(`${id}:${secret}`).toString("base64")}`;
  }

  async function tokenRequest(params: Record<string, string>): Promise<
    { ok: true; tokens: { access_token: string; id_token?: string; refresh_token?: string; expires_in?: number } } | { ok: false; error: string }
  > {
    const { token_endpoint } = await getDiscovery();
    const { status, body } = await fetchJson(fetchImpl, token_endpoint, {
      method: "POST",
      headers: { Authorization: basicAuth(), "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" },
      body: new URLSearchParams(params).toString(),
    });
    if (status === 200 && typeof body?.access_token === "string") return { ok: true, tokens: body };
    return { ok: false, error: typeof body?.error === "string" ? body.error : `http_${status}` };
  }

  return {
    getDiscovery,
    verifyIdToken,

    async authorizeUrl(tx: AuthTransaction, options: { provider?: HubIdpProvider; loginHint?: string } = {}): Promise<string> {
      const { authorization_endpoint } = await getDiscovery();
      const url = new URL(authorization_endpoint);
      const params: Record<string, string> = {
        response_type: "code",
        client_id: config.clientId,
        redirect_uri: config.redirectUri,
        scope: HUB_IDP_SCOPES,
        state: tx.state,
        nonce: tx.nonce,
        code_challenge: tx.challenge,
        code_challenge_method: "S256",
      };
      // Upstream preference for the Hub's sign-in page. The Hub decides what is
      // actually offered; an unknown hint just shows its normal page.
      if (options.provider) params.idp_hint = options.provider === "sso" ? "oidc" : options.provider === "microsoft" ? "entra" : "google";
      if (options.loginHint) params.login_hint = options.loginHint;
      for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value);
      return url.toString();
    },

    exchangeCode(code: string, verifier: string) {
      return tokenRequest({ grant_type: "authorization_code", code, redirect_uri: config.redirectUri, code_verifier: verifier });
    },

    refresh(refreshToken: string) {
      return tokenRequest({ grant_type: "refresh_token", refresh_token: refreshToken });
    },

    async revoke(refreshToken: string): Promise<void> {
      const disco = await getDiscovery();
      const endpoint = disco.revocation_endpoint || `${config.issuer}/revoke`;
      await fetchJson(fetchImpl, endpoint, {
        method: "POST",
        headers: { Authorization: basicAuth(), "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ token: refreshToken, token_type_hint: "refresh_token" }).toString(),
      }).catch(() => undefined);
    },

    async endSessionUrl(idToken: string, state: string): Promise<string> {
      let endpoint = `${config.issuer}/end-session`;
      try {
        endpoint = (await getDiscovery()).end_session_endpoint || endpoint;
      } catch {
        /* fall back to the contract path */
      }
      const url = new URL(endpoint);
      url.searchParams.set("id_token_hint", idToken);
      url.searchParams.set("post_logout_redirect_uri", config.postLogoutRedirectUri);
      url.searchParams.set("state", state);
      return url.toString();
    },

    async invoices(accessToken: string, hubAccountId: string | number): Promise<{ status: number; body: any }> {
      const url = new URL(`${config.issuer.replace(/\/+$/, "")}/invoices`);
      url.searchParams.set("hubAccountId", String(hubAccountId));
      return fetchJson(fetchImpl, url.toString(), {
        headers: { Authorization: `Bearer ${accessToken}`, Accept: "application/json" },
      });
    },
  };
}

export type HubOidcClient = ReturnType<typeof createOidcClient>;
