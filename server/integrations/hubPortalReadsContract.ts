/**
 * Portal CSAT, roadmap and purchase-approval contracts already on the Hub
 * (reads.portalTicketCsat, reads.portalRoadmap, reads.portalPurchaseApprovals).
 * Signed portal_to_hub with PORTAL_TO_HUB_SECRET only.
 */
import { z } from "zod";

export const HUB_PORTAL_CSAT_CONTRACT = "de.hub.portal-ticket-csat/v1";
export const HUB_PORTAL_ROADMAP_CONTRACT = "de.hub.portal-roadmap/v1";
export const HUB_PORTAL_PURCHASE_APPROVALS_CONTRACT = "de.hub.portal-purchase-approvals/v1";

export const HUB_PORTAL_CSAT_PATH = "/api/webhooks/portal/tickets/:ticketId/rating";
export const HUB_PORTAL_ROADMAP_PATH = "/api/webhooks/portal/roadmap";
export const HUB_PORTAL_ROADMAP_DECISION_PATH = "/api/webhooks/portal/roadmap/items/:itemId/decision";
export const HUB_PORTAL_PURCHASE_APPROVALS_PATH = "/api/webhooks/portal/purchase-approvals";
export const HUB_PORTAL_PURCHASE_APPROVE_PATH = "/api/webhooks/portal/purchase-approvals/:requestId/approve";
export const HUB_PORTAL_PURCHASE_DECLINE_PATH = "/api/webhooks/portal/purchase-approvals/:requestId/decline";

export const PORTAL_HUB_READS_SOURCE_ENV = "PORTAL_HUB_READS_SOURCE";

export function portalHubReadsEnabled(
  env: NodeJS.ProcessEnv | Record<string, string | undefined> = process.env,
): boolean {
  return (env[PORTAL_HUB_READS_SOURCE_ENV] || "").trim().toLowerCase() === "hub";
}

export const hubPortalCsatRateBodySchema = z.object({
  rating: z.number().int().min(1).max(5),
  comment: z.string().max(1000).optional(),
});

export const hubPortalCsatRatingSchema = z.object({
  rating: z.number().int().min(1).max(5),
  comment: z.string().max(1000).nullable().optional(),
  at: z.string(),
});

export const hubPortalCsatResponseSchema = z.object({
  contract: z.literal(HUB_PORTAL_CSAT_CONTRACT),
  ticketId: z.union([z.string(), z.number()]),
  canRate: z.boolean(),
  rating: hubPortalCsatRatingSchema.nullable(),
});

export const HUB_PORTAL_ROADMAP_DECISIONS = ["approve", "reject", "hold"] as const;

export const hubPortalRoadmapDecideBodySchema = z.object({
  decision: z.enum(HUB_PORTAL_ROADMAP_DECISIONS),
  decidedByName: z.string(),
  decidedByContactId: z.string(),
  note: z.string().optional(),
});

export const hubPortalRoadmapDecisionSchema = z.object({
  decision: z.enum(HUB_PORTAL_ROADMAP_DECISIONS),
  decidedByName: z.string().optional(),
  channel: z.string().optional(),
  at: z.string().optional(),
});

export const hubPortalRoadmapItemSchema = z.object({
  id: z.union([z.string(), z.number()]),
  title: z.string(),
  category: z.string().optional(),
  quarter: z.string().nullable().optional(),
  budgetUsd: z.number().nullable().optional(),
  budgetBasis: z.string().nullable().optional(),
  status: z.string(),
  canDecide: z.boolean().optional(),
  latestDecision: hubPortalRoadmapDecisionSchema.nullable().optional(),
  decisions: z.array(hubPortalRoadmapDecisionSchema).optional(),
});

export const hubPortalRoadmapListResponseSchema = z.object({
  contract: z.literal(HUB_PORTAL_ROADMAP_CONTRACT),
  accountId: z.union([z.string(), z.number()]),
  items: z.array(hubPortalRoadmapItemSchema),
});

export const hubPortalRoadmapDecideResponseSchema = z.object({
  contract: z.literal(HUB_PORTAL_ROADMAP_CONTRACT),
  accountId: z.union([z.string(), z.number()]),
  item: hubPortalRoadmapItemSchema,
});

export const hubPortalPurchaseApproveBodySchema = z.object({
  actorName: z.string(),
  sentAt: z.string(),
});

export const hubPortalPurchaseDeclineBodySchema = z.object({
  actorName: z.string(),
  reason: z.string(),
  sentAt: z.string(),
});

export const hubPortalPurchaseLineSchema = z.object({
  kind: z.string(),
  description: z.string(),
  quantity: z.number(),
  unitPrice: z.number().optional(),
  lineTotal: z.number().optional(),
});

export const hubPortalPurchaseRequestSchema = z.object({
  id: z.union([z.string(), z.number()]),
  title: z.string(),
  reason: z.string().optional(),
  neededBy: z.string().nullable().optional(),
  status: z.string(),
  statusWords: z.string().optional(),
  shipTo: z.string().optional(),
  shipToWords: z.string().optional(),
  lines: z.array(hubPortalPurchaseLineSchema).optional(),
  priceTotal: z.number().optional(),
  sentAt: z.string().optional(),
  decidedAt: z.string().nullable().optional(),
  decidedByName: z.string().nullable().optional(),
  declineReason: z.string().nullable().optional(),
});

export const hubPortalPurchaseListResponseSchema = z.object({
  contract: z.literal(HUB_PORTAL_PURCHASE_APPROVALS_CONTRACT),
  accountId: z.union([z.string(), z.number()]),
  generatedAt: z.string(),
  requests: z.array(hubPortalPurchaseRequestSchema),
});

export const hubPortalPurchaseActionResponseSchema = z.object({
  contract: z.literal(HUB_PORTAL_PURCHASE_APPROVALS_CONTRACT),
  created: z.boolean().optional(),
  request: hubPortalPurchaseRequestSchema,
});

export function csatRatingPath(ticketId: string): string {
  return `/api/webhooks/portal/tickets/${encodeURIComponent(ticketId)}/rating`;
}

export function roadmapDecisionPath(itemId: string): string {
  return `/api/webhooks/portal/roadmap/items/${encodeURIComponent(itemId)}/decision`;
}

export function purchaseApprovePath(requestId: string): string {
  return `/api/webhooks/portal/purchase-approvals/${encodeURIComponent(requestId)}/approve`;
}

export function purchaseDeclinePath(requestId: string): string {
  return `/api/webhooks/portal/purchase-approvals/${encodeURIComponent(requestId)}/decline`;
}
