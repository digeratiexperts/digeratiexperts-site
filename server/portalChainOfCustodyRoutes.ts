import type { Express, RequestHandler } from "express";
import { CHAIN_OF_CUSTODY_SOP_ID, CHAIN_OF_CUSTODY_VERSION, type PortalCustodySummary } from "@shared/chainOfCustody";

interface PortalCustodyDeps {
  hubBaseUrl: () => string | null;
  hubApiToken: () => string | null;
  resolveCompanyId: (req: any) => string | null;
}

export function registerPortalChainOfCustodyRoutes(
  app: Express,
  authMiddleware: RequestHandler,
  deps: PortalCustodyDeps,
): void {
  app.get("/api/portal/custody", authMiddleware, async (req: any, res) => {
    const baseUrl = deps.hubBaseUrl();
    const companyId = deps.resolveCompanyId(req);

    // Never ask the Hub for custody cases without a company scope.
    if (!baseUrl || !companyId) {
      return res.json({
        version: CHAIN_OF_CUSTODY_VERSION,
        sopId: CHAIN_OF_CUSTODY_SOP_ID,
        hubConnected: false,
        cases: [] as PortalCustodySummary[],
      });
    }

    try {
      const url = new URL("/api/portal/custody", baseUrl);
      if (companyId) url.searchParams.set("companyId", companyId);
      const headers: Record<string, string> = { Accept: "application/json" };
      const token = deps.hubApiToken();
      if (token) headers.Authorization = `Bearer ${token}`;

      const upstream = await fetch(url.toString(), { headers, signal: AbortSignal.timeout(5000) });
      if (!upstream.ok) {
        return res.json({
          version: CHAIN_OF_CUSTODY_VERSION,
          sopId: CHAIN_OF_CUSTODY_SOP_ID,
          hubConnected: false,
          cases: [] as PortalCustodySummary[],
        });
      }
      const data = await upstream.json();
      const cases = Array.isArray(data?.cases) ? (data.cases as PortalCustodySummary[]) : [];
      return res.json({
        version: CHAIN_OF_CUSTODY_VERSION,
        sopId: CHAIN_OF_CUSTODY_SOP_ID,
        hubConnected: true,
        cases,
      });
    } catch {
      return res.json({
        version: CHAIN_OF_CUSTODY_VERSION,
        sopId: CHAIN_OF_CUSTODY_SOP_ID,
        hubConnected: false,
        cases: [] as PortalCustodySummary[],
      });
    }
  });
}
