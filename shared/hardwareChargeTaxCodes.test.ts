import { describe, expect, it } from "vitest";
import { hardwareChargeTaxCodes } from "./stripeTaxCodes";
import { STORE_ORDER_AGREEMENTS, agreementsForCart } from "./storeOrderAgreements";

describe("hardwareChargeTaxCodes", () => {
  it("needs both codes, in Stripe's format, and never guesses one", () => {
    expect(hardwareChargeTaxCodes({})).toEqual({ ok: false, missing: ["STRIPE_SHIPPING_TAX_CODE", "STRIPE_FEE_TAX_CODE"] });
    expect(hardwareChargeTaxCodes({ STRIPE_SHIPPING_TAX_CODE: "txcd_92010001" })).toEqual({ ok: false, missing: ["STRIPE_FEE_TAX_CODE"] });
    expect(hardwareChargeTaxCodes({ STRIPE_SHIPPING_TAX_CODE: "92010001", STRIPE_FEE_TAX_CODE: "txcd_1" })).toMatchObject({ ok: false });
    expect(hardwareChargeTaxCodes({ STRIPE_SHIPPING_TAX_CODE: " txcd_92010001 ", STRIPE_FEE_TAX_CODE: "txcd_00000000" })).toEqual({
      ok: true,
      shipping: "txcd_92010001",
      fee: "txcd_00000000",
    });
  });
});

describe("store documents the Hub looks for", () => {
  // The Hub's paid-order intake knows exactly these four keys; any other is flagged unknown_store_document.
  const HUB_KEYS = ["store-terms-of-sale", "store-return-and-refund", "store-limited-warranty", "store-preinstalled-software"];

  it("uses the Hub's document keys, with no version until Legal approves the text", () => {
    expect(STORE_ORDER_AGREEMENTS.map((a) => a.key).sort()).toEqual([...HUB_KEYS].sort());
    expect(STORE_ORDER_AGREEMENTS.every((a) => a.version === null)).toBe(true);
  });

  it("adds the warranty and preinstalled-software documents only when the order has hardware", () => {
    expect(agreementsForCart({ hasHardware: false }).map((a) => a.key).sort()).toEqual(["store-return-and-refund", "store-terms-of-sale"]);
    expect(agreementsForCart({ hasHardware: true }).map((a) => a.key).sort()).toEqual([...HUB_KEYS].sort());
  });
});
