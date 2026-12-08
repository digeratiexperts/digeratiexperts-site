import { describe, expect, it } from "vitest";
import {
  CA_BATTERY_FEE_EXPLANATION,
  CA_EWASTE_FEE_EXPLANATION,
  CART_QUOTE_ONLY_COPY,
  HARDWARE_QUOTE_ONLY_COPY,
  SALES_TAX_EXPLANATION,
  feeExplanation,
  feeNote,
  isCaBatteryFee,
  isCaEwasteFee,
  isCaRecyclingFee,
} from "./storePay";

describe("store pay buyer copy", () => {
  it("explains sales tax without naming a rate or tax code", () => {
    expect(SALES_TAX_EXPLANATION).toMatch(/calculated from the address/i);
    expect(SALES_TAX_EXPLANATION).not.toMatch(/\d+%/);
    expect(SALES_TAX_EXPLANATION.toLowerCase()).not.toContain("txcd_");
    expect(CART_QUOTE_ONLY_COPY).toContain("Request a quote");
    expect(HARDWARE_QUOTE_ONLY_COPY).toContain("Digerati Experts");
    expect(HARDWARE_QUOTE_ONLY_COPY).not.toMatch(/Digerati(?! Experts)/);
  });

  it("explains a California battery fee only when the Hub returned that fee", () => {
    const battery = { kind: "ca_battery_fee", region: "CA", label: "California battery fee" };
    const ewaste = { kind: "ca_electronic_waste_fee", region: "CA", label: "California electronic waste fee" };
    expect(isCaBatteryFee(battery)).toBe(true);
    expect(isCaEwasteFee(battery)).toBe(false);
    expect(isCaEwasteFee(ewaste)).toBe(true);
    expect(isCaBatteryFee(ewaste)).toBe(false);
    expect(isCaRecyclingFee(battery)).toBe(true);
    expect(isCaRecyclingFee({ kind: "", region: "CA", label: "Electronic waste recycling fee" })).toBe(true);
    expect(isCaRecyclingFee({ kind: "co_retail_delivery_fee", region: "CO", label: "Retail delivery fees" })).toBe(false);
    expect(feeExplanation(battery)).toBe(CA_BATTERY_FEE_EXPLANATION);
    expect(feeExplanation(ewaste)).toBe(CA_EWASTE_FEE_EXPLANATION);
    expect(feeExplanation({ kind: "co_retail_delivery_fee", region: "CO", label: "Retail delivery fees" })).toBeNull();
    expect(CA_BATTERY_FEE_EXPLANATION).toContain("sealed battery");
    expect(CA_BATTERY_FEE_EXPLANATION).toContain("quoted for this order");
    expect(CA_EWASTE_FEE_EXPLANATION).toContain("video display");
    expect(CA_BATTERY_FEE_EXPLANATION).not.toMatch(/\$\d/);
    expect(CA_EWASTE_FEE_EXPLANATION).not.toMatch(/\$\d/);
    expect(feeNote("below_threshold")).toBe("Not charged: order is under the minimum");
  });
});
