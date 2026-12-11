import { describe, expect, it } from "vitest";
import {
  availabilityForSiteSku,
  buyerAvailabilityCopy,
  buyerNoticeForHubCode,
  HUB_STATE_NOT_SERVED,
  isStoreHubAvailabilityEnabled,
  parsePublicAvailability,
  parseStaffAvailability,
  quoteOnlyFallbackItem,
  STORE_STATE_NOT_SERVED_NOTICE,
  toPublicAvailabilityJson,
  toStaffAvailabilityJson,
} from "./storeHubAvailability";

/** Sample public payload, shaped like the Hub contract. */
const HUB_PUBLIC_SAMPLE = {
  version: 1 as const,
  publishedAt: "2026-12-07T16:00:00.000Z",
  items: [
    {
      code: "DE-LAP-001",
      siteSkus: ["DE-HW-EXAMPLE"],
      payableOnline: true,
      buyerState: "in_stock",
      shipsInDays: null,
    },
  ],
};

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
      shipsInDays: null,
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
      shipsInDays: null,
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
  it("reads the Hub's version 1 sample payload", () => {
    const feed = parsePublicAvailability(HUB_PUBLIC_SAMPLE);
    expect(feed?.publishedAt).toBe("2026-12-07T16:00:00.000Z");
    const item = feed?.items.get("DE-LAP-001");
    expect(item).toEqual({
      code: "DE-LAP-001",
      siteSkus: ["DE-HW-EXAMPLE"],
      payableOnline: true,
      buyerState: "in_stock",
      shipsInDays: null,
    });
  });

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

  it("fails closed on a missing version or an unusable source", () => {
    expect(parsePublicAvailability({ items: FIXTURE.items })).toBeNull();
    expect(parsePublicAvailability({ version: 1, source: "none", items: FIXTURE.items })).toBeNull();
  });

  it("falls back to quote_only for an unknown buyer state or a bad lead time, and keeps the item", () => {
    const unknown = parsePublicAvailability({
      version: 1,
      items: [{ code: "X", buyerState: "backordered", payableOnline: true, shipsInDays: null }],
    });
    expect(unknown?.items.get("X")?.buyerState).toBe("quote_only");
    expect(unknown?.items.get("X")?.shipsInDays).toBeNull();
    // The site does not invent or flip the Hub's payable boolean.
    expect(unknown?.items.get("X")?.payableOnline).toBe(true);

    const badLead = parsePublicAvailability({
      version: 1,
      items: [{ code: "Y", buyerState: "ships_in_days", shipsInDays: 0, payableOnline: false }],
    });
    expect(badLead?.items.get("Y")?.buyerState).toBe("quote_only");
    expect(badLead?.items.get("Y")?.shipsInDays).toBeNull();

    const tooLong = parsePublicAvailability({
      version: 1,
      items: [{ code: "Z", buyerState: "ships_in_days", shipsInDays: 366, payableOnline: false }],
    });
    expect(tooLong?.items.get("Z")?.buyerState).toBe("quote_only");
  });

  it("clears shipsInDays unless the state is ships_in_days", () => {
    const feed = parsePublicAvailability({
      version: 1,
      items: [{ code: "X", buyerState: "in_stock", payableOnline: true, shipsInDays: 4 }],
    });
    expect(feed?.items.get("X")?.shipsInDays).toBeNull();
  });

  it("treats payableOnline as false unless it is exactly true", () => {
    const feed = parsePublicAvailability({
      version: 1,
      items: [{ code: "X", buyerState: "in_stock", payableOnline: "true", shipsInDays: null }],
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

  it("omits subscription quantity from staff JSON when the Hub left it out", () => {
    const feed = parseStaffAvailability({
      version: 1,
      items: [
        {
          code: "SUB-1",
          siteSkus: ["DE-SUB-1"],
          payableOnline: true,
          buyerState: "in_stock",
          shipsInDays: null,
          unitCostCents: 990,
        },
      ],
    });
    const json = toStaffAvailabilityJson(feed!.items.get("SUB-1")!);
    expect(json.unitCostCents).toBe(990);
    expect(json).not.toHaveProperty("quantityOnHand");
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

describe("quoteOnlyFallbackItem and blocked-state notice", () => {
  it("never marks a fallback item payable", () => {
    const item = quoteOnlyFallbackItem("DE-TEST-IN");
    expect(item.buyerState).toBe("quote_only");
    expect(item.payableOnline).toBe(false);
    expect(buyerAvailabilityCopy(item)).toBe("Available by quote");
  });

  it("uses the approved notice for state_not_served", () => {
    expect(buyerNoticeForHubCode(HUB_STATE_NOT_SERVED)).toBe(STORE_STATE_NOT_SERVED_NOTICE);
    expect(STORE_STATE_NOT_SERVED_NOTICE).toBe(
      "We don't sell or ship to California, New York, Massachusetts, or Hawaii.",
    );
    expect(buyerNoticeForHubCode("out_of_stock")).toBeNull();
  });
});
