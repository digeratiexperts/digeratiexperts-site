import { createHmac } from "node:crypto";
import type { Express, Request, Response } from "express";
import { hubIdpConfig, hubIdpReady, HUB_IDP_SIGNED_OUT_PATH, type HubIdpConfig, type HubIdpProvider } from "./config";
import { createAuthTransaction, createOidcClient, HubIdpError, type FetchLike, type HubOidcClient } from "./oidc";
import { createMemoryHubSessionStore, SESSION_ABSOLUTE_MS, type HubPortalClaims, type HubSessionRecord, type HubSessionStore } from "./sessionStore";
import { b64url, b64urlDecode, randomToken, safeEqual } from "./signing";
import { portalCsrfGuard } from "../portalCsrfGuard";

const TX_MAX_AGE_MS = 10 * 60 * 1000;
/** Refresh when the access token has less than a minute left. */
const REFRESH_LEEWAY_MS = 60 * 1000;
const DEFAULT_RETURN_TO = "/portal/dashboard";

export interface HubIdpSiteUser {
  id: string;
  email: string;
}

export interface HubIdpDeps {
  config: HubIdpConfig;
  ready: boolean;
  oidc: HubOidcClient;
  store: HubSessionStore;
  /** The site account the Hub identity signs in as; the Hub only signs in imported users. */
  findSiteUserByEmail: (email: string) => HubIdpSiteUser | null;
  /** Clear the older JWT cookies so they cannot shadow the Hub session. */
  clearLegacySession: (res: Response) => void;
  logEvent: (event: string, req: Request, details: Record<string, unknown>) => void;
  now: () => number;
}

export type HubSessionResolution =
  | { status: "none" }
  | { status: "ended" }
  | { status: "unavailable" }
  | { status: "ok"; sessionId: string; record: HubSessionRecord; siteUser: HubIdpSiteUser };

export function hubSessionCookieName(config: HubIdpConfig): string {
  return config.secureCookies ? "__Host-de_portal" : "de_portal";
}

export function hubTxCookieName(config: HubIdpConfig): string {
  return config.secureCookies ? "__Host-de_portal_tx" : "de_portal_tx";
}

function cookieOptions(config: HubIdpConfig, maxAge: number) {
  // __Host- rules: Secure, Path=/, no Domain.
  return { httpOnly: true, secure: config.secureCookies, sameSite: "lax" as const, path: "/", maxAge };
}

function txKey(config: HubIdpConfig): Buffer {
  return createHmac("sha256", config.clientSecret).update("de.portal-idp.site-tx/v1").digest();
}

interface TxPayload {
  state: string;
  nonce: string;
  verifier: string;
  returnTo: string;
  exp: number;
}

export function sealTx(config: HubIdpConfig, payload: TxPayload): string {
  const body = b64url(Buffer.from(JSON.stringify(payload)));
  const mac = b64url(createHmac("sha256", txKey(config)).update(body).digest());
  return `${body}.${mac}`;
}

export function openTx(config: HubIdpConfig, sealed: unknown, nowMs: number): TxPayload | null {
  if (typeof sealed !== "string" || sealed.length > 2048) return null;
  const [body, mac] = sealed.split(".");
  if (!body || !mac) return null;
  const expected = b64url(createHmac("sha256", txKey(config)).update(body).digest());
  if (!safeEqual(mac, expected)) return null;
  try {
    const payload = JSON.parse(b64urlDecode(body).toString("utf8")) as TxPayload;
    if (typeof payload.exp !== "number" || payload.exp < nowMs) return null;
    return payload;
  } catch {
    return null;
  }
}

/** Only same-site relative paths; never `//host` or a scheme. */
export function safeReturnTo(value: unknown): string {
  if (typeof value !== "string" || value.length > 500) return DEFAULT_RETURN_TO;
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return DEFAULT_RETURN_TO;
  if (/[\r\n]/.test(value)) return DEFAULT_RETURN_TO;
  return value;
}

function loginError(res: Response, code: string, message: string) {
  const params = new URLSearchParams({ error: code, message });
  return res.redirect(302, `/portal/login?${params.toString()}`);
}

