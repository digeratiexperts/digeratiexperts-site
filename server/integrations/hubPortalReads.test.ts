import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it, vi } from "vitest";
import { signDeSyncRequest } from "./deSyncAuth";
import {
  declinePortalPurchase,
  getPortalTicketRating,
  ratePortalTicket,
} from "./hubPortalReads";
import {
  HUB_PORTAL_CSAT_CONTRACT,
  HUB_PORTAL_CSAT_PATH,
  HUB_PORTAL_PURCHASE_APPROVALS_CONTRACT,
  HUB_PORTAL_PURCHASE_APPROVALS_PATH,
  HUB_PORTAL_PURCHASE_APPROVE_PATH,
  HUB_PORTAL_PURCHASE_DECLINE_PATH,
  HUB_PORTAL_ROADMAP_CONTRACT,
  HUB_PORTAL_ROADMAP_DECISION_PATH,
  HUB_PORTAL_ROADMAP_DECISIONS,
  HUB_PORTAL_ROADMAP_PATH,
  hubPortalCsatRateBodySchema,
  hubPortalCsatRatingSchema,
  hubPortalCsatResponseSchema,
  hubPortalPurchaseActionResponseSchema,
  hubPortalPurchaseApproveBodySchema,
  hubPortalPurchaseDeclineBodySchema,
  hubPortalPurchaseLineSchema,
  hubPortalPurchaseListResponseSchema,
  hubPortalPurchaseRequestSchema,
  hubPortalRoadmapDecideBodySchema,
  hubPortalRoadmapDecideResponseSchema,
  hubPortalRoadmapDecisionSchema,
  hubPortalRoadmapItemSchema,
  hubPortalRoadmapListResponseSchema,
} from "./hubPortalReadsContract";

const fixture = JSON.parse(
  readFileSync(join(dirname(fileURLToPath(import.meta.url)), "deSyncContract.fixture.json"), "utf8"),
) as {
  reads: {
    portalTicketCsat: { signingSample: SigningSample; signingSampleGet: SigningSample; contract: string };
    portalRoadmap: { signingSample: SigningSample; signingSampleGet: SigningSample; contract: string };
    portalPurchaseApprovals: { signingSample: SigningSample; signingSampleGet: SigningSample; contract: string };
  };
};

type SigningSample = {
  method: string;
  path: string;
  timestamp: string;
  eventId: string;
  body: string;
  secret: string;
  signature: string;
};

describe("Hub portal read signing samples", () => {
  it("matches reads.portalTicketCsat", () => {
    const sample = fixture.reads.portalTicketCsat.signingSample;
    expect(fixture.reads.portalTicketCsat.contract).toBe(HUB_PORTAL_CSAT_CONTRACT);
    expect(hubPortalCsatRateBodySchema.safeParse(JSON.parse(sample.body)).success).toBe(true);
    expect(signDeSyncRequest(sample)).toBe(sample.signature);
  });

  it("matches reads.portalRoadmap", () => {
    const sample = fixture.reads.portalRoadmap.signingSample;
    expect(fixture.reads.portalRoadmap.contract).toBe(HUB_PORTAL_ROADMAP_CONTRACT);
    expect(hubPortalRoadmapDecideBodySchema.safeParse(JSON.parse(sample.body)).success).toBe(true);
    expect(signDeSyncRequest(sample)).toBe(sample.signature);
  });

  it("matches reads.portalPurchaseApprovals", () => {
    const sample = fixture.reads.portalPurchaseApprovals.signingSample;
    expect(fixture.reads.portalPurchaseApprovals.contract).toBe(HUB_PORTAL_PURCHASE_APPROVALS_CONTRACT);
    expect(hubPortalPurchaseDeclineBodySchema.safeParse(JSON.parse(sample.body)).success).toBe(true);
    expect(signDeSyncRequest(sample)).toBe(sample.signature);
  });
});

