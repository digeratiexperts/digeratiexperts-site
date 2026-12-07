import { describe, expect, it } from "vitest";
import { isViteStoreHubAvailabilityEnabled } from "./storeHubAvailability";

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
