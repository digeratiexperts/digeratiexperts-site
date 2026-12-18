import { describe, expect, it } from "vitest";
import { pricing } from "@/data/pricing";
import { TIER_ORDER } from "@/lib/proactiveCoverage";
import { baseEstimate, displayEstimate, estimateQuery, journeyContext, readCount, readEstimate } from "./estimateJourney";

const usd = (amount: number) => "$" + amount.toLocaleString("en-US");

describe("ProActive pricing handoff", () => {
  it.each(TIER_ORDER)("round-trips %s and uses the higher of user and site totals at current rates", (plan) => {
    const tier = pricing[plan];
    for (const users of [1, 5, 10, 63, 200]) {
      for (const sites of [1, 2, 6]) {
        const seats = plan === "it" || plan === "office" ? Math.max(5, users) : users;
        const expected = Math.max(tier.user * seats, tier.monthlyMin * sites);
        for (const coverage of ["business", "extended", "always-on"] as const) {
          for (const compliance of ["standard", "regulated", "governance"] as const) {
            const input = { plan, users, sites, coverage, compliance };
            expect(readEstimate(new URLSearchParams(estimateQuery(input)))).toEqual(input);
            expect(displayEstimate(input)).toMatchObject({
              monthly: usd(expected), userTotal: usd(tier.user * seats), siteTotal: usd(tier.monthlyMin * sites),
            });
          }
        }
      }
    }
  });

  it("retains only public inputs and ignores a supplied total and contact details", () => {
    const query = new URLSearchParams("plan=office&users=15&sites=2&total=1&email=example%40example.org&ref=DE-TEST");
    const value = readEstimate(query)!;
    expect(value).toEqual({ ...baseEstimate, plan: "office", users: 15, sites: 2 });
    expect(displayEstimate(value).monthly).toBe(usd(2 * pricing.office.monthlyMin));
    expect([...new URLSearchParams(estimateQuery(value)).keys()].sort()).toEqual(
      ["compliance", "coverage", "plan", "sites", "users"],
    );
  });

  it("rejects missing, malformed and out-of-range inputs", () => {
    for (const invalid of [null, "", "0", "-1", "1.5", "1e2", " 2", "Infinity", "1000000000"]) {
      expect(readCount(invalid)).toBeNull();
    }
    const input = new URLSearchParams(estimateQuery(baseEstimate));
    for (const key of ["plan", "users", "sites", "coverage", "compliance"]) {
      const bad = new URLSearchParams(input);
      bad.set(key, "constructor");
      expect(readEstimate(bad)).toBeNull();
    }
    input.delete("sites");
    expect(readEstimate(input)).toBeNull();
  });

  it("keeps known industry context ahead of a topic and never echoes arbitrary labels", () => {
    for (const industry of ["law", "accounting", "healthcare", "property", "nonprofits", "veterinary"]) {
      const context = journeyContext(new URLSearchParams({ industry, topic: "pricing" }));
      expect(context.query).toBe("&industry=" + industry);
      expect(context.focus).toBeTruthy();
    }
    expect(journeyContext(new URLSearchParams("topic=co-managed-it")).query).toBe("&topic=co-managed-it");
    const fallback = journeyContext(new URLSearchParams());
    for (const value of ["__proto__", "constructor", "someone@example.org", "<b>unknown</b>"]) {
      expect(journeyContext(new URLSearchParams({ topic: value, industry: value }))).toEqual(fallback);
    }
  });
});
