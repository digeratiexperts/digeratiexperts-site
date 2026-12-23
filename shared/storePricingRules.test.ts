import { describe, expect, it } from "vitest";
import {
  enforceSkuMonthlyMinimum,
  isHardwareOrKitLine,
  recommendServicePath,
  resolveOnboardingForSkus,
} from "./storePricingRules";
import { computeSolutionSnapshot } from "./storeCommerce";
import { storeProducts } from "../client/src/data/storeProducts";
import { formatPrice } from "../client/src/data/storeProducts";

const catalog = storeProducts.map((p) => ({ ...p }));

describe("Hub pricing parity", () => {
  it("enforces Hub monthly minimums per site", () => {
    expect(enforceSkuMonthlyMinimum({ sku: "DE-SVC-MGD-OFFICE-MO", lineMonthly: 165 * 5 }).monthly).toBe(2400);
    expect(enforceSkuMonthlyMinimum({ sku: "DE-SVC-MGD-BUSINESS-MO", lineMonthly: 245 * 10, sites: 2 }).monthly).toBe(5400);
    expect(enforceSkuMonthlyMinimum({ sku: "DE-SVC-ESSENTIALS-MON-MO", lineMonthly: 500, sites: 2 }).monthly).toBe(1000);
    expect(enforceSkuMonthlyMinimum({ sku: "DE-SVC-CUSTOM-BUILDOUT-MO", lineMonthly: 750, sites: 2 }).monthly).toBe(1500);
    expect(enforceSkuMonthlyMinimum({ sku: "DE-SVC-MGD-ENTERPRISE-MO", lineMonthly: 345 * 30 }).monthly).toBe(10350);
    expect(enforceSkuMonthlyMinimum({ sku: "DE-SVC-MGD-IT-MO", lineMonthly: 125 * 2 }).monthly).toBe(1600);
  });

  it("never applies MSP minimums to hardware or kits", () => {
    expect(isHardwareOrKitLine("DE-HW-ENDPOINT-LT-BASE-OT")).toBe(true);
    expect(enforceSkuMonthlyMinimum({ sku: "DE-HW-ENDPOINT-LT-BASE-OT", lineMonthly: 100 }).monthly).toBe(100);
    const hardware = storeProducts.filter((p) => p.sku.startsWith("DE-HW-") && p.isCheckoutEnabled && !p.isContractOnly);
    expect(hardware.length).toBeGreaterThan(0);
    const snap = computeSolutionSnapshot(hardware.map((p) => ({ productId: p.id, sku: p.sku, quantity: 1 })), catalog);
    expect(snap.onboarding?.minimum).toBe(0);
    expect(snap.onboarding?.engagementClass).toBe("hardware_only");
    expect(snap.hardwareSkus?.length).toBe(snap.lines.length);
  });

  it("routes 1–6 user clients to small-client paths and keeps onboarding small", () => {
    expect(recommendServicePath(2).primary).toBe("essentials");
    expect(recommendServicePath(5).primary).toBe("custom_buildout");
    expect(recommendServicePath(8).primary).toBe("proactive_it");
    expect(recommendServicePath(15).primary).toBe("office");
    expect(resolveOnboardingForSkus([{ sku: "DE-SVC-ESSENTIALS-MON-MO" }]).minimum).toBe(1000);
    expect(resolveOnboardingForSkus([{ sku: "DE-SVC-CM-ENDPOINT-CORE-MO" }]).minimum).toBe(500);
    expect(resolveOnboardingForSkus([{ sku: "DE-SVC-CM-ENDPOINT-CORE-MO" }, { sku: "DE-SVC-CM-EMAIL-SEC-MO" }]).engagementClass).toBe("select_services");
    expect(resolveOnboardingForSkus([{ sku: "DE-SVC-CM-ENDPOINT-CORE-MO" }, { sku: "DE-SVC-CM-EMAIL-SEC-MO" }]).minimum).toBe(1250);
    expect(resolveOnboardingForSkus([{ sku: "DE-SVC-CM-ENDPOINT-CORE-MO" }, { sku: "DE-SVC-CM-EMAIL-SEC-MO" }], { monthlyRecurring: 2000 }).minimum).toBe(2000);
    expect(resolveOnboardingForSkus([{ sku: "DE-SVC-MGD-BUSINESS-MO" }], { monthlyRecurring: 10000 }).minimum).toBe(15000);
    expect(resolveOnboardingForSkus([{ sku: "DE-SVC-MGD-BUSINESS-MO" }]).minimum).toBe(8500);
    expect(resolveOnboardingForSkus([{ sku: "DE-DIG-ASMT-DMARC-OT" }]).minimum).toBe(0);
  });

  it("replaces $0 managed placeholders with estimate labels", () => {
    for (const sku of ["DE-SVC-MGD-WORKPLACE-MO", "DE-SVC-MGD-CYBER-MO", "DE-SVC-MGD-BCDR-MO", "DE-SVC-COMANAGED-CUSTOM-MO"]) {
      const product = storeProducts.find((p) => p.sku === sku)!;
      const label = formatPrice(product);
      expect(label).not.toBe("Contact for Quote");
      expect(label).toMatch(/est\./);
      expect(label).not.toMatch(/\$0(\.00)?\b/);
    }
  });

  it("lists Hub small-client on-ramps and small onboarding as estimates", () => {
    const essentials = storeProducts.find((p) => p.sku === "DE-SVC-ESSENTIALS-MON-MO")!;
    const buildout = storeProducts.find((p) => p.sku === "DE-SVC-CUSTOM-BUILDOUT-MO")!;
    expect(essentials.basePrice).toBe(500);
    expect(buildout.basePrice).toBe(750);
    expect(formatPrice(essentials)).toBe("$500/site/mo est.");
    expect(formatPrice(buildout)).toBe("From $750/site/mo est.");
    expect(storeProducts.find((p) => p.sku === "DE-SVC-ONBOARD-SINGLE-OT")!.basePrice).toBe(500);
    expect(storeProducts.find((p) => p.sku === "DE-SVC-ONBOARD-STARTER-OT")!.basePrice).toBe(1000);
    const ids = storeProducts.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
    const skus = storeProducts.map((p) => p.sku);
    expect(new Set(skus).size).toBe(skus.length);
  });
});