describe("Hub portal GET signing samples", () => {
  it("matches reads.portalTicketCsat GET", () => {
    const sample = fixture.reads.portalTicketCsat.signingSampleGet;
    expect(sample.method).toBe("GET");
    expect(sample.body).toBe("{}");
    expect(signDeSyncRequest(sample)).toBe(sample.signature);
  });

  it("matches reads.portalRoadmap GET", () => {
    const sample = fixture.reads.portalRoadmap.signingSampleGet;
    expect(sample.method).toBe("GET");
    expect(sample.body).toBe("{}");
    expect(signDeSyncRequest(sample)).toBe(sample.signature);
  });

  it("matches reads.portalPurchaseApprovals GET", () => {
    const sample = fixture.reads.portalPurchaseApprovals.signingSampleGet;
    expect(sample.method).toBe("GET");
    expect(sample.body).toBe("{}");
    expect(signDeSyncRequest(sample)).toBe(sample.signature);
  });
});

describe("hub portal read client", () => {
  it("signs a CSAT GET over {} and does not send a body", async () => {
    const fetchImpl = vi.fn(async (url: string, init: RequestInit) => {
      expect(init.method).toBe("GET");
      expect(init.body).toBeUndefined();
      const headers = new Headers(init.headers);
      const parsed = new URL(url);
      expect(parsed.pathname).toBe("/api/webhooks/portal/tickets/1201/rating");
      expect(
        signDeSyncRequest({
          method: "GET",
          path: `${parsed.pathname}${parsed.search}`,
          timestamp: headers.get("X-DE-Timestamp")!,
          eventId: headers.get("X-DE-Event-ID")!,
          body: "{}",
          secret: "test-secret",
        }),
      ).toBe(headers.get("X-DE-Signature"));
      return new Response(
        JSON.stringify({
          contract: HUB_PORTAL_CSAT_CONTRACT,
          ticketId: 1201,
          canRate: true,
          rating: null,
        }),
        { status: 200 },
      );
    });

    const result = await getPortalTicketRating(
      { accountId: "41", portalClientId: "client-1" },
      "1201",
      { fetch: fetchImpl as unknown as typeof fetch, base: () => "https://hub.example.com/api", secret: () => "test-secret", timeoutMs: 1000 },
    );
    expect(result.ok).toBe(true);
  });

  it("signs a CSAT rating with the portal scheme", async () => {
    const fetchImpl = vi.fn(async (url: string, init: RequestInit) => {
      const headers = new Headers(init.headers);
      const parsed = new URL(url);
      expect(parsed.pathname).toBe("/api/webhooks/portal/tickets/1201/rating");
      expect(parsed.searchParams.get("accountId")).toBe("41");
      expect(parsed.searchParams.get("portalClientId")).toBe("client-1");
      expect(
        signDeSyncRequest({
          method: "POST",
          path: `${parsed.pathname}${parsed.search}`,
          timestamp: headers.get("X-DE-Timestamp")!,
          eventId: headers.get("X-DE-Event-ID")!,
          body: String(init.body),
          secret: "test-secret",
        }),
      ).toBe(headers.get("X-DE-Signature"));
      expect(headers.get("X-DE-Source")).toBe("portal");
      expect(JSON.parse(String(init.body))).toEqual({ rating: 5, comment: "Fixed fast, thank you." });
      return new Response(
        JSON.stringify({
          contract: HUB_PORTAL_CSAT_CONTRACT,
          ticketId: 1201,
          canRate: false,
          rating: { rating: 5, comment: "Fixed fast, thank you.", at: "2026-11-21T16:00:00.000Z" },
        }),
        { status: 200 },
      );
    });

    const result = await ratePortalTicket(
      { accountId: "41", portalClientId: "client-1" },
      "1201",
      { rating: 5, comment: "Fixed fast, thank you." },
      { fetch: fetchImpl as unknown as typeof fetch, base: () => "https://hub.example.com/api", secret: () => "test-secret", timeoutMs: 1000 },
    );
    expect(result.ok).toBe(true);
  });

  it("requires contactEmail on purchase-approval calls and signs the decline sample path", async () => {
    const missing = await declinePortalPurchase(
      { accountId: "41" },
      "3107",
      { actorName: "Sample Office Manager", reason: "We will reuse the spare laptops first.", sentAt: "2026-11-23T07:30:00.000Z" },
      { fetch: vi.fn() as unknown as typeof fetch, base: () => "https://hub.example.com/api", secret: () => "test-secret", timeoutMs: 1000 },
    );
    expect(missing).toEqual({ ok: false, reason: "invalid" });

    const fetchImpl = vi.fn(async (url: string, init: RequestInit) => {
      const parsed = new URL(url);
      expect(parsed.pathname).toBe("/api/webhooks/portal/purchase-approvals/3107/decline");
      expect(parsed.searchParams.get("contactEmail")).toBe("owner@example.com");
      const headers = new Headers(init.headers);
      expect(
        signDeSyncRequest({
          method: "POST",
          path: `${parsed.pathname}${parsed.search}`,
          timestamp: headers.get("X-DE-Timestamp")!,
          eventId: headers.get("X-DE-Event-ID")!,
          body: String(init.body),
          secret: "test-secret",
        }),
      ).toBe(headers.get("X-DE-Signature"));
      return new Response(
        JSON.stringify({
          contract: HUB_PORTAL_PURCHASE_APPROVALS_CONTRACT,
          created: true,
          request: { id: 3107, title: "Laptops", status: "declined" },
        }),
        { status: 200 },
      );
    });
    const result = await declinePortalPurchase(
      { accountId: "41", contactEmail: "owner@example.com" },
      "3107",
      { actorName: "Sample Office Manager", reason: "We will reuse the spare laptops first.", sentAt: "2026-11-23T07:30:00.000Z" },
      { fetch: fetchImpl as unknown as typeof fetch, base: () => "https://hub.example.com/api", secret: () => "test-secret", timeoutMs: 1000 },
    );
    expect(result.ok).toBe(true);
  });
});


