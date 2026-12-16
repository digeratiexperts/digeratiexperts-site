import express from "express";
import cookieParser from "cookie-parser";
import { describe, expect, it } from "vitest";
import { createPortalCsrfGuard } from "./portalCsrfGuard";

function app(production = false) {
  const a = express();
  a.use(cookieParser());
  const guard = createPortalCsrfGuard({ production, cookieDomain: ".digeratiexperts.com", trustedOrigins: "https://trusted.example" });
  a.use(function csrfProtection(req: express.Request, res: express.Response, next: express.NextFunction) {
    return guard(req, res, next);
  });
  a.all("*", (_req, res) => res.json({ ok: true }));
  return a;
}

async function call(a: express.Express, method: string, path: string, headers: Record<string, string> = {}) {
  const server = a.listen(0);
  try {
    const port = (server.address() as { port: number }).port;
    const res = await fetch(`http://127.0.0.1:${port}${path}`, { method, headers });
    return { status: res.status, body: await res.json() };
  } finally {
    server.close();
  }
}

const cookie = { cookie: "portalAuth=abc" };

describe("portalCsrfGuard", () => {
  it("lets safe methods through even cross-origin", async () => {
    const r = await call(app(), "GET", "/api/portal/me", { ...cookie, origin: "https://evil.example" });
    expect(r.status).toBe(200);
  });

  it("refuses a cookie-authenticated write from a foreign origin", async () => {
    const r = await call(app(), "POST", "/api/portal/tickets", { ...cookie, origin: "https://evil.example" });
    expect(r.status).toBe(403);
    expect(r.body.code).toBe("CSRF_FORBIDDEN");
  });

  it("refuses a cookie-authenticated write outside /api/portal from a foreign origin", async () => {
    const r = await call(app(), "DELETE", "/api/store/cart/1", { ...cookie, origin: "https://evil.example" });
    expect(r.status).toBe(403);
  });

  it("refuses a foreign referer when no origin is sent", async () => {
    const r = await call(app(), "PATCH", "/api/portal/profile", { ...cookie, referer: "https://evil.example/page" });
    expect(r.status).toBe(403);
  });

  it("refuses Sec-Fetch-Site cross-site with the session cookie", async () => {
    const r = await call(app(), "POST", "/api/portal/profile", { ...cookie, "sec-fetch-site": "cross-site" });
    expect(r.status).toBe(403);
  });

  it("refuses a foreign origin on portal sign-in even without a session", async () => {
    const r = await call(app(), "POST", "/api/portal/login", { origin: "https://evil.example" });
    expect(r.status).toBe(403);
  });

  it("refuses an opaque null origin", async () => {
    const r = await call(app(), "POST", "/api/portal/profile", { ...cookie, origin: "null" });
    expect(r.status).toBe(403);
  });

  it("allows a same-origin write", async () => {
    const a = app();
    const server = a.listen(0);
    try {
      const port = (server.address() as { port: number }).port;
      const res = await fetch(`http://127.0.0.1:${port}/api/portal/profile`, {
        method: "POST",
        headers: { ...cookie, origin: `http://127.0.0.1:${port}` },
      });
      expect(res.status).toBe(200);
    } finally {
      server.close();
    }
  });

  it("allows configured trusted origins", async () => {
    const r = await call(app(), "POST", "/api/portal/profile", { ...cookie, origin: "https://trusted.example" });
    expect(r.status).toBe(200);
  });

  it("allows sibling hosts under the cookie domain only in production", async () => {
    const headers = { ...cookie, origin: "https://portal.digeratiexperts.com" };
    expect((await call(app(false), "POST", "/api/portal/profile", headers)).status).toBe(403);
    expect((await call(app(true), "POST", "/api/portal/profile", headers)).status).toBe(200);
    const lookalike = { ...cookie, origin: "https://digeratiexperts.com.evil.example" };
    expect((await call(app(true), "POST", "/api/portal/profile", lookalike)).status).toBe(403);
  });

  it("passes non-browser clients: bearer auth, or no origin headers at all", async () => {
    expect((await call(app(), "POST", "/api/portal/profile", { ...cookie, origin: "https://evil.example", authorization: "Bearer x" })).status).toBe(200);
    expect((await call(app(), "POST", "/api/portal/profile", cookie)).status).toBe(200);
  });

  it("ignores webhooks and cookie-less writes outside /api/portal", async () => {
    expect((await call(app(), "POST", "/api/webhooks/stripe", { ...cookie, origin: "https://evil.example" })).status).toBe(200);
    expect((await call(app(), "POST", "/api/contact", { origin: "https://evil.example" })).status).toBe(200);
  });
});
