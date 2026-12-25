import { describe, expect, it } from "vitest";
import { availabilityItemFromPublicRow, isViteStoreHubAvailabilityEnabled } from "./storeHubAvailability";
import { quoteOnlyFallbackItem, toPublicAvailabilityJson } from "@shared/storeHubAvailability";

describe("isViteStoreHubAvailabilityEnabled", () => {
  it("is off by default", () => {
    expect(isViteStoreHubAvailabilityEnabled({} as { VITE_STORE_HUB_AVAILABILITY?: string })).toBe(false);
    expect(isViteStoreHubAvailabilityEnabled({ VITE_STORE_HUB_AVAILABILITY: "" })).toBe(false);
  });

  it("turns on only for an explicit switch", () => {
    expect(isViteStoreHubAvailabilityEnabled({ VITE_STORE_HUB_AVAILABILITY: "on" })).toBe(true);
    expect(isViteStoreHubAvailabilityEnabled({ VITE_STORE_HUB_AVAILABILITY: "1" })).toBe(true);
  });
});

describe("quote-only fallback for an unavailable Hub feed", () => {
  it("never marks the fallback payable and uses the approved buyer phrase", () => {
    const row = toPublicAvailabilityJson(quoteOnlyFallbackItem("DE-HW-EXAMPLE"));
    expect(row.buyerState).toBe("quote_only");
    expect(row.payableOnline).toBe(false);
    expect(row.buyerLabel).toBe("Available by quote");
    const item = availabilityItemFromPublicRow(row);
    expect(item.payableOnline).toBe(false);
  });
});
