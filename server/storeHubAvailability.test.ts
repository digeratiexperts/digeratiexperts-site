import { describe, expect, it } from "vitest";
import {
  loadOrderFulfillment,
  loadPublicAvailability,
  loadStaffAvailability,
  type HubAvailabilitySources,
} from "./storeHubAvailability";

const ITEM = {
  code: "TEST-ITEM-IN",
  siteSkus: ["DE-TEST-IN"],
  payableOnline: true,
  buyerState: "in_stock",
  shipsInDays: null,
  unitCostCents: 1500,
  quantityOnHand: 4,
};

function sources(overrides: Partial<HubAvailabilitySources> = {}): HubAvailabilitySources {
  return {
    fetchPublic: async () => ({ version: 1, publishedAt: "2026-12-07T16:00:00.000Z", items: [ITEM] }),
    fetchStaff: async () => ({ version: 1, publishedAt: "2026-12-07T16:00:00.000Z", items: [ITEM] }),
    fetchFulfillment: async (orderId) => ({
      version: 1,
      orderId,
      state: "processing",
      updatedAt: "2026-12-07T18:00:00.000Z",
      shipments: [],
    }),
    env: { STORE_HUB_AVAILABILITY: "on" },
    ...overrides,
  };
}

describe("loadPublicAvailability", () => {
  it("returns nothing while the flag is off, and does not call the Hub", async () => {
    let called = 0;
    const loaded = await loadPublicAvailability(
      sources({
        env: {},
        fetchPublic: async () => {
          called += 1;
          return { version: 1, items: [ITEM] };
        },
      }),
    );
    expect(loaded.feed).toBeNull();
    expect(loaded.unavailable).toBe(false);
    expect(called).toBe(0);
  });

  it("parses a live feed and strips staff fields from the public load", async () => {
    const { feed } = await loadPublicAvailability(sources());
    const item = feed?.items.get("TEST-ITEM-IN");
    expect(item?.buyerState).toBe("in_stock");
    expect(item).not.toHaveProperty("unitCostCents");
  });

  it("marks a 404 as unavailable so routes can fall back to quote_only", async () => {
    const loaded = await loadPublicAvailability(sources({ fetchPublic: async () => ({ ok: false, unavailable: true }) }));
    expect(loaded.feed).toBeNull();
    expect(loaded.unavailable).toBe(true);
  });

  it("returns no feed when the Hub is unreachable, without treating it as a 404", async () => {
    const loaded = await loadPublicAvailability(sources({ fetchPublic: async () => null }));
    expect(loaded.feed).toBeNull();
    expect(loaded.unavailable).toBe(false);
  });

  it("does not cache a successful read", async () => {
    let called = 0;
    const src = sources({
      fetchPublic: async () => {
        called += 1;
        return { version: 1, items: [ITEM] };
      },
    });
    await loadPublicAvailability(src);
    await loadPublicAvailability(src);
    expect(called).toBe(2);
  });
});

describe("loadStaffAvailability", () => {
  it("keeps cost for staff when the flag is on", async () => {
    const { feed } = await loadStaffAvailability(sources());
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

  it("treats a Hub 404 for an unknown order as no record, not an error", async () => {
    const record = await loadOrderFulfillment(
      "ord_missing",
      sources({ fetchFulfillment: async () => ({ ok: false, unavailable: true }) }),
    );
    expect(record).toBeNull();
  });
});
