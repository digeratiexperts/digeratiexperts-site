import dotenv from "dotenv";
dotenv.config();

// Express 4 does not forward a rejected promise from an async handler to error
// middleware, so a throw inside an async route left the request hanging with
// the reason lost. This patches Express to route async errors to next(err).
// Must load before any route is registered.
import "express-async-errors";

import { enforceProductionConfig } from "./production.config";
// Fail closed before serving traffic: missing/unsafe required production
// config (JWT_SECRET, DATABASE_URL) terminates startup with a clear error.
enforceProductionConfig();

import express, { type Request, Response, NextFunction } from "express";
import { createServer } from "http";
import { registerRoutes, authMiddleware, requireRole } from "./routes";
import { registerSecureZohoStoreCheckout } from "./secureStoreCheckout";
import { registerStoreStripeCheckout, registerStripeWebhook } from "./storeStripeCheckout";
import { stripeCheckoutDeps } from "./storeStripeCheckoutDeps";
import { paymentRateLimiter } from "./middleware/rateLimiter";
import { isStagingReview, stagingReviewStatus } from "./stagingReviewGuard";
import { registerStoreSolutionRoutes } from "./storeSolutionRoutes";
import { referenceLookupRateLimiter, registerPublicSolutionRoutes } from "./publicSolutionRoutes";
import { getPublicSolutionRequestByReferenceDurable } from "./publicSolutionRequestStore";
import { registerWidgetTicketRoute } from "./widgetTicketRoute";
import { registerWarehouseGates } from "./warehouseRoutes";
import { registerPortalMarketplaceRoutes } from "./portalMarketplaceRoutes";
import { registerPublicSupportChat } from "./publicSupportChat";
import { isKnownSpaPath } from "./spaKnownPaths";
import { applyOrganizationSchema, applyRouteMeta, readIndexShell, routeMetaFor } from "./routeMeta";
import { marketingRedirectFor } from "./marketingRedirects";
import { applyPrerender, prerenderFor } from "./prerender";
import { cacheControlFor } from "./staticCacheControl";
import { deskTicketSpoolDir, hubTicketSpoolDir, quoteSpoolDir, spoolDir, spoolPendingCount, spoolWritable } from "./publicSolutionSpool";
import { registerCampaignAliasRedirects } from "./campaignAliasRedirects";
import { createServer as createViteServer } from "vite";
import path from "path";
import fs from "fs";
import cookieParser from "cookie-parser";
import compression from "compression";
import { resolveWarehouseStaff } from "./warehouseAccess";
import { publicHealthView } from "./publicHealth";
import { zohoPayments } from "./zohoPayments";
import { zohoClient } from "./zoho/zohoClient";
import { zohoHealthStates } from "./zoho/zohoHealth";
import { withDeadline } from "./deadline";
import { msGraphHealth } from "./integrations/msGraph";
import { evaluatePaymentSucceeded, unpaidOrderCondition } from "./zohoPaymentWebhook";
import { setupCrossServiceHandlers } from "./crossServiceHandler";
import { eventBus, EventTypes } from "./eventBus";
import { revocationLoadState } from "./portalSessionRevocation";
import { requestTelemetry } from "./requestTelemetry";
import { GPC_COOKIE, GPC_HEADER, headerSignalsGpc } from "@shared/gpc";
import { releaseIdentity } from "./releaseIdentity";

process.on('unhandledRejection', (reason, promise) => {
  const errorStr = String(reason);
  if (errorStr.includes('endpoint has been disabled') ||
      errorStr.includes('Connection terminated') ||
      errorStr.includes('connection to server')) {
    // Tolerated (transient DB connection drops) but never silent.
    console.warn('⚠️ Unhandled rejection (database connection, tolerated)');
    return;
  }
  // Log the error type only. Messages and objects can carry request data, so the
  // raw reason is never logged (see requestTelemetry.test.ts).
  const kind = reason instanceof Error ? reason.name : typeof reason;
  console.error('Unhandled Rejection:', kind);
});

process.on('uncaughtException', (error) => {
  const errorStr = String(error.message);
  if (errorStr.includes('endpoint has been disabled') || 
      errorStr.includes('Connection terminated') ||
      errorStr.includes('connection to server')) {
    console.log('⚠️ Database error caught and handled (non-fatal)');
    return;
  }
  console.error('Uncaught Exception');
  process.exit(1);
});

const app = express();
const server = createServer(app);

// One reverse-proxy hop (OpenLiteSpeed/CyberPanel) in front of the app:
// required so express-rate-limit and req.ip see the real client address.
app.set("trust proxy", 1);

// Mount before handlers and parsers so redirects, static files and malformed
// JSON receive the same private, bounded completion event and response ID.
app.use(requestTelemetry({
  info: (event, message) => console.info(JSON.stringify({ level: "info", message, ...event })),
  warn: (event, message) => console.warn(JSON.stringify({ level: "warn", message, ...event })),
  error: (event, message) => console.error(JSON.stringify({ level: "error", message, ...event })),
}, {
  environment: process.env.NODE_ENV ?? "development",
  release: releaseIdentity().commit,
}));

