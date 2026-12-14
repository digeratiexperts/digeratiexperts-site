/**
 * Website client for the Hub portal CSAT, roadmap and purchase-approval
 * routes. Used only when PORTAL_HUB_READS_SOURCE=hub. Signed portal_to_hub
 * with PORTAL_TO_HUB_SECRET; the legacy shared secret is not sent. The
 * signature covers path, query and the exact JSON body ( "{}" on GET ).
 *
 * These routes are keyed by the Hub account id. Without that mapping the
 * Hub answers 409 and the caller stays on its local store.
 */
import { logger } from "../logger";
import { buildSignedHeaders, newEventId } from "./deSyncAuth";
import { hubApiBase } from "./techSalesClient";
import {
  csatRatingPath,
  hubPortalCsatRateBodySchema,
  hubPortalCsatResponseSchema,
  hubPortalPurchaseActionResponseSchema,
  hubPortalPurchaseApproveBodySchema,
  hubPortalPurchaseDeclineBodySchema,
  hubPortalPurchaseListResponseSchema,
  hubPortalRoadmapDecideBodySchema,
  hubPortalRoadmapDecideResponseSchema,
  hubPortalRoadmapListResponseSchema,
  purchaseApprovePath,
  purchaseDeclinePath,
  roadmapDecisionPath,
} from "./hubPortalReadsContract";
import { HUB_PORTAL_ROADMAP_PATH, HUB_PORTAL_PURCHASE_APPROVALS_PATH } from "./hubPortalReadsContract";
import type { z } from "zod";

export type HubPortalReadFailure = {
  ok: false;
  reason: "not_configured" | "unreachable" | "refused" | "invalid";
  status?: number;
  code?: string;
};
export type HubPortalReadResult<T> = { ok: true; status: number; data: T } | HubPortalReadFailure;

export interface HubPortalReadsDeps {
  fetch: typeof fetch;
  base: () => string | null;
  secret: () => string;
  timeoutMs: number;
}

export const defaultHubPortalReadsDeps: HubPortalReadsDeps = {
  fetch: (...args) => fetch(...args),
  base: hubApiBase,
  secret: () => (process.env.PORTAL_TO_HUB_SECRET || "").trim(),
  timeoutMs: Number(process.env.HUB_PORTAL_READS_TIMEOUT_MS || 8000),
};

export interface HubPortalTenant {
  accountId: string;
  portalClientId?: string | null;
  contactEmail?: string | null;
}

function query(tenant: HubPortalTenant, extra?: Record<string, string>): string {
  const params = new URLSearchParams();
  params.set("accountId", tenant.accountId);
  if (tenant.portalClientId) params.set("portalClientId", tenant.portalClientId);
  if (extra) {
    for (const [key, value] of Object.entries(extra)) params.set(key, value);
  }
  return `?${params.toString()}`;
}

async function call<S extends z.ZodTypeAny>(
  deps: HubPortalReadsDeps,
  method: "GET" | "POST",
  pathWithQuery: string,
  body: unknown,
  schema: S,
): Promise<HubPortalReadResult<z.infer<S>>> {
  const base = deps.base();
  const secret = deps.secret();
  if (!base || !secret) return { ok: false, reason: "not_configured" };
  const url = `${base.replace(/\/api$/, "")}${pathWithQuery}`;
  const parsedUrl = new URL(url);
  const payload = method === "GET" ? "{}" : JSON.stringify(body);
  const headers = buildSignedHeaders({
    method,
    path: `${parsedUrl.pathname}${parsedUrl.search}`,
    eventId: newEventId(),
    source: "portal",
    body: payload,
    secret,
  });
  let res: Response;
  try {
    res = await deps.fetch(url, {
      method,
      headers: { ...headers, Accept: "application/json" },
      ...(method === "POST" ? { body: payload } : {}),
      signal: AbortSignal.timeout(deps.timeoutMs),
    });
  } catch (err: unknown) {
    const name = err && typeof err === "object" && "name" in err ? String((err as { name: string }).name) : "error";
    logger.warn("Hub portal reads: unreachable", { method, path: parsedUrl.pathname, error: name });
    return { ok: false, reason: "unreachable" };
  }
  const json = await res.json().catch(() => null);
  if (res.status >= 500) {
    logger.warn("Hub portal reads: server error", { method, path: parsedUrl.pathname, status: res.status });
    return { ok: false, reason: "unreachable", status: res.status };
  }
  if (!res.ok) {
    const code = typeof (json as { code?: unknown } | null)?.code === "string" ? (json as { code: string }).code : undefined;
    logger.warn("Hub portal reads: refused", { method, path: parsedUrl.pathname, status: res.status, code });
    return { ok: false, reason: "refused", status: res.status, ...(code ? { code } : {}) };
  }
  const parsed = schema.safeParse(json);
  if (!parsed.success) return { ok: false, reason: "invalid", status: res.status };
  return { ok: true, status: res.status, data: parsed.data };
}

