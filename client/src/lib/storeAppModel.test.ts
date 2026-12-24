import { describe, expect, it } from "vitest";
import {
  STORE_GOALS,
  STORE_INDUSTRIES,
  STORE_KITS,
  STORE_SERVICE_ADDONS,
  buildSolutionRequestPayload,
  calculateStoreEstimate,
  defaultStoreAppState,
  readStoreAppState,
  recommendedPlanFor,
  smallComplianceTeamNote,
  syncPlanWithGcch,
  validateQuoteContact,
  visibleStorePlans,
} from "./storeAppModel";

describe("storeAppModel", () => {
  it("computes canonical ProActive Business site minimum for 15 users / 1 site", () => {
    const state = defaultStoreAppState();
    const est = calculateStoreEstimate(state);
    expect(est.plan.id).toBe("business");
    expect(est.seatTotal).toBe(3675);
    expect(est.siteMinTotal).toBe(5400);
    expect(est.minimumApplies).toBe(true);
    expect(est.monthlyEstimate).toBe(5400);
    expect(est.annualEstimate).toBe(64800);
  });

  it("uses per-user total when seats exceed the site minimum", () => {
    const state = { ...defaultStoreAppState(), users: 30, sites: 1, planId: "business" as const };
    const est = calculateStoreEstimate(state);
    expect(est.seatTotal).toBe(7350);
    expect(est.minimumApplies).toBe(false);
    expect(est.monthlyEstimate).toBe(7350);
    expect(est.annualEstimate).toBe(88200);
  });

  it("keeps the ProActive monthly minimum account-level across multiple sites", () => {
    const state = { ...defaultStoreAppState(), users: 20, sites: 2, planId: "office" as const };
    const est = calculateStoreEstimate(state);
    expect(est.seatTotal).toBe(3300);
    expect(est.siteMinTotal).toBe(2400);
    expect(est.minimumApplies).toBe(false);
    expect(est.monthlyEstimate).toBe(3300);
  });

  it("quotes 2 sites and 30 users on ProActive Business at the per-user total", () => {
    const state = { ...defaultStoreAppState(), users: 30, sites: 2, planId: "business" as const };
    const est = calculateStoreEstimate(state);
    expect(est.seatTotal).toBe(7350);
    expect(est.siteMinTotal).toBe(5400);
    expect(est.minimumApplies).toBe(false);
    expect(est.monthlyEstimate).toBe(7350);
  });

  it("keeps GCCH tiers strictly hidden unless gcchEnabled is true", () => {
    const standard = visibleStorePlans(false);
    expect(standard.every((p) => !p.isGcch)).toBe(true);
    expect(standard.map((p) => p.id)).toEqual(["office", "business", "enterprise"]);

    const gcch = visibleStorePlans(true);
    expect(gcch.every((p) => p.isGcch)).toBe(true);
    expect(gcch.map((p) => p.id)).toEqual(["office_gcch", "business_gcch", "enterprise_gcch"]);

    const toggled = syncPlanWithGcch(defaultStoreAppState(), true);
    expect(toggled.planId).toBe("business_gcch");
    const est = calculateStoreEstimate(toggled);
    expect(est.monthlyEstimate).toBeNull();
    expect(est.hasCustomPricedItems).toBe(true);
  });

  it("includes 24/7 MDR only in Enterprise / Enterprise GCCH", () => {
    for (const flag of [false, true]) {
      for (const plan of visibleStorePlans(flag)) {
        if (plan.baseTier === "enterprise") {
          expect(plan.mdrIncluded).toBe(true);
        } else {
          expect(plan.mdrIncluded).toBe(false);
        }
      }
    }
  });

  it("recommends the right tier based on team, sites, and industry", () => {
    expect(
      recommendedPlanFor({ users: 8, sites: 1, industry: "nonprofits", goals: ["downtime"], gcchEnabled: false }),
    ).toBe("office");
    expect(
      recommendedPlanFor({ users: 10, sites: 1, industry: "law-firms", goals: ["downtime"], gcchEnabled: false }),
    ).toBe("office");
    expect(
      recommendedPlanFor({ users: 15, sites: 1, industry: "law-firms", goals: ["downtime"], gcchEnabled: false }),
    ).toBe("business");
    expect(
      recommendedPlanFor({ users: 45, sites: 1, industry: "real-estate", goals: ["downtime"], gcchEnabled: false }),
    ).toBe("enterprise");
    expect(
      recommendedPlanFor({ users: 45, sites: 1, industry: "real-estate", goals: ["downtime"], gcchEnabled: true }),
    ).toBe("enterprise_gcch");
  });

  it("rejects blocked store states with the canonical notice", () => {
    const err = validateQuoteContact({
      fullName: "Jordan Rivera",
      email: "jordan@acmelaw.com",
      company: "Acme Law PLLC",
      phone: "480-555-0199",
      serviceState: "CA",
      notes: "",
    });
    expect(err).toContain("California, New York, Massachusetts, or Hawaii");
  });

  it("builds a complete /api/public/solutions/request payload", () => {
    const payload = buildSolutionRequestPayload(
      defaultStoreAppState(),
      {
        fullName: "Jordan Rivera",
        email: "jordan@acmelaw.com",
        company: "Acme Law PLLC",
        phone: "480-555-0199",
        serviceState: "AZ",
        notes: "Need smooth cutover next month.",
      },
      "idem-123",
    );
    expect(payload.serviceState).toBe("AZ");
    expect(payload.selectedNeeds.length).toBeGreaterThan(0);
    expect(payload.deliveryPreference).toBe("standalone");
    expect(payload.environment.firstName).toBe("Jordan");
    expect(payload.environment.lastName).toBe("Rivera");
    expect(payload.environment.accountType).toBe("business");
    expect(payload.notes).toContain("ProActive Business");
    expect(payload.notes).toContain("Estimates only");
  });

  it("contains zero vendor names, zero VPN references, and no standalone Digerati", () => {
    const allText = JSON.stringify({
      goals: STORE_GOALS,
      industries: STORE_INDUSTRIES,
      standard: visibleStorePlans(false),
      gcch: visibleStorePlans(true),
      addons: STORE_SERVICE_ADDONS,
      kits: STORE_KITS,
    });
    expect(allText).not.toMatch(/\b(Blackpoint|Todyl|Pax8|SentinelOne|CrowdStrike|Datto|Kaseya|ConnectWise|VPN)\b/i);
    expect(allText).not.toMatch(/\bDigerati\b(?! Experts)/);
  });

  it("always opens on Step 1 of the Guided Build even when a later step was saved", () => {
    const store = new Map<string, string>();
    const fakeWindow = {
      localStorage: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => void store.set(k, v),
      },
    };
    const g = globalThis as { window?: unknown };
    const previous = g.window;
    g.window = fakeWindow;
    try {
      store.set(
        "de_store_app_v1",
        JSON.stringify({ ...defaultStoreAppState(), mode: "kits", step: 5, users: 20, sites: 2, industry: "cpa-firms" }),
      );
      const loaded = readStoreAppState();
      expect(loaded.step).toBe(1);
      expect(loaded.mode).toBe("guided");
      // Saved selections are still restored.
      expect(loaded.users).toBe(20);
      expect(loaded.sites).toBe(2);
      expect(loaded.industry).toBe("cpa-firms");
    } finally {
      if (previous === undefined) delete g.window;
      else g.window = previous;
    }
  });

  it("starts regulated or compliance teams under 15 people on Office and says where compliance reporting starts", () => {
    expect(
      recommendedPlanFor({ users: 10, sites: 1, industry: "cpa-firms", goals: ["compliance"], gcchEnabled: false }),
    ).toBe("office");
    expect(
      recommendedPlanFor({ users: 14, sites: 1, industry: "medical-practices", goals: [], gcchEnabled: true }),
    ).toBe("office_gcch");
    const small = { ...defaultStoreAppState(), users: 10, industry: "cpa-firms" as const, planId: "office" as const };
    expect(smallComplianceTeamNote(small)).toBe("Compliance reporting starts at ProActive Business.");
    expect(smallComplianceTeamNote({ ...small, planId: "business" as const })).toBeNull();
    expect(
      smallComplianceTeamNote({ ...small, industry: "real-estate" as const, goals: ["downtime"] }),
    ).toBeNull();
  });
});