app.use(compression({
  level: 6,
  threshold: 1024,
  filter: (req, res) => {
    if (req.headers['x-no-compression']) return false;
    return compression.filter(req, res);
  }
}));

setupCrossServiceHandlers();

const log = (message: string) => {
  const timestamp = new Date().toISOString().split("T")[1].split(".")[0];
  console.log(`[${timestamp}] ${message}`);
};

import { setSecurityHeaders } from "./middleware/security";
import { registerCspReportRoute } from "./cspReport";
import { portalCsrfGuard } from "./portalCsrfGuard";
import { registerLegacyPasswordRoute } from "./hubIdp/legacyPasswordRoute";
import { listUniqueUsers } from "./portalAuthStore";
import { preparePaymentPageHtml } from "./paymentPageHtml";
import { isPaymentPagePath } from "@shared/paymentPage";
import { registerVersionPreviewRobots } from "./versionPreviewRobots";
app.use(setSecurityHeaders);

// The Zoho map reads stored token state from Postgres. A database that dropped
// out from under the process left that read hanging for nine hours on
// 2026-10-19/20 (#657), and with it this whole endpoint, so the monitor could
// not even read services.database. Cap it: null means "could not read".
const HEALTH_ZOHO_DEADLINE_MS = 5_000;

// cookieParser runs app-wide only further down; parse here so a signed-in
// admin cookie (not just a Bearer token) unlocks the full map.
app.all("/api/health", cookieParser(), async (req, res) => {
  const port = process.env.REPLIT_SERVER_PORT || process.env.PORT || "unknown";
  const { databaseAcceptsConnections } = await import("./healthProbe");
  const dbAvailable = await databaseAcceptsConnections();
  const openaiConfigured = !!(
    process.env.OPENAI_API_KEY ||
    process.env.OPENAI_API ||
    (process.env.AI_INTEGRATIONS_OPENAI_BASE_URL && process.env.AI_INTEGRATIONS_OPENAI_API_KEY)
  );
  
  const health = {
    status: "ok",
    timestamp: new Date().toISOString(),
    version: "1.0.0",
    // Deployed commit from deploy.sh's release.txt marker, so LIVE is checkable (#224).
    release: releaseIdentity(),
    env: app.get("env"),
    port,
    services: {
      database: dbAvailable ? "connected" : "fallback_memory",
      // "ready" once logged-out tokens are loaded; otherwise sign-in answers 503 (#393).
      sessionRevocation: revocationLoadState(),
      zohoPayments: zohoPayments.isConfigured() ? "configured" : "not_configured",
      // Configured is not live: last readiness probe result + freshness (#263).
      // Error detail stays in server logs, never here.
      zohoPaymentsCheckout: (() => {
        const snap = zohoPayments.readiness.snapshot();
        return {
          state: snap.source === "unknown" ? "unknown" : snap.ready ? "ready" : "not_ready",
          checkedAt: snap.checkedAt ? new Date(snap.checkedAt).toISOString() : null,
        };
      })(),
      // Presence ≠ valid refresh token. auth_failed is set after a live Desk
      // OAuth refresh rejects the configured refresh token (e.g. invalid_code);
      // degraded when Zoho throttled us or was unreachable (#418). Kept for
      // existing monitors; `zoho` below is the four-state map.
      zohoDesk: zohoClient.getDeskAuthStatus(),
      // Token health per product from stored state (no Zoho call): connected,
      // degraded, needs_reconnect, not_configured, or unknown before first use.
      zoho: await withDeadline(zohoHealthStates(), HEALTH_ZOHO_DEADLINE_MS, "zoho token health").catch(() => null),
      openai: openaiConfigured ? "configured" : "not_configured",
      // Microsoft Graph (licence pushes): certificate, secret (with a warning
      // to move to the certificate), invalid or not_configured. No Microsoft
      // call, env var names only. Staff view only (publicHealthView drops it).
      msGraph: msGraphHealth(),
      // Solution requests waiting on disk for the database (#243). A count, and whether the folder takes writes.
      solutionSpool: { pending: spoolPendingCount(), writable: spoolWritable(spoolDir()) },
      // Store quote requests waiting on disk for the database (#240).
      quoteSpool: { pending: spoolPendingCount(quoteSpoolDir()), writable: spoolWritable(quoteSpoolDir()) },
      // Paid store orders queued for the Hub: whether the hand-off is on, and how many are held, pending or failed.
      paidOrderHandoff: await import("./integrations/hubPaidOrderWorker").then((m) => withDeadline(m.paidOrderHandoffHealth(), HEALTH_ZOHO_DEADLINE_MS, "paid order outbox")).catch(() => null),
      // DE Desk tickets the Desk API did not take (desk-ticket-failover).
      deskTicketSpool: { pending: spoolPendingCount(deskTicketSpoolDir()), writable: spoolWritable(deskTicketSpoolDir()) },
      hubTicketSpool: { pending: spoolPendingCount(hubTicketSpoolDir()), writable: spoolWritable(hubTicketSpoolDir()) },
    },
    // Lets a reviewer confirm outbound mutations are locked down.
    stagingReview: stagingReviewStatus(),
    uptime: process.uptime(),
  };

  // Anonymous callers get what uptime monitors read (status, the database and
  // the Zoho token states, which are states only): no release, env, port,
  // integration configuration, spool counts or staging state. Signed-in DE
  // staff get the full map. The deployed commit stays public at /release.txt.
  res.set("Cache-Control", "no-store");
  if (resolveWarehouseStaff(req)) {
    res.status(200).json(health);
    return;
  }
  res.status(200).json(publicHealthView(health));
});