describe("fixture contract pins", () => {
  it("pins CSAT paths, body, rating fields and auth", () => {
    const read = fixture.reads.portalTicketCsat as typeof fixture.reads.portalTicketCsat & {
      direction: string;
      auth: unknown;
      operations: { get: { method: string; path: string; query: { required: string[]; optional: string[] }; responseFields: string[] }; rate: { method: string; path: string; query: { required: string[]; optional: string[] }; bodyFields: string[]; responseFields: string[] } };
      ratingFields: string[];
      scale: { min: number; max: number };
      commentMax: number;
      rateableStatuses: string[];
    };
    expect(read.direction).toBe("portal_to_hub");
    expect(read.auth).toEqual({ source: "portal", scopedSecretEnv: "PORTAL_TO_HUB_SECRET", signsQuery: true, legacySecret: "refused" });
    expect([read.operations.get.method, read.operations.get.path]).toEqual(["GET", HUB_PORTAL_CSAT_PATH]);
    expect([read.operations.rate.method, read.operations.rate.path]).toEqual(["POST", HUB_PORTAL_CSAT_PATH]);
    expect(read.operations.get.query).toEqual({ required: ["accountId"], optional: ["portalClientId"] });
    expect(Object.keys(hubPortalCsatRateBodySchema.shape).sort()).toEqual([...read.operations.rate.bodyFields].sort());
    expect(Object.keys(hubPortalCsatResponseSchema.shape).sort()).toEqual([...read.operations.rate.responseFields].sort());
    expect(Object.keys(hubPortalCsatRatingSchema.shape).sort()).toEqual([...read.ratingFields].sort());
    expect(read.scale).toEqual({ min: 1, max: 5 });
    expect(read.commentMax).toBe(1000);
    expect(read.rateableStatuses).toEqual(["resolved", "closed"]);
  });

  it("pins roadmap paths, decisions and item fields", () => {
    const read = fixture.reads.portalRoadmap as typeof fixture.reads.portalRoadmap & {
      direction: string;
      auth: unknown;
      operations: { list: { method: string; path: string; query: { required: string[]; optional: string[] }; responseFields: string[] }; decide: { method: string; path: string; query: { required: string[]; optional: string[] }; bodyFields: string[]; responseFields: string[] } };
      itemFields: string[];
      decisionFields: string[];
      decisions: string[];
    };
    expect(read.direction).toBe("portal_to_hub");
    expect(read.auth).toEqual({ source: "portal", scopedSecretEnv: "PORTAL_TO_HUB_SECRET", signsQuery: true, legacySecret: "refused" });
    expect([read.operations.list.method, read.operations.list.path]).toEqual(["GET", HUB_PORTAL_ROADMAP_PATH]);
    expect([read.operations.decide.method, read.operations.decide.path]).toEqual(["POST", HUB_PORTAL_ROADMAP_DECISION_PATH]);
    expect(Object.keys(hubPortalRoadmapListResponseSchema.shape).sort()).toEqual([...read.operations.list.responseFields].sort());
    expect(Object.keys(hubPortalRoadmapDecideResponseSchema.shape).sort()).toEqual([...read.operations.decide.responseFields].sort());
    expect(Object.keys(hubPortalRoadmapDecideBodySchema.shape).sort()).toEqual([...read.operations.decide.bodyFields].sort());
    expect(Object.keys(hubPortalRoadmapItemSchema.shape).sort()).toEqual([...read.itemFields].sort());
    expect(Object.keys(hubPortalRoadmapDecisionSchema.shape).sort()).toEqual([...read.decisionFields].sort());
    expect([...HUB_PORTAL_ROADMAP_DECISIONS]).toEqual(read.decisions);
  });

  it("pins purchase-approval paths and fields", () => {
    const read = fixture.reads.portalPurchaseApprovals as typeof fixture.reads.portalPurchaseApprovals & {
      direction: string;
      auth: unknown;
      operations: {
        list: { method: string; path: string; query: { required: string[]; optional: string[] }; responseFields: string[] };
        approve: { method: string; path: string; query: { required: string[]; optional: string[] }; bodyFields: string[]; responseFields: string[] };
        decline: { method: string; path: string; query: { required: string[]; optional: string[] }; bodyFields: string[]; responseFields: string[] };
      };
      requestFields: string[];
      lineFields: string[];
    };
    expect(read.direction).toBe("portal_to_hub");
    expect(read.auth).toEqual({ source: "portal", scopedSecretEnv: "PORTAL_TO_HUB_SECRET", signsQuery: true, legacySecret: "refused" });
    expect([read.operations.list.method, read.operations.list.path]).toEqual(["GET", HUB_PORTAL_PURCHASE_APPROVALS_PATH]);
    expect([read.operations.approve.method, read.operations.approve.path]).toEqual(["POST", HUB_PORTAL_PURCHASE_APPROVE_PATH]);
    expect([read.operations.decline.method, read.operations.decline.path]).toEqual(["POST", HUB_PORTAL_PURCHASE_DECLINE_PATH]);
    expect(read.operations.list.query.required).toEqual(["accountId", "contactEmail"]);
    expect(Object.keys(hubPortalPurchaseListResponseSchema.shape).sort()).toEqual([...read.operations.list.responseFields].sort());
    expect(Object.keys(hubPortalPurchaseApproveBodySchema.shape).sort()).toEqual([...read.operations.approve.bodyFields].sort());
    expect(Object.keys(hubPortalPurchaseDeclineBodySchema.shape).sort()).toEqual([...read.operations.decline.bodyFields].sort());
    expect(Object.keys(hubPortalPurchaseActionResponseSchema.shape).sort()).toEqual([...read.operations.approve.responseFields].sort());
    expect(Object.keys(hubPortalPurchaseRequestSchema.shape).sort()).toEqual([...read.requestFields].sort());
    expect(Object.keys(hubPortalPurchaseLineSchema.shape).sort()).toEqual([...read.lineFields].sort());
  });
});