export function getPortalTicketRating(
  tenant: HubPortalTenant,
  ticketId: string,
  deps: HubPortalReadsDeps = defaultHubPortalReadsDeps,
) {
  return call(deps, "GET", `${csatRatingPath(ticketId)}${query(tenant)}`, {}, hubPortalCsatResponseSchema);
}

export function ratePortalTicket(
  tenant: HubPortalTenant,
  ticketId: string,
  body: z.infer<typeof hubPortalCsatRateBodySchema>,
  deps: HubPortalReadsDeps = defaultHubPortalReadsDeps,
) {
  const parsed = hubPortalCsatRateBodySchema.safeParse(body);
  if (!parsed.success) return Promise.resolve({ ok: false as const, reason: "invalid" as const });
  return call(deps, "POST", `${csatRatingPath(ticketId)}${query(tenant)}`, parsed.data, hubPortalCsatResponseSchema);
}

export function listPortalRoadmap(tenant: HubPortalTenant, deps: HubPortalReadsDeps = defaultHubPortalReadsDeps) {
  return call(deps, "GET", `${HUB_PORTAL_ROADMAP_PATH}${query(tenant)}`, {}, hubPortalRoadmapListResponseSchema);
}

export function decidePortalRoadmapItem(
  tenant: HubPortalTenant,
  itemId: string,
  body: z.infer<typeof hubPortalRoadmapDecideBodySchema>,
  deps: HubPortalReadsDeps = defaultHubPortalReadsDeps,
) {
  const parsed = hubPortalRoadmapDecideBodySchema.safeParse(body);
  if (!parsed.success) return Promise.resolve({ ok: false as const, reason: "invalid" as const });
  return call(deps, "POST", `${roadmapDecisionPath(itemId)}${query(tenant)}`, parsed.data, hubPortalRoadmapDecideResponseSchema);
}

export function listPortalPurchaseApprovals(tenant: HubPortalTenant, deps: HubPortalReadsDeps = defaultHubPortalReadsDeps) {
  const email = (tenant.contactEmail || "").trim();
  if (!email) return Promise.resolve({ ok: false as const, reason: "invalid" as const });
  return call(
    deps,
    "GET",
    `${HUB_PORTAL_PURCHASE_APPROVALS_PATH}${query(tenant, { contactEmail: email })}`,
    {},
    hubPortalPurchaseListResponseSchema,
  );
}

export function approvePortalPurchase(
  tenant: HubPortalTenant,
  requestId: string,
  body: z.infer<typeof hubPortalPurchaseApproveBodySchema>,
  deps: HubPortalReadsDeps = defaultHubPortalReadsDeps,
) {
  const email = (tenant.contactEmail || "").trim();
  if (!email) return Promise.resolve({ ok: false as const, reason: "invalid" as const });
  const parsed = hubPortalPurchaseApproveBodySchema.safeParse(body);
  if (!parsed.success) return Promise.resolve({ ok: false as const, reason: "invalid" as const });
  return call(
    deps,
    "POST",
    `${purchaseApprovePath(requestId)}${query(tenant, { contactEmail: email })}`,
    parsed.data,
    hubPortalPurchaseActionResponseSchema,
  );
}

export function declinePortalPurchase(
  tenant: HubPortalTenant,
  requestId: string,
  body: z.infer<typeof hubPortalPurchaseDeclineBodySchema>,
  deps: HubPortalReadsDeps = defaultHubPortalReadsDeps,
) {
  const email = (tenant.contactEmail || "").trim();
  if (!email) return Promise.resolve({ ok: false as const, reason: "invalid" as const });
  const parsed = hubPortalPurchaseDeclineBodySchema.safeParse(body);
  if (!parsed.success) return Promise.resolve({ ok: false as const, reason: "invalid" as const });
  return call(
    deps,
    "POST",
    `${purchaseDeclinePath(requestId)}${query(tenant, { contactEmail: email })}`,
    parsed.data,
    hubPortalPurchaseActionResponseSchema,
  );
}