/**
 * Public, secret-free flag so marketing and the portal do not promise card
 * checkout when it is off. Follows a cached live readiness probe (#263), not
 * mere configuration: unknown/stale/failed => false.
 */
app.get("/api/payments/availability", async (_req, res) => {
  res.set("Cache-Control", "no-store");
  const cardCheckout = await zohoPayments.readiness.isReady().catch(() => false);
  res.json({ cardCheckout });
});

app.all("/healthz", async (_req, res) => {
  const { databaseAcceptsConnections, probeStatus } = await import("./healthProbe");
  const status = probeStatus(await databaseAcceptsConnections());
  res.status(status).type("text/plain").send(status === 200 ? "ok" : "unavailable");
});

app.all("/ready", async (_req, res) => {
  const { databaseAcceptsConnections, probeStatus } = await import("./healthProbe");
  const status = probeStatus(await databaseAcceptsConnections());
  if (status === 200) {
    res.status(200).json({ ready: true });
    return;
  }
  res.status(503).json({ ready: false, database: "unavailable" });
});

/**
 * Portal routing heal — Cloudflare on digeratexperts.com strips `/portal` when
 * bouncing to the portal host, producing portal…//login. Heal inbound broken
 * paths; never invent //login in app redirects.
 */
app.use((req, res, next) => {
  const host = String(req.headers.host || "")
    .toLowerCase()
    .split(":")[0];
  const rawUrl = req.url || "/";
  const pathOnly = rawUrl.split("?")[0] || "/";
  const qs = rawUrl.includes("?") ? rawUrl.slice(rawUrl.indexOf("?")) : "";

  const isPortalHost =
    host === "portal.digeratiexperts.com" || host.startsWith("portal.");

  // CF currently emits portal…//login — collapse and land on canonical login
  if (isPortalHost) {
    const collapsed = "/" + pathOnly.replace(/^\/+/, "");
    if (collapsed === "/login" || collapsed === "/login/") {
      return res.redirect(301, `/portal/login${qs}`);
    }
  }

  if (pathOnly.startsWith("//")) {
    const collapsed = "/" + pathOnly.replace(/^\/+/, "");
    return res.redirect(301, `${collapsed}${qs}`);
  }

  if (isPortalHost && (pathOnly === "/login" || pathOnly === "/login/")) {
    return res.redirect(301, `/portal/login${qs}`);
  }

  if (
    (host === "digeratiexperts.com" || host === "www.digeratiexperts.com") &&
    (pathOnly === "/portal" || pathOnly.startsWith("/portal/"))
  ) {
    return res.redirect(301, `https://portal.digeratiexperts.com${pathOnly}${qs}`);
  }

  next();
});

if (zohoPayments.isConfigured()) {
  log("✅ Zoho Payments configured");
} else {
  log("⚠️ Zoho Payments not configured - set ZOHO_PAYMENTS_ACCOUNT_ID, OAuth refresh credentials, and ZOHO_PAYMENTS_SIGNING_KEY");
}

// Stripe store checkout (test mode, off unless STORE_STRIPE_CHECKOUT is on).
registerStripeWebhook(app, stripeCheckoutDeps());

