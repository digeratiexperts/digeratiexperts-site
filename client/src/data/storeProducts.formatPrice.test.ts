import { describe, expect, it } from "vitest";
import { formatPrice, storeProducts } from "./storeProducts";

function bySku(sku: string) {
  const product = storeProducts.find((item) => item.sku === sku);
  if (!product) throw new Error(`Missing SKU ${sku}`);
  return product;
}

describe("formatPrice", () => {
  it("owns the UCaaS per-user string without a trailing per-unit label", () => {
    expect(formatPrice(bySku("DE-SVC-UC-SEAT-STD-MO"))).toBe("$24.95 / user / month");
  });

  it("owns the hourly engineering string", () => {
    expect(formatPrice(bySku("DE-SVC-NET-ENG-HR"))).toBe("$175.00 / hour");
  });

  it("owns one-time hardware without a unit suffix", () => {
    expect(formatPrice(bySku("DE-HW-INFRA-UPS-1500-OT"))).toBe("$349.00");
  });

  it("keeps zero-price contract SKUs as a quote", () => {
    expect(formatPrice(bySku("DE-SVC-MGD-WORKPLACE-MO"))).toBe("From $165/user/mo est. · $2,400/mo minimum est.");
  });

  it("lists ZeroTrust Connect and SecureSite Pro as estimates, not checkout prices", () => {
    const zt = bySku("DE-SVC-NET-ZT-CONNECT-MO");
    const pro = bySku("DE-SVC-NET-SECURESITE-PRO-MO");
    expect(formatPrice(zt)).toBe("$29 / user / month, estimate");
    expect(zt.isCheckoutEnabled).toBe(false);
    expect(zt.isContractOnly).toBe(true);
    expect(zt.basePrice).toBe(0);
    expect(zt.priceHref).toBe("/official-network-planner");
    expect(formatPrice(pro)).toBe("Estimate from the planner");
    expect(pro.isCheckoutEnabled).toBe(false);
    expect(pro.isContractOnly).toBe(true);
    expect(pro.basePrice).toBe(0);
    expect(pro.priceHref).toBe("/official-network-planner");
  });

  it("never emits concatenated unit bugs", () => {
    for (const product of storeProducts) {
      const listed = formatPrice(product);
      expect(listed).not.toMatch(/moper|hrper|userper|monthper/i);
    }
  });
});
