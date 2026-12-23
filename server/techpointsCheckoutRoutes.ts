import type { Express, Request, Response } from "express";
import { hubApiBase } from "./integrations/techSalesClient";
import { logger } from "./logger";

const DISABLED_PAYLOAD = {
  error: "TechPoints and Store Checkout API is disabled.",
  code: "techpoints_checkout_disabled",
} as const;

const PROXY_TIMEOUT_MS = 10_000;

function buildHubHeaders(req: Request): Record<string, string> {
  const headers: Record<string, string> = {
    Accept: "application/json",
    "Content-Type": "application/json",
  };
  const idempotencyKey = req.get("Idempotency-Key");
  if (idempotencyKey && idempotencyKey.trim()) {
    headers["Idempotency-Key"] = idempotencyKey.trim().slice(0, 128);
  }
  const hubToken = (process.env.TECHSALES_SYNC_TOKEN || process.env.PORTAL_TO_HUB_SECRET || "").trim();
  if (hubToken) {
    headers["Authorization"] = `Bearer ${hubToken}`;
  }
  return headers;
}

async function proxyToHub(
  req: Request,
  res: Response,
  method: "GET" | "POST",
  hubPath: string,
): Promise<void> {
  const base = hubApiBase();
  if (!base) {
    res.status(503).json(DISABLED_PAYLOAD);
    return;
  }

  const targetUrl = `${base}${hubPath}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), PROXY_TIMEOUT_MS);

  try {
    const response = await fetch(targetUrl, {
      method,
      headers: buildHubHeaders(req),
      body: method === "POST" ? JSON.stringify(req.body ?? {}) : undefined,
      signal: controller.signal,
    });

    const contentType = response.headers.get("content-type") || "";
    if (contentType.includes("application/json")) {
      const payload = await response.json();
      res.status(response.status).json(payload);
      return;
    }

    if (response.status === 503 || response.status === 502 || response.status === 504) {
      res.status(503).json(DISABLED_PAYLOAD);
      return;
    }

    const text = await response.text();
    res.status(response.status).json({
      error: text.slice(0, 300) || "Unexpected response from Hub checkout service.",
      code: response.status >= 500 ? "techpoints_checkout_unavailable" : "hub_error",
    });
  } catch (err) {
    logger.warn("TechPoints/Checkout Hub proxy unavailable (" + hubPath + "): " + (err instanceof Error ? err.message : String(err)));
    res.status(503).json(DISABLED_PAYLOAD);
  } finally {
    clearTimeout(timer);
  }
}

export function registerTechPointsCheckoutRoutes(app: Express): void {
  app.get("/api/store/techpoints/balance", async (req: Request, res: Response) => {
    const accountId = String(req.query.accountId ?? "").trim();
    if (!accountId) {
      res.status(400).json({ error: "accountId is required.", code: "missing_account_id" });
      return;
    }
    const qs = new URLSearchParams({ accountId }).toString();
    await proxyToHub(req, res, "GET", `/store/techpoints/balance?${qs}`);
  });

  app.post("/api/store/techpoints/earn", async (req: Request, res: Response) => {
    await proxyToHub(req, res, "POST", "/store/techpoints/earn");
  });

  app.post("/api/store/checkout/preview", async (req: Request, res: Response) => {
    await proxyToHub(req, res, "POST", "/store/checkout/preview");
  });

  app.post("/api/store/checkout/session", async (req: Request, res: Response) => {
    await proxyToHub(req, res, "POST", "/store/checkout/session");
  });

  app.post("/api/store/checkout/session/:id/complete", async (req: Request, res: Response) => {
    const id = encodeURIComponent(String(req.params.id ?? "").trim());
    if (!id) {
      res.status(400).json({ error: "session id is required.", code: "missing_session_id" });
      return;
    }
    await proxyToHub(req, res, "POST", `/store/checkout/session/${id}/complete`);
  });

  app.post("/api/store/checkout/session/:id/cancel", async (req: Request, res: Response) => {
    const id = encodeURIComponent(String(req.params.id ?? "").trim());
    if (!id) {
      res.status(400).json({ error: "session id is required.", code: "missing_session_id" });
      return;
    }
    await proxyToHub(req, res, "POST", `/store/checkout/session/${id}/cancel`);
  });
}