app.post(
  "/api/webhooks/zoho-payments",
  express.raw({ type: "application/json" }),
  async (req, res) => {
    try {
      const signature = req.headers["x-zoho-webhook-signature"] as string;
      if (!signature) {
        console.error("[ZOHO PAYMENTS WEBHOOK] Missing X-Zoho-Webhook-Signature header");
        return res.status(400).json({ error: "Missing webhook signature" });
      }

      const isValid = zohoPayments.verifyWebhookSignature(req.body, signature);
      if (!isValid) {
        console.error("[ZOHO PAYMENTS WEBHOOK] Invalid signature");
        return res.status(401).json({ error: "Invalid webhook signature" });
      }

      const event = JSON.parse(req.body.toString("utf-8"));
      const parsed = zohoPayments.parseWebhookEvent(event);
      const metadata = Object.fromEntries(parsed.metadata.map((item) => [item.key, item.value]));
      let fulfillOrderId: string | null = null;

      if (parsed.eventType === "payment.succeeded") {
        const { db } = await import("./db");
        const { storeOrders } = await import("@shared/schema");
        const { eq } = await import("drizzle-orm");

        const metadataOrderId = metadata.orderId || null;
        const orderNumber = metadata.orderNumber || parsed.referenceNumber || parsed.invoiceNumber || null;
        let existingOrder: any = null;

        if (metadataOrderId) {
          [existingOrder] = await db.select().from(storeOrders)
            .where(eq(storeOrders.id, metadataOrderId)).limit(1);
        }
        if (!existingOrder && orderNumber) {
          [existingOrder] = await db.select().from(storeOrders)
            .where(eq(storeOrders.orderNumber, orderNumber)).limit(1);
        }

        if (existingOrder) {
          const oldStatus = existingOrder.status || "unknown";
          const decision = evaluatePaymentSucceeded(existingOrder, parsed);

          if (decision.action === "reject") {
            console.error("[SECURITY] PAYMENT_VERIFICATION_FAILED", {
              orderId: existingOrder.id,
              orderNumber: existingOrder.orderNumber,
              reason: decision.reason,
              expectedTotal: existingOrder.total,
              eventAmount: parsed.amount,
              eventCurrency: parsed.currency,
              paymentId: parsed.paymentId,
            });
            // Acknowledge receipt (the signature was valid) but do NOT
            // transition the order; it stays awaiting reconciliation.
            return res.json({ received: true });
          }

          if (decision.action === "mark_paid") {
            // Conditional on the order still being unpaid. A duplicate delivery
            // that lost the race updates nothing, so fulfilment runs once.
            const [paidRow] = await db.update(storeOrders)
              .set({
                status: "paid",
                zohoPaymentId: parsed.paymentId || existingOrder.zohoPaymentId || null,
                paidAt: new Date(),
                updatedAt: new Date(),
              })
              .where(unpaidOrderCondition(existingOrder.id))
              .returning({ id: storeOrders.id });
            if (!paidRow) {
              console.info("[ZOHO PAYMENTS WEBHOOK] Order already paid by an earlier delivery", {
                orderId: existingOrder.id,
                paymentId: parsed.paymentId,
              });
              return res.json({ received: true });
            }

            const paidLines = Array.isArray(existingOrder.lineItems) ? existingOrder.lineItems : [];
            void import("./integrations/enqueueStoreOrder")
              .then(({ enqueueStoreOrderCreated }) => enqueueStoreOrderCreated({
                id: existingOrder.id,
                orderNumber: existingOrder.orderNumber,
                status: "paid",
                clientId: existingOrder.clientId,
                billingEmail: existingOrder.billingEmail,
                billingName: existingOrder.billingName,
                billingCompany: existingOrder.billingCompany,
                lineItems: paidLines,
              }))
              .catch((error) => console.warn("[store-order] Hub enqueue skipped:", error?.message || error));

            console.log("[SECURITY] ORDER_STATUS_CHANGED", {
              orderId: existingOrder.id,
              orderNumber: existingOrder.orderNumber,
              oldStatus,
              newStatus: "paid",
              triggeredBy: "zoho_payments_webhook",
            });
          } else if (!existingOrder.zohoPaymentId && parsed.paymentId) {
            await db.update(storeOrders)
              .set({
                zohoPaymentId: parsed.paymentId,
                paidAt: existingOrder.paidAt || new Date(),
                updatedAt: new Date(),
              })
              .where(eq(storeOrders.id, existingOrder.id));
          }

          console.log("[SECURITY] CHECKOUT_COMPLETED", {
            orderId: existingOrder.id,
            orderNumber: existingOrder.orderNumber,
            paymentMethod: "zoho",
            total: existingOrder.total,
            zohoPaymentId: parsed.paymentId,
          });
          fulfillOrderId = existingOrder.id;
        } else {
          console.info("[ZOHO PAYMENTS WEBHOOK] Verified payment succeeded with no local store order", {
            paymentId: parsed.paymentId,
            referenceNumber: parsed.referenceNumber,
            invoiceNumber: parsed.invoiceNumber,
          });
        }
      } else if (parsed.eventType === "payment.failed" || parsed.eventType === "payment.pending") {
        console.info("[ZOHO PAYMENTS WEBHOOK] Payment attempt update", {
          eventType: parsed.eventType,
          paymentId: parsed.paymentId,
          referenceNumber: parsed.referenceNumber,
          status: parsed.status,
        });
      }

      res.json({ received: true });

      if (fulfillOrderId) {
        const orderId = fulfillOrderId;
        void import("./services/orderFulfillment")
          .then(({ fulfillPaidOrder }) => fulfillPaidOrder(orderId))
          .catch((error) => {
            console.error("[ZOHO PAYMENTS WEBHOOK FULFILLMENT ERROR]", error);
          });
      }
      return;
    } catch (error: any) {
      console.error("[ZOHO PAYMENTS WEBHOOK ERROR]", error);
      return res.status(500).json({ error: "Webhook processing failed" });
    }
  }
);

