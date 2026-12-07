import { describe, expect, it } from "vitest";
import {
  buyerFulfillmentCopy,
  HUB_FULFILLMENT_UNKNOWN_FALLBACK,
  parseHubOrderFulfillment,
  toPublicFulfillmentJson,
} from "./storeHubFulfillment";

/** Sample payload shaped like the Hub contract. */
const HUB_SAMPLE = {
  version: 1 as const,
  orderId: "site-store-order-id",
  state: "processing",
  updatedAt: "2026-12-07T18:00:00.000Z",
  buyerMessage: "Part of your order is taking longer than expected. We'll be in touch with an update.",
  shipments: [{ carrier: "UPS", trackingNumber: "1ZTESTONLY", shippedAt: "2026-12-07T18:00:00.000Z" }],
};

const FIXTURE = {
  version: 1 as const,
  source: "hub",
  orderId: "ord_test_1",
  state: "shipped",
  updatedAt: "2026-12-07T15:00:00.000Z",
  buyerMessage: "Your order is on the way.",
  shipments: [{ carrier: "UPS", trackingNumber: "1ZTESTONLY", shippedAt: "2026-12-07T15:00:00.000Z" }],
  supplier: "should-be-ignored",
  unitCostCents: 999,
};

const FORBIDDEN = /pax8|ingram|synnex|d&h|sherweb|griffin|climbcs|supplier|unitCostCents/i;

describe("parseHubOrderFulfillment", () => {
  it("reads the Hub's version 1 sample payload", () => {
    const record = parseHubOrderFulfillment(HUB_SAMPLE);
    expect(record?.orderId).toBe("site-store-order-id");
    expect(record?.state).toBe("processing");
    expect(record?.shipments[0]?.shippedAt).toBe("2026-12-07T18:00:00.000Z");
    expect(record?.estimatedDeliveryDate).toBeNull();
  });

  it("reads a version 1 record and drops staff-only fields", () => {
    const record = parseHubOrderFulfillment(FIXTURE);
    expect(record?.state).toBe("shipped");
    expect(record?.shipments).toEqual([
      { carrier: "UPS", trackingNumber: "1ZTESTONLY", shippedAt: "2026-12-07T15:00:00.000Z" },
    ]);
    expect(JSON.stringify(record)).not.toMatch(FORBIDDEN);
    expect(JSON.stringify(toPublicFulfillmentJson(record!))).not.toMatch(FORBIDDEN);
  });

  it("fails closed without a version or order id, and ignores a shipment with no tracking", () => {
    expect(parseHubOrderFulfillment({ ...FIXTURE, version: 2 })).toBeNull();
    expect(parseHubOrderFulfillment({ ...FIXTURE, orderId: "" })).toBeNull();
    const noTrack = parseHubOrderFulfillment({
      ...FIXTURE,
      shipments: [{ carrier: "UPS" }],
    });
    expect(noTrack?.shipments).toEqual([]);
  });

  it("falls back to processing for an unknown state instead of dropping the record", () => {
    const record = parseHubOrderFulfillment({ ...FIXTURE, state: "maybe" });
    expect(record?.orderId).toBe("ord_test_1");
    expect(record?.state).toBe(HUB_FULFILLMENT_UNKNOWN_FALLBACK);
    expect(record?.state).toBe("processing");
    expect(buyerFulfillmentCopy(record)).toBe("Processing");
  });

  it("still accepts reserved states the Hub does not send yet", () => {
    expect(parseHubOrderFulfillment({ ...FIXTURE, state: "awaiting_payment" })?.state).toBe("awaiting_payment");
    expect(parseHubOrderFulfillment({ ...FIXTURE, state: "cancelled" })?.state).toBe("cancelled");
  });

  it("keeps a shipment when shippedAt is missing or not an ISO string", () => {
    const noDate = parseHubOrderFulfillment({
      ...FIXTURE,
      shipments: [{ carrier: "UPS", trackingNumber: "1ZTESTONLY", shippedAt: "next week" }],
    });
    expect(noDate?.shipments).toEqual([{ carrier: "UPS", trackingNumber: "1ZTESTONLY", shippedAt: null }]);
  });
});

describe("buyerFulfillmentCopy", () => {
  it("uses plain language and invents nothing when there is no record", () => {
    expect(buyerFulfillmentCopy(parseHubOrderFulfillment(FIXTURE))).toBe("Shipped");
    expect(buyerFulfillmentCopy(parseHubOrderFulfillment({ ...FIXTURE, state: "sourcing" }))).toBe(
      "We're getting this ready",
    );
    expect(buyerFulfillmentCopy(parseHubOrderFulfillment({ ...HUB_SAMPLE, state: "delayed" }))).toBe("There's a delay");
    expect(buyerFulfillmentCopy(null)).toBeNull();
  });
});
