import { describe, expect, it } from "vitest";
import {
  loadOrderFulfillment,
  loadPublicAvailability,
  loadStaffAvailability,
  resetHubAvailabilityCache,
  type HubAvailabilitySources,
} from "./storeHubAvailability";

const ITEM = {
  code: "TEST-ITEM-IN",
  siteSkus: ["DE-TEST-IN"],
  payableOnline: true,
  buyerState: "in_stock",
  unitCostCents: 1500,
  quantityOnHand: 4,
};

function sources(overrides: Partial<HubAvailabilitySources> = {}): HubAvailabilitySources {
  return {
    fetchPublic: async () => ({ version: 1, items: [ITEM] }),
    fetchStaff: async () => ({ version: 1, items: [ITEM] }),
    fetchFulfillment: async (orderId) => ({
      version: 1,
      orderId,
      state: "processing",
    }),
    env: { STORE_HUB_AVAILABILITY: "on" },
    now: () => 1_000,
    ...overrides,
  };
}

describe("loadPublicAvailability", () => {
  it("returns nothing while the flag is off, and does not call the Hub", async () => {
    resetHubAvailabilityCache();
    let called = 0;
    const feed = await loadPublicAvailability(
      sources({
        env: {},
        fetchPublic: async () => {
          called += 1;
          return { version: 1, items: [ITEM] };
        },
      }),
    );
    expect(feed).toBeNull();
    expect(called).toBe(0);
  });

  it("parses a live feed and strips staff fields from the public load", async () => {
    resetHubAvailabilityCache();
    const feed = await loadPublicAvailability(sources());
    const item = feed?.items.get("TEST-ITEM-IN");
    expect(item?.buyerState).toBe("in_stock");
    expect(item).not.toHaveProperty("unitCostCents");
  });

  it("returns nothing when the Hub is unreachable, rather than a stale claim", async () => {
    resetHubAvailabilityCache();
    const feed = await loadPublicAvailability(sources({ fetchPublic: async () => null }));
    expect(feed).toBeNull();
  });
});

describe("loadStaffAvailability", () => {
  it("keeps cost for staff when the flag is on", async () => {
    resetHubAvailabilityCache();
    const feed = await loadStaffAvailability(sources());
    expect(feed?.items.get("TEST-ITEM-IN")?.unitCostCents).toBe(1500);
  });
});

describe("loadOrderFulfillment", () => {
  it("returns nothing while the flag is off", async () => {
    const record = await loadOrderFulfillment("ord_1", sources({ env: {} }));
    expect(record).toBeNull();
  });

  it("parses a live fulfillment record", async () => {
    const record = await loadOrderFulfillment("ord_1", sources());
    expect(record?.state).toBe("processing");
    expect(record?.orderId).toBe("ord_1");
  });
});