// Staff CSV import of manual portal records (server/portalManualRecords.ts):
// up to 500 rows in one request, above the default 100kb body limit.
app.use("/api/portal/admin/manual-records/import", express.json({ limit: "1mb" }));
// Portal API responses are per-user. Default them to private, no-cache: no
// shared cache keeps one, and a browser revalidates before reuse. A route that
// must cache, or that needs no-store, sets its own header. Not no-store here:
// Chromium never reports a no-store response as finished to DevTools, so the
// login page would never reach networkidle in the browser smokes
// (scripts/a11y-smoke.mjs) although the page itself loads normally.
app.use("/api/portal", (_req, res, next) => {
  res.setHeader("Cache-Control", "private, no-cache");
  next();
});
// Hub-to-site legacy password check: needs the raw body for its signature, so it
// mounts before the JSON parser. Answers 404 unless Hub sign-in is switched on.
registerLegacyPasswordRoute(app, {
  enabled: () => (process.env.PORTAL_HUB_IDP_ENABLED ?? "").trim() === "1",
  secret: () => (process.env.HUB_TO_WEBSITE_SECRET ?? "").trim(),
  findUserById: (siteUserId) => listUniqueUsers().find((user) => user.id === siteUserId) ?? null,
});
app.use(express.json());

app.use((_req, res, next) => {
  res.set("Supports-GPC", "1");
  next();
});
app.use(express.urlencoded({ extended: false }));
registerCspReportRoute(app);
app.use(cookieParser());
// Same-origin check on cookie-authenticated writes (server/portalCsrfGuard.ts).
app.use(function csrfProtection(req, res, next) {
  return portalCsrfGuard(req, res, next);
});
app.use((req, res, next) => {
  if (headerSignalsGpc(req.get(GPC_HEADER))) {
    res.cookie(GPC_COOKIE, "1", { sameSite: "lax", path: "/", httpOnly: false });
  } else if (req.cookies?.[GPC_COOKIE]) {
    res.clearCookie(GPC_COOKIE, { path: "/" });
  }
  next();
});

registerWarehouseGates(app);
registerSecureZohoStoreCheckout(app, authMiddleware as any, requireRole as any);
registerStoreStripeCheckout(
  app,
  { auth: authMiddleware as any, requireBuyer: requireRole("comanaged", "admin") as any, rateLimit: paymentRateLimiter as any },
  stripeCheckoutDeps(),
);
registerStoreSolutionRoutes(app, authMiddleware as any);
registerPublicSolutionRoutes(app);
registerWidgetTicketRoute(app);
registerPortalMarketplaceRoutes(app, authMiddleware as any);

app.use((req, res, next) => {
  if (req.path.toLowerCase() === "/solutions/proactive-ecosystem-packages") {
    return res.redirect(301, "/solutions/proactive-ecosystem");
  }
  if (req.path === "/about/mission") {
    return res.redirect(301, "/about/mission-values");
  }
  const marketingTarget = marketingRedirectFor(req.path);
  if (marketingTarget) {
    const q = req.originalUrl.indexOf("?");
    return res.redirect(301, q === -1 ? marketingTarget : marketingTarget + req.originalUrl.slice(q));
  }
  // Version 8 became the homepage (Joe, 2026-10-03); its preview URL folds into /.
  if (req.path === "/version-8" || req.path === "/version-8/") {
    const q = req.originalUrl.indexOf("?");
    return res.redirect(301, q === -1 ? "/" : "/" + req.originalUrl.slice(q));
  }
  next();
});

// /internal/warehouse is gated in registerWarehouseGates. Other /internal paths stay destaged.

app.use((req, res, next) => {
  if (req.path === "/login") {
    const q = req.url.includes("?") ? req.url.slice(req.url.indexOf("?")) : "";
    return res.redirect(301, `/portal/login${q}`);
  }
  if (req.path === "/signup") {
    const q = req.url.includes("?") ? req.url.slice(req.url.indexOf("?")) : "";
    return res.redirect(301, `/portal/signup${q}`);
  }
  next();
});

app.use((req, res, next) => {
  if (req.path === "/" && Object.prototype.hasOwnProperty.call(req.query, "bbp_search")) {
    res.setHeader("X-Robots-Tag", "noindex, nofollow");
    return res
      .status(410)
      .type("text/plain")
      .send("Gone. This legacy WordPress search URL is no longer available.");
  }
  next();
});

/**
 * Internal commercial tools — defense in depth:
 * X-Robots-Tag + robots.txt Disallow + auth gate (portal session cookie).
 * Do not rely on client-side noindex alone.
 */
const INTERNAL_TOOL_PATHS = [
  "/official-network-planner",
  "/de-ecosystem-matrix-offical",
];

