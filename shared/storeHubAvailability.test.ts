import { describe, expect, it } from "vitest";
import {
  availabilityForSiteSku,
  buyerAvailabilityCopy,
  isStoreHubAvailabilityEnabled,
  parsePublicAvailability,
  parseStaffAvailability,
  toPublicAvailabilityJson,
} from "./storeHubAvailability";

const FIXTURE = {
  version: 1 as const,
  source: "hub",
  publishedAt: "2026-12-07T09:00:00.000Z",
  items: [
    {
      code: "TEST-ITEM-IN",
      siteSkus: ["DE-TEST-IN"],
      payableOnline: true,
      buyerState: "in_stock",
    },
    {
      code: "TEST-ITEM-SHIP",
      siteSkus: ["DE-TEST-SHIP"],
      payableOnline: true,
      buyerState: "ships_in_days",
      shipsInDays: 5,
    },
    {
      code: "TEST-ITEM-QUOTE",
      siteSkus: ["DE-TEST-QUOTE", "DE-TEST-QUOTE-ALT"],
      payableOnline: false,
      buyerState: "quote_only",
      // Staff-only fields that must never leak through the public parser.
      unitCostCents: 4321,
      quantityOnHand: 12,
      supplier: "should-be-ignored",
    },
  ],
};

const FORBIDDEN = /pax8|ingram|synnex|d&h|sherweb|griffin|climbcs|unitCostCents|quantityOnHand|supplier/i;

describe("isStoreHubAvailabilityEnabled", () => {
  it("is off by default and for anything that is not an explicit on-switch", () => {
    expect(isStoreHubAvailabilityEnabled({})).toBe(false);
    expect(isStoreHubAvailabilityEnabled({ STORE_HUB_AVAILABILITY: "" })).toBe(false);
    expect(isStoreHubAvailabilityEnabled({ STORE_HUB_AVAILABILITY: "false" })).toBe(false);
    expect(isStoreHubAvailabilityEnabled({ STORE_HUB_AVAILABILITY: "live" })).toBe(false);
  });

  it("turns on for 1, true, yes and on, ignoring case and padding", () => {
    expect(isStoreHubAvailabilityEnabled({ STORE_HUB_AVAILABILITY: " ON " })).toBe(true);
    expect(isStoreHubAvailabilityEnabled({ STORE_HUB_AVAILABILITY: "True" })).toBe(true);
    expect(isStoreHubAvailabilityEnabled({ STORE_HUB_AVAILABILITY: "1" })).toBe(true);
    expect(isStoreHubAvailabilityEnabled({ STORE_HUB_AVAILABILITY: "yes" })).toBe(true);
  });
});

describe("parsePublicAvailability", () => {
  it("reads a version 1 feed and matches site SKUs", () => {
    const feed = parsePublicAvailability(FIXTURE);
    expect(feed?.publishedAt).toBe("2026-12-07T09:00:00.000Z");
    expect(availabilityForSiteSku(feed, "DE-TEST-IN")?.buyerState).toBe("in_stock");
    expect(availabilityForSiteSku(feed, "DE-TEST-QUOTE-ALT")?.code).toBe("TEST-ITEM-QUOTE");
    expect(availabilityForSiteSku(feed, "UNKNOWN")).toBeNull();
  });

  it("drops staff-only fields from the public parse", () => {
    const feed = parsePublicAvailability(FIXTURE);
    const item = availabilityForSiteSku(feed, "DE-TEST-QUOTE");
    expect(item).toEqual({
      code: "TEST-ITEM-QUOTE",
      siteSkus: ["DE-TEST-QUOTE", "DE-TEST-QUOTE-ALT"],
      payableOnline: false,
      buyerState: "quote_only",
      shipsInDays: null,
    });
    expect(toPublicAvailabilityJson(item!)).not.toHaveProperty("unitCostCents");
    expect(JSON.stringify(toPublicAvailabilityJson(item!))).not.toMatch(FORBIDDEN);
  });

  it("fails closed on a missing version, a bad lead time, or an unusable source", () => {
    expect(parsePublicAvailability({ items: FIXTURE.items })).toBeNull();
    expect(parsePublicAvailability({ version: 1, source: "none", items: FIXTURE.items })).toBeNull();
    const badLead = parsePublicAvailability({
      version: 1,
      items: [{ code: "X", buyerState: "ships_in_days", shipsInDays: 0, payableOnline: true }],
    });
    expect(badLead?.items.size).toBe(0);
  });

  it("treats payableOnline as false unless it is exactly true", () => {
    const feed = parsePublicAvailability({
      version: 1,
      items: [{ code: "X", buyerState: "in_stock", payableOnline: "true" }],
    });
    expect(feed?.items.get("X")?.payableOnline).toBe(false);
  });
});

describe("parseStaffAvailability", () => {
  it("keeps cost and on-hand quantity when they are whole non-negative numbers", () => {
    const feed = parseStaffAvailability(FIXTURE);
    const item = availabilityForSiteSku(feed, "DE-TEST-QUOTE");
    expect(item?.unitCostCents).toBe(4321);
    expect(item?.quantityOnHand).toBe(12);
    expect(availabilityForSiteSku(feed, "DE-TEST-IN")?.unitCostCents).toBeNull();
  });

  it("still does not keep a supplier field", () => {
    const feed = parseStaffAvailability(FIXTURE);
    expect(JSON.stringify(availabilityForSiteSku(feed, "DE-TEST-QUOTE"))).not.toMatch(/supplier/i);
  });
});

describe("buyerAvailabilityCopy", () => {
  it("uses the three plain phrases and invents nothing", () => {
    expect(buyerAvailabilityCopy({ buyerState: "in_stock", shipsInDays: null })).toBe("In stock");
    expect(buyerAvailabilityCopy({ buyerState: "ships_in_days", shipsInDays: 1 })).toBe("Ships in 1 day");
    expect(buyerAvailabilityCopy({ buyerState: "ships_in_days", shipsInDays: 5 })).toBe("Ships in 5 days");
    expect(buyerAvailabilityCopy({ buyerState: "quote_only", shipsInDays: null })).toBe("Available by quote");
    expect(buyerAvailabilityCopy({ buyerState: "ships_in_days", shipsInDays: null })).toBeNull();
    expect(buyerAvailabilityCopy(null)).toBeNull();
  });

  it("never names a distributor", () => {
    const phrases = [
      buyerAvailabilityCopy({ buyerState: "in_stock", shipsInDays: null }),
      buyerAvailabilityCopy({ buyerState: "ships_in_days", shipsInDays: 3 }),
      buyerAvailabilityCopy({ buyerState: "quote_only", shipsInDays: null }),
    ];
    expect(phrases.join(" ")).not.toMatch(FORBIDDEN);
  });
});
