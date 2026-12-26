import { describe, expect, it } from "vitest";
import { getStorePlan } from "./storeAppModel";
import { firstMonthTrustItem, storeTrustItems } from "./storeTrustRow";

describe("store trust row", () => {
  it("offers money back only where MSA 6.5 covers the plan", () => {
    expect(firstMonthTrustItem(getStorePlan("office")).title).toBe("30-day money back");
    expect(firstMonthTrustItem(getStorePlan("business")).title).toBe("30-day money back");
    expect(firstMonthTrustItem(getStorePlan("enterprise")).title).toBe("30-day evaluation");
    expect(firstMonthTrustItem(getStorePlan("office_gcch")).title).toBe("30-day evaluation");
  });

  it("keeps to three items and avoids words the Store does not use", () => {
    const items = storeTrustItems(getStorePlan("business"));
    expect(items).toHaveLength(3);
    const text = items.map((i) => i.title + " " + i.detail).join(" ");
    expect(text).not.toMatch(/guarantee|\bSLA\b|discount|\d+\s*%/i);
    expect(text).toContain("Chandler, AZ");
  });
});