app.use((req, res, next) => {
  const isInternalTool = INTERNAL_TOOL_PATHS.some(
    (p) => req.path === p || req.path.startsWith(`${p}/`),
  );
  if (!isInternalTool) return next();

  res.setHeader("X-Robots-Tag", "noindex, nofollow");

  // In local/dev, allow tooling without portal cookie so DE can iterate.
  if (app.get("env") !== "production") return next();

  // Authorization from the LIVE portal record, not a bare signed token:
  // require an active admin (DE staff), rejecting prospects and disabled or
  // revoked accounts that still hold an unexpired 24h token. Checks the
  // Authorization header or the portalAuth cookie, consistent with the gates.
  if (resolveWarehouseStaff(req)) {
    return next();
  }
  const returnTo = encodeURIComponent(req.path);
  return res.redirect(
    302,
    `https://portal.digeratiexperts.com/portal/login?returnTo=${returnTo}`,
  );
});

const publicDir = path.resolve(process.cwd(), "public");
function sendSeoFile(res: import("express").Response, file: string, contentType: string) {
  res.setHeader("Content-Type", contentType);
  res.setHeader("Cache-Control", "public, max-age=300, must-revalidate");
  res.setHeader("CDN-Cache-Control", "max-age=300");
  res.setHeader("Cloudflare-CDN-Cache-Control", "max-age=300");
  return res.sendFile(path.join(publicDir, file));
}
app.get("/robots.txt", (_req, res) => sendSeoFile(res, "robots.txt", "text/plain; charset=utf-8"));
app.get("/sitemap.xml", (_req, res) => sendSeoFile(res, "sitemap.xml", "application/xml; charset=utf-8"));
app.get("/llms.txt", (_req, res) => sendSeoFile(res, "llms.txt", "text/plain; charset=utf-8"));
app.use(
  express.static(publicDir, {
    index: false,
    maxAge: "1h",
  }),
);

// Version B preview (PR #164, Joe-authorized go-live): the isolated Scrollcraft
// interpretation of the site, published additively at /v2. Static, committed
// under public/v2, X-Robots-Tag noindex so the preview never competes with the
// canonical pages in search.
app.use(
  "/v2",
  express.static(path.join(publicDir, "v2"), {
    maxAge: "1h",
    setHeaders(res) {
      res.setHeader("X-Robots-Tag", "noindex");
    },
  }),
);

// Scrollcraft lab (reference only, Joe's "URLs to see the Scrollcraft stuff"):
// the review pages, the diagram gallery and the rendered plans, published
// additively under /scrollcraft. Static, committed under public/scrollcraft
// (scripts/build-scrollcraft-lab.mjs); X-Robots-Tag noindex like /v2 and
// Disallow'd in robots.txt so none of it competes with the canonical pages.
app.use(
  "/scrollcraft",
  express.static(path.join(publicDir, "scrollcraft"), {
    maxAge: "5m",
    setHeaders(res) {
      res.setHeader("X-Robots-Tag", "noindex, nofollow");
    },
  }),
);

// Ad and legacy campaign aliases forward to /go/<slug> with their query string.
registerCampaignAliasRedirects(app);

// Experience v1 (Joe, 2026-09-03: "published to another page until I approve
// it", then "show me it with the site"): the speakable address forwards to the
// React route that wraps the story in the site's own menu and footer; the
// standalone build stays at /scrollcraft/experience-v1/ for the lab.
app.get("/experience-v1", (_req, res) => {
  res.setHeader("X-Robots-Tag", "noindex");
  res.redirect(302, "/experience");
});

registerVersionPreviewRobots(app);

// Homepage version archive (client/src/pages/versions/README.md): version 2
// is the static Version B build above, so its numbered URL forwards there.
app.get("/version-2", (_req, res) => {
  res.setHeader("X-Robots-Tag", "noindex");
  res.redirect(302, "/v2");
});

function listEndpoints(): Array<{ method: string; path: string }> {
  const routes: Array<{ method: string; path: string }> = [];
  const stack: any[] = (app as any)?._router?.stack || [];
  const dig = (layer: any, prefix = "") => {
    if (layer.route && layer.route.path) {
      const methods = Object.keys(layer.route.methods || {}).map((m) =>
        m.toUpperCase(),
      );
      methods.forEach((m) =>
        routes.push({ method: m, path: prefix + layer.route.path }),
      );
    } else if (layer.name === "router" && layer.handle?.stack) {
      const newPrefix =
        layer.regexp && layer.regexp.fast_star
          ? prefix + "*"
          : prefix + (layer.regexp?.fast_slash ? "" : "");
      layer.handle.stack.forEach((l: any) => dig(l, prefix));
    }
  };
  stack.forEach((l) => dig(l, ""));
  return routes;
}