export function portalClaims(claims: Record<string, any>): HubPortalClaims {
  return {
    portalClientId: typeof claims.de_portal_client_id === "string" ? claims.de_portal_client_id : null,
    hubAccountId:
      typeof claims.de_hub_account_id === "string" || typeof claims.de_hub_account_id === "number" ? claims.de_hub_account_id : null,
    roles: Array.isArray(claims.de_roles) ? claims.de_roles.filter((r: unknown) => typeof r === "string") : [],
    billingAccess: claims.de_billing_access === true,
  };
}

function isProvider(value: unknown, config: HubIdpConfig): value is HubIdpProvider {
  return typeof value === "string" && (config.providers as string[]).includes(value);
}

export function createHubIdp(deps: HubIdpDeps) {
  const { config } = deps;
  const refreshing = new Map<string, Promise<HubSessionResolution>>();

  function readSessionId(req: Request): string | null {
    const value = (req as Request & { cookies?: Record<string, unknown> }).cookies?.[hubSessionCookieName(config)];
    return typeof value === "string" && /^[A-Za-z0-9_-]{43,128}$/.test(value) ? value : null;
  }

  function clearSessionCookie(res: Response) {
    res.clearCookie(hubSessionCookieName(config), { ...cookieOptions(config, 0), maxAge: undefined });
  }

  async function refreshSession(sessionId: string, record: HubSessionRecord, siteUser: HubIdpSiteUser): Promise<HubSessionResolution> {
    if (!record.refreshToken) {
      await deps.store.delete(sessionId);
      return { status: "ended" };
    }
    let result: Awaited<ReturnType<HubOidcClient["refresh"]>>;
    try {
      result = await deps.oidc.refresh(record.refreshToken);
    } catch {
      // Hub unreachable: keep the session while the current access token still works.
      return record.accessExpiresAt > deps.now() ? { status: "ok", sessionId, record, siteUser } : { status: "unavailable" };
    }
    if (!result.ok) {
      if (result.error === "invalid_grant") {
        await deps.store.delete(sessionId);
        return { status: "ended" };
      }
      return record.accessExpiresAt > deps.now() ? { status: "ok", sessionId, record, siteUser } : { status: "unavailable" };
    }
    const tokens = result.tokens;
    const patch: Partial<HubSessionRecord> = {
      accessToken: tokens.access_token,
      accessExpiresAt: deps.now() + Math.max(30, Number(tokens.expires_in) || 600) * 1000,
      // Refresh tokens are single use: persist the rotated one before the new access token is used.
      refreshToken: tokens.refresh_token ?? null,
      ...(tokens.id_token ? { idToken: tokens.id_token } : {}),
    };
    await deps.store.update(sessionId, patch);
    return { status: "ok", sessionId, record: { ...record, ...patch }, siteUser };
  }

  /** Used by the portal auth middleware. Never throws. */
  async function resolveSession(req: Request, res: Response): Promise<HubSessionResolution> {
    if (!deps.ready) return { status: "none" };
    const sessionId = readSessionId(req);
    if (!sessionId) return { status: "none" };
    try {
      const record = await deps.store.get(sessionId);
      const siteUser = record ? deps.findSiteUserByEmail(record.email) : null;
      if (!record || !siteUser) {
        if (record) await deps.store.delete(sessionId);
        clearSessionCookie(res);
        return { status: "ended" };
      }
      if (record.accessExpiresAt - deps.now() > REFRESH_LEEWAY_MS) return { status: "ok", sessionId, record, siteUser };
      let pending = refreshing.get(sessionId);
      if (!pending) {
        pending = refreshSession(sessionId, record, siteUser).finally(() => refreshing.delete(sessionId));
        refreshing.set(sessionId, pending);
      }
      const resolved = await pending;
      if (resolved.status === "ended") clearSessionCookie(res);
      return resolved;
    } catch {
      return { status: "unavailable" };
    }
  }

  function register(app: Express) {
    app.get("/api/portal/auth/hub/status", (_req, res) => {
      res.set("Cache-Control", "no-store");
      res.json({ enabled: deps.ready, providers: deps.ready ? config.providers : [] });
    });

    app.get("/api/portal/auth/login", async (req: Request, res: Response) => {
      if (!deps.ready) return res.status(404).json({ error: "not_found" });
      const provider = isProvider(req.query.provider, config) ? req.query.provider : undefined;
      const rawHint = typeof req.query.login_hint === "string" ? req.query.login_hint.trim() : "";
      const loginHint = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,63}$/.test(rawHint) ? rawHint : undefined;
      const tx = createAuthTransaction();
      try {
        const url = await deps.oidc.authorizeUrl(tx, { provider, loginHint });
        const payload: TxPayload = {
          state: tx.state,
          nonce: tx.nonce,
          verifier: tx.verifier,
          returnTo: safeReturnTo(req.query.returnTo),
          exp: deps.now() + TX_MAX_AGE_MS,
        };
        res.cookie(hubTxCookieName(config), sealTx(config, payload), cookieOptions(config, TX_MAX_AGE_MS));
        res.set("Cache-Control", "no-store");
        return res.redirect(302, url);
      } catch {
        return loginError(res, "hub_unavailable", "Sign-in is temporarily unavailable. Please try again shortly.");
      }
    });

    app.get("/api/portal/auth/callback", async (req: Request, res: Response) => {
      if (!deps.ready) return res.status(404).json({ error: "not_found" });
      res.set("Cache-Control", "no-store");
      const cookies = (req as Request & { cookies?: Record<string, unknown> }).cookies ?? {};
      const tx = openTx(config, cookies[hubTxCookieName(config)], deps.now());
      res.clearCookie(hubTxCookieName(config), { ...cookieOptions(config, 0), maxAge: undefined });

      if (typeof req.query.error === "string") {
        deps.logEvent("PORTAL_HUB_SIGNIN_REFUSED", req, { error: req.query.error.slice(0, 60) });
        return loginError(res, "signin_cancelled", "Sign-in was cancelled or not allowed. Please try again.");
      }
      const state = typeof req.query.state === "string" ? req.query.state : "";
      const code = typeof req.query.code === "string" ? req.query.code : "";
      if (!tx || !state || !code || !safeEqual(state, tx.state)) {
        return loginError(res, "signin_expired", "That sign-in link expired. Please sign in again.");
      }
      // RFC 9207: when the Hub names itself, it must be our issuer.
      if (typeof req.query.iss === "string" && req.query.iss !== config.issuer) {
        return loginError(res, "signin_failed", "Sign-in could not be verified. Please try again.");
      }

      try {
        const exchanged = await deps.oidc.exchangeCode(code, tx.verifier);
        if (!exchanged.ok || !exchanged.tokens.id_token) {
          deps.logEvent("PORTAL_HUB_SIGNIN_FAILED", req, { stage: "token", error: exchanged.ok ? "no_id_token" : exchanged.error });
          return loginError(res, "signin_failed", "Sign-in could not be completed. Please try again.");
        }
        const claims = await deps.oidc.verifyIdToken(exchanged.tokens.id_token, { nonce: tx.nonce });
        const email = typeof claims.email === "string" ? claims.email.trim().toLowerCase() : "";
        const siteUser = email ? deps.findSiteUserByEmail(email) : null;
        if (!siteUser) {
          deps.logEvent("PORTAL_HUB_SIGNIN_FAILED", req, { stage: "account", subject: claims.sub });
          return loginError(res, "no_portal_account", "That account isn't set up for the client portal yet. Contact Digerati Experts support.");
        }
        const now = deps.now();
        const sessionId = await deps.store.create({
          subject: claims.sub,
          email,
          claims: portalClaims(claims),
          idToken: exchanged.tokens.id_token,
          accessToken: exchanged.tokens.access_token,
          accessExpiresAt: now + Math.max(30, Number(exchanged.tokens.expires_in) || 600) * 1000,
          refreshToken: exchanged.tokens.refresh_token ?? null,
          createdAt: now,
          lastSeenAt: now,
        });
        deps.clearLegacySession(res);
        res.cookie(hubSessionCookieName(config), sessionId, cookieOptions(config, SESSION_ABSOLUTE_MS));
        deps.logEvent("PORTAL_USER_LOGIN", req, { userId: siteUser.id, method: "hub_idp", amr: claims.amr ?? null });
        return res.redirect(302, tx.returnTo);
      } catch (error) {
        const reason = error instanceof HubIdpError ? error.code : "unexpected";
        deps.logEvent("PORTAL_HUB_SIGNIN_FAILED", req, { stage: "verify", error: reason });
        return loginError(res, "signin_failed", "Sign-in could not be verified. Please try again.");
      }
    });

    app.post("/api/portal/auth/logout", portalCsrfGuard, async (req: Request, res: Response) => {
      if (!deps.ready) return res.status(404).json({ error: "not_found" });
      res.set("Cache-Control", "no-store");
      const sessionId = readSessionId(req);
      const record = sessionId ? await deps.store.get(sessionId).catch(() => null) : null;
      if (sessionId) await deps.store.delete(sessionId).catch(() => undefined);
      clearSessionCookie(res);
      deps.clearLegacySession(res);
      if (!record) return res.json({ redirectTo: HUB_IDP_SIGNED_OUT_PATH });
      if (record.refreshToken) void deps.oidc.revoke(record.refreshToken).catch(() => undefined);
      deps.logEvent("PORTAL_USER_LOGOUT", req, { method: "hub_idp" });
      return res.json({ redirectTo: await deps.oidc.endSessionUrl(record.idToken, randomToken(16)) });
    });

    /** Read-only invoices from the Hub's synced copy; needs a Hub session, invoices:read, and a hubAccountId. */
    app.get("/api/portal/hub/invoices", async (req: Request, res: Response) => {
      if (!deps.ready) return res.status(404).json({ error: "not_found" });
      res.set("Cache-Control", "no-store");
      const session = await resolveSession(req, res);
      if (session.status === "unavailable") return res.status(503).json({ code: "hub_unavailable" });
      if (session.status !== "ok") return res.status(401).json({ code: "signin_required" });
      const hubAccountId = session.record.claims.hubAccountId;
      if (hubAccountId == null || hubAccountId === "") {
        return res.json({ accountId: null, readOnly: true, invoices: [], code: "no_hub_account" });
      }
      try {
        const { status, body } = await deps.oidc.invoices(session.record.accessToken, hubAccountId);
        if (status === 200 && body && Array.isArray(body.invoices)) {
          return res.json({
            accountId: body.accountId ?? null,
            readOnly: true,
            invoices: body.invoices.map((inv: any) => ({
              invoiceNumber: String(inv.invoiceNumber ?? ""),
              status: String(inv.status ?? ""),
              invoiceDate: inv.invoiceDate ?? null,
              dueDate: inv.dueDate ?? null,
              currencyCode: inv.currencyCode ?? null,
              total: inv.total ?? null,
              balance: inv.balance ?? null,
            })),
          });
        }
        if (status === 401) return res.status(401).json({ code: "signin_required" });
        if (status === 403) return res.status(403).json({ code: typeof body?.error === "string" ? body.error : "access_denied" });
        return res.status(502).json({ code: "hub_error" });
      } catch {
        return res.status(503).json({ code: "hub_unavailable" });
      }
    });
  }

  return { register, resolveSession, readSessionId };
}

export type HubIdp = ReturnType<typeof createHubIdp>;

let configured: HubIdp | null = null;

/** Build the process-wide instance from env; called once while routes register. */
export function configureHubIdp(site: Pick<HubIdpDeps, "findSiteUserByEmail" | "clearLegacySession" | "logEvent">, fetchImpl: FetchLike = fetch): HubIdp {
  const config = hubIdpConfig();
  configured = createHubIdp({
    config,
    ready: hubIdpReady(config),
    oidc: createOidcClient(config, fetchImpl),
    store: createMemoryHubSessionStore({ newId: () => randomToken(32) }),
    now: Date.now,
    ...site,
  });
  return configured;
}

/** The configured instance, or null before routes register (tests, scripts). */
export function getHubIdp(): HubIdp | null {
  return configured;
}
