import { describe, expect, it } from "vitest";
import { perUserMonthly, planIncludes } from "./storePlanIncludes";

describe("planIncludes", () => {
  it("counts the standard ladder from the plan highlights", () => {
    const office = planIncludes("office");
    const enterprise = planIncludes("enterprise");
    expect(office.included).toHaveLength(4);
    expect(office.total).toBe(10);
    expect(planIncludes("business").included).toHaveLength(7);
    expect(enterprise.included).toHaveLength(10);
    expect(enterprise.higher).toHaveLength(0);
  });

  it("uses the GCC High ladder for GCC High plans", () => {
    const office = planIncludes("office_gcch");
    expect(office.total).toBe(8);
    expect(office.included).toHaveLength(3);
    expect(planIncludes("enterprise_gcch").included).toHaveLength(8);
  });

  it("never lists optional add-ons, roll-up lines or duplicates", () => {
    for (const id of ["office", "business", "enterprise", "office_gcch", "business_gcch", "enterprise_gcch"] as const) {
      const { included, higher } = planIncludes(id);
      const labels = [...included, ...higher].map((i) => i.label);
      expect(labels.some((l) => /optional/i.test(l))).toBe(false);
      expect(labels.some((l) => /^everything in/i.test(l))).toBe(false);
      expect(new Set(labels).size).toBe(labels.length);
    }
  });

  it("names the plan that first includes each higher item", () => {
    const { higher } = planIncludes("office");
    expect(higher[0].fromPlan).toMatch(/Business/);
    expect(higher[higher.length - 1].fromPlan).toMatch(/Enterprise/);
  });
});

describe("perUserMonthly", () => {
  it("spreads the monthly estimate over the team", () => {
    expect(perUserMonthly({ monthlyEstimate: 2400, users: 14 })).toBe(171);
  });
  it("is null when DE prices the plan after review", () => {
    expect(perUserMonthly({ monthlyEstimate: null, users: 10 })).toBeNull();
  });
});
