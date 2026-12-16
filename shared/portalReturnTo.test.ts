import { describe, expect, it } from "vitest";
import {
  marketplaceReturnTo,
  PORTAL_DASHBOARD_PATH,
  PORTAL_MARKETPLACE_PATH,
  sanitizeReturnTo,
  storeResumePath,
} from "./portalReturnTo";

describe("sanitizeReturnTo", () => {
  it("keeps Client Marketplace and other portal pages", () => {
    expect(sanitizeReturnTo("/portal/marketplace")).toBe(PORTAL_MARKETPLACE_PATH);
    expect(sanitizeReturnTo("/portal/dashboard")).toBe("/portal/dashboard");
    expect(sanitizeReturnTo("/portal/tickets?id=1")).toBe("/portal/tickets?id=1");
  });

  it("rejects login loops, protocol-relative URLs, and off-site hosts", () => {
    expect(sanitizeReturnTo("/portal/login")).toBe(PORTAL_DASHBOARD_PATH);
    expect(sanitizeReturnTo("//login")).toBe(PORTAL_DASHBOARD_PATH);
    expect(sanitizeReturnTo("https://evil.example/portal/marketplace")).toBe(PORTAL_DASHBOARD_PATH);
    expect(sanitizeReturnTo("javascript:alert(1)")).toBe(PORTAL_DASHBOARD_PATH);
  });

  it("unwraps same-site absolute URLs to a path", () => {
    expect(sanitizeReturnTo("https://portal.digeratiexperts.com/portal/marketplace")).toBe(
      PORTAL_MARKETPLACE_PATH,
    );
    expect(sanitizeReturnTo("https://digeratiexperts.com/portal/tickets")).toBe("/portal/tickets");
  });
});

describe("marketplaceReturnTo", () => {
  it("sends Store and marketplace intents back to Client Marketplace", () => {
    expect(marketplaceReturnTo("/store")).toBe(PORTAL_MARKETPLACE_PATH);
    expect(marketplaceReturnTo("/store/checkout")).toBe(PORTAL_MARKETPLACE_PATH);
    expect(marketplaceReturnTo("https://digeratiexperts.com/store")).toBe(PORTAL_MARKETPLACE_PATH);
    expect(marketplaceReturnTo("/portal/marketplace")).toBe(PORTAL_MARKETPLACE_PATH);
  });

  it("does not hijack unrelated portal pages", () => {
    expect(marketplaceReturnTo("/portal/tickets")).toBe("/portal/tickets");
  });

  it("preserves the Digital Warehouse quote-request destination through login", () => {
    expect(marketplaceReturnTo("/internal/warehouse/quote-request")).toBe(
      "/internal/warehouse/quote-request",
    );
    expect(sanitizeReturnTo("/internal/warehouse/quote-request")).toBe(
      "/internal/warehouse/quote-request",
    );
  });
});

describe("Store pay links resume after sign-in", () => {
  it("returns to the pay page with its query", () => {
    expect(marketplaceReturnTo("/store/pay?order=ord_123&t=abc")).toBe("/store/pay?order=ord_123&t=abc");
    expect(marketplaceReturnTo("/store/pay/ord_123")).toBe("/store/pay/ord_123");
    expect(marketplaceReturnTo("/store/pay#top")).toBe("/store/pay");
  });

  it("accepts relative same-origin paths only", () => {
    expect(storeResumePath("https://digeratiexperts.com/store/pay")).toBeNull();
    expect(storeResumePath("//evil.example/store/pay")).toBeNull();
    expect(storeResumePath("/\\evil.example/store/pay")).toBeNull();
    expect(storeResumePath("/store/pay\r\nSet-Cookie: x")).toBeNull();
    expect(storeResumePath("/store/payments-evil")).toBeNull();
    expect(marketplaceReturnTo("https://evil.example/store/pay")).toBe(PORTAL_DASHBOARD_PATH);
  });

  it("keeps other Store paths going to Client Marketplace", () => {
    expect(marketplaceReturnTo("/store/checkout")).toBe(PORTAL_MARKETPLACE_PATH);
  });
});