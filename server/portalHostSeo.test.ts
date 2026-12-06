import express from "express";
import cookieParser from "cookie-parser";
import { createServer, request, type Server } from "node:http";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { markPortalResponses, redirectPortalMarketing } from "./portalHostSeo";
import { registerWarehouseGates } from "./warehouseRoutes";

const portal = "portal.digeratiexperts.com";
const apex = "digeratiexperts.com";
let port: number;
let server: Server;

function visit(path: string, host = portal, method = "GET", headers = {}) {
  return new Promise<{ status: number; location?: string; robots?: string; body: string }>((resolve, reject) => {
    const req = request({ hostname: "127.0.0.1", port, path, method, headers: { host, ...headers } }, res => {
      let body = "";
      res.setEncoding("utf8").on("data", chunk => { body += chunk; });
      res.on("end", () => resolve({
        status: res.statusCode!, location: res.headers.location,
        robots: res.headers["x-robots-tag"]?.toString(), body,
      }));
    });
    req.on("error", reject);
    req.end();
  });
}

describe("portal host indexing", () => {
  beforeAll(async () => {
    const app = express();
    app.set("trust proxy", 1);
    app.use(markPortalResponses);
    app.get("/early-response", (_req, res) => res.send("early"));
    app.use(cookieParser());
    registerWarehouseGates(app);
    app.use(redirectPortalMarketing);
    app.get("/portal/tickets", (_req, res) => res.sendStatus(401));
    app.use((_req, res) => res.send("downstream"));
    server = createServer(app);
    await new Promise<void>(resolve => server.listen(0, "127.0.0.1", resolve));
    const address = server.address();
    if (!address || typeof address === "string") throw new Error("test server did not bind");
    port = address.port;
  });
  afterAll(async () => { await new Promise<void>(resolve => server.close(() => resolve())); });

  it.each([
    ["/", "/"], ["/about/team", "/about/team"], ["/about", "/about/mission-values"],
    ["/locations/chandler-az", "/locations/chandler-az"],
    ["/store", "/store"], ["/store/solutions/identity-access", "/store/solutions/identity-access"],
    ["/pricing/?utm_source=email&utm_campaign=it%20news", "/pricing?utm_source=email&utm_campaign=it%20news"],
    ["/sitemap.xml", "/sitemap.xml"],
  ])("permanently redirects the public URL %s on the portal", async (path, target) => {
    for (const method of ["GET", "HEAD"]) {
      expect(await visit(path, portal, method)).toMatchObject({
        status: 301, location: "https://" + apex + target, robots: "noindex, nofollow",
      });
    }
  });

  it.each(["/portal/login", "/portal", "/api/portal/auth/zoho/start?returnTo=%2Fportal",
    "/assets/app.css", "/favicon-512x512.png", "/unknown", "/store/checkout", "/store/solution/submitted/test",
    "/contact?case=test", "/?code=sample", "/?bbp_search=help", "/pricing?utm_source=mail&returnTo=%2Fportal",
    "/early-response"])("preserves %s and keeps it out of search", async path => {
    expect(await visit(path)).toMatchObject({ status: 200, location: undefined, robots: "noindex, nofollow" });
  });

  it("preserves authorization status, mutating methods and Store sessions", async () => {
    expect((await visit("/portal/tickets")).status).toBe(401);
    expect(await visit("/contact", portal, "POST")).toMatchObject({ status: 200, location: undefined });
    for (const credentials of [{ cookie: "portalAuth=example" }, { cookie: "de_store_preview=1" }, { authorization: "Bearer example" }]) {
      expect(await visit("/store", portal, "GET", credentials)).toMatchObject({ status: 200, location: undefined, robots: "noindex, nofollow" });
    }
  });

  it("allows crawling on the portal and retains apex crawler, catalog and marketing behavior", async () => {
    expect(await visit("/robots.txt")).toMatchObject({ status: 200, body: "User-agent: *\nAllow: /\n" });
    for (const path of ["/", "/about/team", "/robots.txt", "/sitemap.xml", "/store"]) {
      expect(await visit(path, apex)).toMatchObject({ status: 200, location: undefined, robots: undefined, body: "downstream" });
    }
    expect(await visit("/", apex, "GET", { "x-forwarded-host": portal })).toMatchObject({ status: 200, robots: undefined });
    expect(await visit("/", "portal.example.org")).toMatchObject({ status: 200, robots: undefined });
  });
});
