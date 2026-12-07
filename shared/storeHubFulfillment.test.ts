import { describe, expect, it } from "vitest";
import {
  buyerFulfillmentCopy,
  parseHubOrderFulfillment,
  toPublicFulfillmentJson,
} from "./storeHubFulfillment";

const FIXTURE = {
  version: 1 as const,
  source: "hub",
  orderId: "ord_test_1",
  state: "shipped",
  updatedAt: "2026-12-07T15:00:00.000Z",
  buyerMessage: "Your order is on the way.",
  estimatedDeliveryDate: "2026-12-12",
  shipments: [{ carrier: "UPS", trackingNumber: "1ZTESTONLY", shippedAt: "2026-12-07T15:00:00.000Z" }],
  supplier: "should-be-ignored",
  unitCostCents: 999,
};

const FORBIDDEN = /pax8|ingram|synnex|d&h|sherweb|griffin|climbcs|supplier|unitCostCents/i;

describe("parseHubOrderFulfillment", () => {
  it("reads a version 1 record and drops staff-only fields", () => {
    const record = parseHubOrderFulfillment(FIXTURE);
    expect(record?.state).toBe("shipped");
    expect(record?.shipments).toEqual([
      { carrier: "UPS", trackingNumber: "1ZTESTONLY", shippedAt: "2026-12-07T15:00:00.000Z" },
    ]);
    expect(JSON.stringify(record)).not.toMatch(FORBIDDEN);
    expect(JSON.stringify(toPublicFulfillmentJson(record!))).not.toMatch(FORBIDDEN);
  });

  it("fails closed without a version, state or order id, and ignores a shipment with no tracking", () => {
    expect(parseHubOrderFulfillment({ ...FIXTURE, version: 2 })).toBeNull();
    expect(parseHubOrderFulfillment({ ...FIXTURE, state: "maybe" })).toBeNull();
    expect(parseHubOrderFulfillment({ ...FIXTURE, orderId: "" })).toBeNull();
    const noTrack = parseHubOrderFulfillment({
      ...FIXTURE,
      shipments: [{ carrier: "UPS" }],
    });
    expect(noTrack?.shipments).toEqual([]);
  });
});

describe("buyerFulfillmentCopy", () => {
  it("uses plain language and invents nothing when there is no record", () => {
    expect(buyerFulfillmentCopy(parseHubOrderFulfillment(FIXTURE))).toBe("Shipped");
    expect(buyerFulfillmentCopy(parseHubOrderFulfillment({ ...FIXTURE, state: "sourcing" }))).toBe(
      "We're getting this ready",
    );
    expect(buyerFulfillmentCopy(null)).toBeNull();
  });
});
