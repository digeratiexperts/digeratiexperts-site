import type { Express, Request, Response } from "express";
import dns from "node:dns/promises";
import type { DetectedMailProvider, DomainVerificationResult } from "@shared/smartFormValidation";

const DOMAIN_RE = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/i;
const CACHE_TTL_MS = 10 * 60 * 1000;
const domainCache = new Map<string, { result: DomainVerificationResult; expiresAt: number }>();

function detectProviderFromMx(exchanges: string[]): DetectedMailProvider {
  if (exchanges.length === 0) return "none";
  const joined = exchanges.join(" ").toLowerCase();
  if (joined.includes("mail.protection.outlook.com") || joined.includes("olc.protection.outlook.com")) {
    return "microsoft_365";
  }
  if (joined.includes("google.com") || joined.includes("googlemail.com")) {
    return "google_workspace";
  }
  if (joined.includes("zoho.com") || joined.includes("zoho.eu")) {
    return "zoho_mail";
  }
  return "other";
}

export function registerSmartFormRoutes(app: Express): void {
  app.post("/api/public/forms/verify-domain", async (req: Request, res: Response) => {
    const raw = typeof req.body?.domain === "string" ? req.body.domain.trim().toLowerCase() : "";
    if (!raw || raw.length > 253 || !DOMAIN_RE.test(raw)) {
      return res.status(400).json({ error: "Invalid domain" });
    }

    const cached = domainCache.get(raw);
    if (cached && cached.expiresAt > Date.now()) {
      return res.json(cached.result);
    }

    try {
      const records = await Promise.race([
        dns.resolveMx(raw),
        new Promise<never>((_, reject) => setTimeout(() => reject(new Error("dns_timeout")), 2500)),
      ]);
      const exchanges = records.map((r) => r.exchange);
      const result: DomainVerificationResult = {
        domain: raw,
        hasMx: exchanges.length > 0,
        provider: detectProviderFromMx(exchanges),
      };
      domainCache.set(raw, { result, expiresAt: Date.now() + CACHE_TTL_MS });
      return res.json(result);
    } catch (err: any) {
      const code = err?.code || err?.message;
      // Fail open on transient timeout/SERVFAIL so real buyers aren't blocked by DNS hiccups
      if (code === "dns_timeout" || code === "ESERVFAIL" || code === "ETIMEOUT") {
        return res.json({ domain: raw, hasMx: true, provider: "unknown" satisfies DetectedMailProvider });
      }
      const result: DomainVerificationResult = { domain: raw, hasMx: false, provider: "none" };
      domainCache.set(raw, { result, expiresAt: Date.now() + 60_000 });
      return res.json(result);
    }
  });
}
