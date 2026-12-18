import { describe, expect, it } from "vitest";
import { classifyLegacyStorePath, toWarehousePath } from "./storeLegacyRedirects";

describe("legacy /store destage", () => {
  it("sends public workshop URLs to Door 1 or Door 2", () => {
    expect(classifyLegacyStorePath("/store")).toEqual({ kind: "public_store" });
    expect(classifyLegacyStorePath("/store/checkout")).toEqual({ kind: "public_store" });
    expect(classifyLegacyStorePath("/store/solution")).toEqual({ kind: "public_store" });
    expect(classifyLegacyStorePath("/store/solutions/identity-access")).toEqual({ kind: "public_store" });
    expect(classifyLegacyStorePath("/store/managed")).toEqual({
      kind: "public_redirect",
      to: "/solutions/proactive-ecosystem",
    });
    expect(classifyLegacyStorePath("/store/co-managed")).toEqual({
      kind: "public_redirect",
      to: "/store",
    });
    expect(classifyLegacyStorePath("/store/product/DE-SVC-MGD-IT-MO")).toEqual({
      kind: "public_redirect",
      to: "/solutions/proactive-it-ecosystem",
    });
  });

  it("treats trailing slashes on public store paths as the same route", () => {
    expect(classifyLegacyStorePath("/store/")).toEqual({ kind: "public_store" });
    expect(classifyLegacyStorePath("/store/checkout/")).toEqual({ kind: "public_store" });
    expect(classifyLegacyStorePath("/store/solution/")).toEqual({ kind: "public_store" });
    expect(classifyLegacyStorePath("/store/managed/")).toEqual({
      kind: "public_redirect",
      to: "/solutions/proactive-ecosystem",
    });
  });

  it("does not reveal staff-only SKU destinations", () => {
    expect(classifyLegacyStorePath("/store/product/DE-SVC-CM-ENDPOINT-EDR-MO")).toEqual({
      kind: "generic_deny",
    });
    expect(classifyLegacyStorePath("/store/product/unknown-sku")).toEqual({
      kind: "generic_deny",
    });
  });

  it("serves the store guide and the payment pages", () => {
    expect(classifyLegacyStorePath("/store/guide")).toEqual({ kind: "public_store" });
    expect(classifyLegacyStorePath("/store/pay")).toEqual({ kind: "public_store" });
    expect(classifyLegacyStorePath("/store/pay/complete")).toEqual({ kind: "public_store" });
    expect(classifyLegacyStorePath("/store/guide/")).toEqual({ kind: "public_store" });
    expect(classifyLegacyStorePath("/store/pay/")).toEqual({ kind: "public_store" });
    expect(classifyLegacyStorePath("/store/pay/complete/")).toEqual({ kind: "public_store" });
    expect(classifyLegacyStorePath("/store/pay?cancelled=1")).toEqual({ kind: "public_store" });
  });

  it("redirects only the bare customer shortcuts and leaves real references to lookup", () => {
    for (const [path, to] of [
      ["/store/solutions", "/store"],
      ["/store/order", "/store"],
      ["/store/solution/submitted", "/store/solution"],
    ]) {
      for (const suffix of ["", "/", "?from=bookmark"]) {
        expect(classifyLegacyStorePath(path + suffix)).toEqual({ kind: "public_redirect", to });
      }
    }
    expect(classifyLegacyStorePath("/store/order/unknown")).toEqual({ kind: "generic_deny" });
    expect(classifyLegacyStorePath("/store/solution/submitted/DE-4K7Q2M")).toEqual({ kind: "public_store" });
  });

  it("still redirects or denies other legacy /store paths", () => {
    expect(classifyLegacyStorePath("/store/quote-request")).toEqual({
      kind: "public_redirect",
      to: "/solutions/request",
    });
    expect(classifyLegacyStorePath("/store/order-confirmation")).toEqual({
      kind: "public_redirect",
      to: "/store",
    });
    expect(classifyLegacyStorePath("/store/quote-confirmation/abc123")).toEqual({
      kind: "public_redirect",
      to: "/solutions/request",
    });
    expect(classifyLegacyStorePath("/store/product/DE-SVC-MGD-BUSINESS-MO")).toEqual({
      kind: "public_redirect",
      to: "/solutions/proactive-business-ecosystem",
    });
    for (const path of [
      "/store/guide/extra",
      "/store/guides",
      "/store/pay/extra",
      "/store/payment",
      "/store/cart",
      "/store/unknown",
    ]) {
      expect(classifyLegacyStorePath(path), path).toEqual({ kind: "generic_deny" });
    }
  });

  it("maps authorized bookmarks into the warehouse", () => {
    expect(toWarehousePath("/store")).toBe("/internal/warehouse");
    expect(toWarehousePath("/store/product/DE-SVC-MGD-IT-MO")).toBe(
      "/internal/warehouse/product/DE-SVC-MGD-IT-MO",
    );
  });

  it("serves the store build-out", () => {
    expect(classifyLegacyStorePath("/store/build")).toEqual({ kind: "public_store" });
    expect(classifyLegacyStorePath("/store/build/")).toEqual({ kind: "public_store" });
    expect(classifyLegacyStorePath("/store/build?step=path")).toEqual({ kind: "public_store" });
    expect(classifyLegacyStorePath("/store/build/extra")).toEqual({ kind: "generic_deny" });
  });
});