(async () => {
  await registerRoutes(app);
  registerPublicSupportChat(app);

  if (app.get("env") === "development") {
    app.use((req, _res, next) => {
      if (req.headers.host && req.headers.host.includes('.replit.dev')) {
        req.headers.host = 'localhost:5000';
      }
      next();
    });

    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: { server },
      },
      configFile: path.resolve(process.cwd(), "vite.config.ts"),
    });
    
    app.use(vite.middlewares);
    log("✨ Vite development server middleware attached");
  } else {
    const distPath = path.resolve(process.cwd(), "dist/public");
    const indexPath = path.join(distPath, "index.html");
    // Written by scripts/prerender/prerender.mjs after the build; outside dist/public so it is never served raw.
    const prerenderDir = path.resolve(process.cwd(), "dist/prerender");
    
    app.use(express.static(distPath, {
      // "/" must reach the catch-all below like every other route, so it gets its own head tags (server/routeMeta.ts).
      index: false,
      // Every file gets an explicit header below; only Vite's hashed output is cached forever.
      cacheControl: false,
      etag: true,
      lastModified: true,
      setHeaders: (res, filePath) => {
        res.setHeader('Cache-Control', cacheControlFor(path.relative(distPath, filePath)));
      }
    }));
    
    // The SPA shell, with the HTTP status decided by the route: 200 for a page that exists, 404 otherwise.
    const sendShell = (req: express.Request, res: express.Response, found: boolean) => {
      const shell = readIndexShell(indexPath);
      res.status(found ? 200 : 404);
      // The shell is HTML: never stored (staticCacheControl), revalidated against the build's mtime.
      res.setHeader("Cache-Control", cacheControlFor("index.html"));
      res.setHeader("Last-Modified", shell.lastModified);
      let html = found ? applyOrganizationSchema(applyRouteMeta(shell.html, routeMetaFor(req.path))) : shell.html;
      if (isPaymentPagePath(req.path)) {
        // Payment pages keep the security nonce treatment and are never prerendered.
        const nonce = (res as express.Response & { locals?: { cspNonce?: string } }).locals?.cspNonce;
        html = preparePaymentPageHtml(html, nonce);
      } else if (found) {
        // Found public pages also carry their build-time prerendered body (server/prerender.ts).
        html = applyPrerender(html, prerenderFor(prerenderDir, req.path));
      }
      // Review copies of the Store (/store-old, /store-v3) are never indexed.
      if (found && (req.path === "/store-old" || req.path === "/store-v3")) {
        res.setHeader("X-Robots-Tag", "noindex, nofollow");
      }
      res.type("html").send(html);
    };

    // A submitted solution's confirmation page (§5.5): an unknown or expired reference is a real 404.
    // If the lookup itself fails, answer 200 and let the page's own lookup show its not-found state.
    app.get("/store/solution/submitted/:reference", referenceLookupRateLimiter, async (req, res, next) => {
      if (!fs.existsSync(indexPath)) return next();
      let found = true;
      try {
        const record = await getPublicSolutionRequestByReferenceDurable(req.params.reference);
        found = Boolean(record && record.status === "submitted");
      } catch (error) {
        log(`⚠️ Submitted-reference lookup failed; serving the shell with 200: ${error instanceof Error ? error.message : String(error)}`);
      }
      sendShell(req, res, found);
    });

    app.get("*", (req, res, next) => {
      if (req.path.startsWith("/api")) {
        return next();
      }
      
      if (fs.existsSync(indexPath)) {
        // Known SPA routes → 200; unknown paths still get the shell but HTTP 404.
        sendShell(req, res, isKnownSpaPath(req.path));
      } else {
        log(`⚠️ Production build not found at ${distPath}`);
        res.status(404).send(`
          <h1>Production Build Not Found</h1>
          <p>Please run <code>npm run build</code> to create a production build.</p>
        `);
      }
    });
    
    log(`📦 Serving static files from ${distPath}`);
  }

  if (process.env.NODE_ENV !== "production") {
    app.get("/__debug/routes", (_req, res) =>
      res.json({ routes: listEndpoints() }),
    );
  }

  app.use((req, res) => {
    res.status(404).json({
      error: "Not Found",
      path: req.originalUrl,
      knownHealth: ["/api/health", "/healthz"],
    });
  });

  app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
    const status = err.status || err.statusCode || 500;
    // Error messages can include request bodies, URLs or provider credentials.
    // The completion event carries the status, route template and request ID.
    log("✖ Request failed");
    res.status(status).json({ message: err.message || "Internal Server Error" });
  });

  const port = parseInt(
    process.env.REPLIT_SERVER_PORT || process.env.PORT || "8080",
    10,
  );
  const host = "0.0.0.0";

  // Staging review pre-flight: record the database identity and refuse to boot
  // if a locked-down review instance is pointed at the production database.
  // Identity is derived from the DSN host/name only — never the credentials.
  if (isStagingReview()) {
    const dsn = process.env.DATABASE_URL || "";
    let dbHost = "unset";
    let dbName = "unset";
    if (dsn) {
      try {
        const parsed = new URL(dsn);
        dbHost = parsed.host;
        dbName = parsed.pathname.replace(/^\//, "") || "unset";
      } catch {
        dbHost = "unparseable";
      }
    }
    log(`🔒 STAGING REVIEW MODE — outbound mutations disabled`);
    log(`🔒 Database identity: host=${dbHost} name=${dbName}`);

    const productionMarkers = (process.env.DE_PRODUCTION_DB_MARKERS || "")
      .split(",")
      .map((m) => m.trim().toLowerCase())
      .filter(Boolean);
    const identity = `${dbHost}/${dbName}`.toLowerCase();
    const collision = productionMarkers.find((marker) => identity.includes(marker));
    if (collision) {
      console.error(
        `[STAGING REVIEW] ABORT — DATABASE_URL resolves to a production marker ('${collision}'). ` +
          "A review instance must never share the production database.",
      );
      process.exit(1);
    }
  }

  log(
    `🌐 Using port: ${port} (PORT=${process.env.PORT || "unset"}, REPLIT_SERVER_PORT=${process.env.REPLIT_SERVER_PORT || "unset"})`,
  );

  const { resolveListenTarget, describeListenTarget } = await import("./listenTarget");
  const listenTarget = resolveListenTarget(process.env, process.pid, { port, host });
  const onListening = () => {
    log(`🚀 Running on ${describeListenTarget(listenTarget)}`);
    void import("./integrations/deSyncWorker")
      .then(({ startDeSyncWorker }) => startDeSyncWorker())
      .catch((error) => {
        log(`⚠️ de-sync worker not started: ${error?.message || error}`);
      });
    void import("./integrations/hubPaidOrderWorker")
      .then(({ startPaidOrderWorker }) => startPaidOrderWorker())
      .catch((error) => {
        log(`⚠️ paid-order hand-off worker not started: ${error?.message || error}`);
      });
    // Spool files written under releases/ by an earlier build move to shared/ before the deploy prunes releases.
    if (process.env.NODE_ENV === "production") {
      void import("./publicSolutionSpool")
        .then(({ rescueReleaseSpools }) => {
          const moved = rescueReleaseSpools();
          if (moved) log(`📦 moved ${moved} spooled request(s) out of the release folders`);
        })
        .catch((error) => {
          log(`⚠️ spool rescue not run: ${error?.message || error}`);
        });
    }
    // Solution requests saved outside the database are written back once it is reachable (#243).
    void import("./publicSolutionReplayWorker")
      .then(({ startSolutionReplayWorker }) => startSolutionReplayWorker())
      .catch((error) => {
        log(`⚠️ solution replay worker not started: ${error?.message || error}`);
      });
    // Store quote requests saved outside the database likewise (#240).
    void import("./storeQuoteReplayWorker")
      .then(({ startQuoteReplayWorker }) => startQuoteReplayWorker())
      .catch((error) => {
        log(`⚠️ quote replay worker not started: ${error?.message || error}`);
      });
    // Non-sale store and solution submissions past the two-year retention period.
    // Automatic deletion (DE's action): dry-run unless STORE_PII_RETENTION_DELETE_ENABLED=true.
    void import("./storeRetention")
      .then(({ startStoreRetentionWorker }) => startStoreRetentionWorker())
      .catch((error) => {
        log(`⚠️ store retention worker not started: ${error?.message || error}`);
      });
    // Zoho Connect grant presence for the synchronous isConfigured() checks
    // (server/zoho/oauth). After the database is up; never throws.
    void Promise.all([import("./db"), import("./zoho/oauth")])
      .then(async ([{ initPromise }, { refreshZohoConnectSnapshot }]) => {
        await initPromise;
        await refreshZohoConnectSnapshot();
      })
      .catch((error) => {
        log(`⚠️ Zoho Connect snapshot not loaded: ${error?.message || error}`);
      });
    // Card checkout readiness re-probed every 9 minutes, so /api/health and the
    // public availability flag read a recent probe, not "unknown" (#263).
    void import("./paymentReadiness")
      .then(({ keepPaymentReadinessWarm }) => keepPaymentReadinessWarm(zohoPayments.readiness))
      .catch((error) => {
        log(`⚠️ payment readiness keep-warm not started: ${error?.message || error}`);
      });
    // Tickets the Hub did not take on the first send go in once it answers (server/hubTicketOutbox.ts).
    void import("./hubTicketOutbox")
      .then(({ startHubTicketReplayWorker }) => startHubTicketReplayWorker())
      .catch((error) => {
        log(`⚠️ hub ticket replay worker not started: ${error?.message || error}`);
      });
    void import("./services/threat-intel/ingest")
      .then(({ startThreatIntelScheduler }) => startThreatIntelScheduler())
      .catch((error) => {
        log(`⚠️ Threat-intel scheduler not started: ${error?.message || error}`);
      });
    const slug = process.env.REPL_SLUG;
    const owner = process.env.REPL_OWNER;
    if (slug && owner) {
      log(`🌍 Try: https://${slug}-${owner}.replit.app/api/health`);
      if (process.env.NODE_ENV !== "production") {
        log(`🔎 Routes: https://${slug}-${owner}.replit.app/__debug/routes`);
      }
    }
  };
  if ("fd" in listenTarget) server.listen({ fd: listenTarget.fd }, onListening);
  else server.listen(listenTarget.port, listenTarget.host, onListening);
})();
