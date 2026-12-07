import { describe, expect, it } from "vitest";
import { parseStripeTaxCodes, resolveStripeTaxCode } from "./stripeTaxCodes";
import { agreementsForCart, checkAgreementAcceptances, STORE_ORDER_AGREEMENTS, type StoreOrderAgreement } from "./storeOrderAgreements";

describe("resolveStripeTaxCode", () => {
  it("never sells communications services through Stripe Tax", () => {
    expect(resolveStripeTaxCode({ sku: "X", category: "ucaas_subscriptions" }, { categoryCodes: { ucaas_subscriptions: "txcd_10000000" } })).toEqual({
      ok: false,
      reason: "communications_tax",
    });
  });

  it("prefers the Hub catalog code, then a configured category code, else no code", () => {
    const sources = { hubTaxCodes: { "SKU-1": "txcd_20060017" }, categoryCodes: { professional_services: "txcd_20060048" } };
    expect(resolveStripeTaxCode({ sku: "SKU-1", category: "professional_services" }, sources)).toMatchObject({ ok: true, taxCode: "txcd_20060017", source: "hub_catalog" });
    expect(resolveStripeTaxCode({ sku: "SKU-2", category: "professional_services" }, sources)).toMatchObject({ ok: true, taxCode: "txcd_20060048" });
    expect(resolveStripeTaxCode({ sku: "SKU-3", category: "digital_templates" }, sources)).toEqual({ ok: false, reason: "no_tax_code" });
  });

  it("ignores malformed configuration instead of guessing", () => {
    expect(parseStripeTaxCodes('{"a":"txcd_123","b":"txcd_20060017","c":5}')).toEqual({ b: "txcd_20060017" });
    expect(parseStripeTaxCodes("not json")).toEqual({});
  });
});

describe("store order agreements", () => {
  it("keeps payment closed while any document has no approved version", () => {
    expect(STORE_ORDER_AGREEMENTS.every((a) => a.version === null)).toBe(true);
    const required = agreementsForCart({ hasHardware: false });
    expect(checkAgreementAcceptances(required, [])).toMatchObject({ ok: false, code: "AGREEMENTS_NOT_APPROVED" });
  });

  it("adds the hardware documents only when hardware is in the cart", () => {
    expect(agreementsForCart({ hasHardware: false }).map((a) => a.key)).not.toContain("store-preinstalled-software");
    expect(agreementsForCart({ hasHardware: true }).map((a) => a.key)).toContain("store-preinstalled-software");
  });

  it("requires the exact current version of every applicable document", () => {
    const approved: StoreOrderAgreement[] = STORE_ORDER_AGREEMENTS.map((a) => ({ ...a, version: "2026.12" }));
    const required = agreementsForCart({ hasHardware: false }, approved);
    expect(checkAgreementAcceptances(required, [{ key: "store-terms-of-sale", version: "2026.12" }])).toMatchObject({
      ok: false,
      code: "AGREEMENTS_REQUIRED",
    });
    expect(checkAgreementAcceptances(required, required.map((a) => ({ key: a.key, version: "2026.11" })))).toMatchObject({ ok: false });
    expect(checkAgreementAcceptances(required, required.map((a) => ({ key: a.key, version: "2026.12" })))).toMatchObject({ ok: true });
  });
});
