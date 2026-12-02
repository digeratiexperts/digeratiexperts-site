import type { NextFunction, Request, Response } from "express";
import { COMPANY } from "../shared/companyContact";
import { marketingRedirectFor } from "./marketingRedirects";
import { routeMetaFor } from "./routeMeta";
import { normalizeSpaPath } from "./spaKnownPaths";
import { PORTAL_AUTH_COOKIE } from "./warehouseAccess";
import { STORE_PREVIEW_COOKIE } from "./warehouseRoutes";

const PORTAL_HOST = "portal.digeratiexperts.com";
const NOINDEX = "noindex, nofollow";

function onPortalHost(req: Request): boolean {
  // Consume the Host forwarded to the origin, never a caller-supplied X-Forwarded-Host.
  return req.headers.host?.split(":")[0].toLowerCase().replace(/\.$/, "") === PORTAL_HOST;
}

export function markPortalResponses(req: Request, res: Response, next: NextFunction) {
  if (!onPortalHost(req)) return next();
  res.set("X-Robots-Tag", NOINDEX);
  if (req.method !== "GET" && req.method !== "HEAD") return next();

  if (req.path === "/robots.txt") {
    return res.type("text/plain").send("User-agent: *\nAllow: /\n");
  }
  if (req.path === "/sitemap.xml") {
    return res.redirect(301, COMPANY.website + "/sitemap.xml");
  }
  next();
}

export function redirectPortalMarketing(req: Request, res: Response, next: NextFunction) {
  if (!onPortalHost(req)) return next();
  // The Warehouse gate removes these headers when serving the public Store on the apex.
  // Let staff routing run first, then restore portal-only indexing policy on its fallthrough.
  res.set("X-Robots-Tag", NOINDEX);
  if (req.method !== "GET" && req.method !== "HEAD") return next();

  const path = normalizeSpaPath(req.path);
  if (path === "/store" || path.startsWith("/store/")) {
    // The same URL has session-dependent buyer previews and warehouse views.
    res.set("Cache-Control", "private, no-store");
    if (req.headers.authorization || req.cookies?.[PORTAL_AUTH_COOKIE] || req.cookies?.[STORE_PREVIEW_COOKIE]) {
      return next();
    }
    if (path !== "/store" && !/^\/store\/solutions\/[a-z0-9-]+$/.test(path)) return next();
  }

  // The snapshot names the public marketing canonicals, including the home page.
  const canonical = marketingRedirectFor(path) ?? routeMetaFor(path)?.canonical;
  if (!canonical?.startsWith("/") || canonical.startsWith("//")) return next();

  const queryStart = req.originalUrl.indexOf("?");
  const query = queryStart < 0 ? "" : req.originalUrl.slice(queryStart);
  // Preserve campaign attribution. Keep private or unrecognized query parameters on the
  // portal, including auth returns, ticket links, Store workflow state and legacy searches.
  const params = new URLSearchParams(query);
  for (const key of params.keys()) {
    if (!/^(?:utm_(?:source|medium|campaign|term|content|id)|gclid|msclkid|fbclid)$/i.test(key)) return next();
  }
  return res.redirect(301, COMPANY.website + canonical + query);
}
