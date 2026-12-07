import type { NextFunction, Request, Response } from "express";

/**
 * Cross-site request forgery guard for the browser session.
 *
 * The portal session lives only in HttpOnly cookies. SameSite=Lax already keeps
 * those cookies off cross-site POSTs in current browsers; this guard adds the
 * standard-header check on top of it, so a state-changing request that rides on
 * the cookie must come from one of our own origins.
 *
 * Rules, for POST/PUT/PATCH/DELETE under /api:
 *  - A request with an Authorization header is a non-browser client (scripts,
 *    tests, server-to-server) and is not cookie-authenticated; it passes.
 *  - Sec-Fetch-Site: cross-site is refused when the session cookie is present.
 *  - When Origin (or, failing that, Referer) is present, its host must be the
 *    request host, a configured trusted origin, or (in production) a host under
 *    the cookie domain. A foreign origin is refused when the session cookie is
 *    present, and always for /api/portal/* (sign-in, sign-up and reset included).
 *  - Browsers always send Origin on unsafe cross-origin requests, so a request
 *    with neither header is a non-browser client and passes.
 */

export const SESSION_COOKIE_NAMES = ["portalAuth", "__Host-de_portal", "de_portal"] as const;

const UNSAFE_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);
const EXEMPT_PREFIXES = ["/api/webhooks/", "/api/csp"];

export interface PortalCsrfOptions {
  /** Comma-separated extra origins, e.g. "https://portal.example.com". */
  trustedOrigins?: string;
  /** Registrable domain whose subdomains share the session cookie in production. */
  cookieDomain?: string | null;
  production?: boolean;
}

function headerValue(value: unknown, max: number): string {
  const raw = Array.isArray(value) ? value[0] : value;
  return typeof raw === "string" ? raw.trim().slice(0, max) : "";
}

function requestHosts(req: Request): Set<string> {
  const hosts = new Set<string>();
  const host = headerValue(req.headers.host, 200).toLowerCase();
  if (host) hosts.add(host);
  const forwarded = headerValue(req.headers["x-forwarded-host"], 200).split(",")[0]?.trim().toLowerCase();
  if (forwarded) hosts.add(forwarded);
  return hosts;
}

function hostOf(url: string): string | null {
  if (!url || url === "null") return null;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return null;
    return parsed.host.toLowerCase();
  } catch {
    return null;
  }
}

function trustedHosts(options: PortalCsrfOptions): Set<string> {
  const hosts = new Set<string>();
  for (const item of (options.trustedOrigins ?? "").split(",")) {
    const host = hostOf(item.trim());
    if (host) hosts.add(host);
  }
  return hosts;
}

export function hasSessionCookie(req: Request): boolean {
  const cookies = (req as Request & { cookies?: Record<string, unknown> }).cookies ?? {};
  return SESSION_COOKIE_NAMES.some((name) => typeof cookies[name] === "string" && cookies[name] !== "");
}

export function isTrustedOriginHost(req: Request, host: string, options: PortalCsrfOptions): boolean {
  if (requestHosts(req).has(host)) return true;
  if (trustedHosts(options).has(host)) return true;
  const domain = (options.cookieDomain ?? "").replace(/^\./, "").toLowerCase();
  if (options.production && domain) {
    const bare = host.split(":")[0];
    if (bare === domain || bare.endsWith(`.${domain}`)) return true;
  }
  return false;
}

function refuse(res: Response, reason: string) {
  return res.status(403).json({ code: "CSRF_FORBIDDEN", error: reason });
}

export function createPortalCsrfGuard(options: PortalCsrfOptions = {}) {
  return function portalCsrfGuard(req: Request, res: Response, next: NextFunction) {
    if (!UNSAFE_METHODS.has(req.method.toUpperCase())) return next();
    const path = req.originalUrl.split("?")[0] || req.path;
    if (!path.startsWith("/api/")) return next();
    if (EXEMPT_PREFIXES.some((prefix) => path.startsWith(prefix))) return next();
    if (headerValue(req.headers.authorization, 20)) return next();

    const cookieSession = hasSessionCookie(req);
    const portalPath = path.startsWith("/api/portal/");
    if (!cookieSession && !portalPath) return next();

    if (cookieSession && headerValue(req.headers["sec-fetch-site"], 40).toLowerCase() === "cross-site") {
      return refuse(res, "Cross-site request rejected.");
    }

    const origin = headerValue(req.headers.origin, 300);
    const referer = origin ? "" : headerValue(req.headers.referer, 500);
    const presented = origin || referer;
    if (!presented) return next();

    const host = hostOf(presented);
    if (!host || !isTrustedOriginHost(req, host, options)) {
      return refuse(res, origin ? "Cross-origin request rejected." : "Cross-origin referer rejected.");
    }
    return next();
  };
}

let defaultGuard: ReturnType<typeof createPortalCsrfGuard> | null = null;

/** The app-wide guard; reads its settings from env on first use. */
export function portalCsrfGuard(req: Request, res: Response, next: NextFunction) {
  defaultGuard ??= createPortalCsrfGuard({
    trustedOrigins: process.env.PORTAL_CSRF_TRUSTED_ORIGINS,
    cookieDomain: ".digeratiexperts.com",
    production: process.env.NODE_ENV === "production",
  });
  return defaultGuard(req, res, next);
}
