import { describe, expect, it } from "vitest";
import {
  STORE_STATE_BLOCKLIST_NOTICE,
  evaluateStoreStateBlocklist,
  isBlockedUsRegion,
  normalizeUsRegion,
  storeStateBlocklistPayload,
} from "./storeStateBlocklist";

describe("store state blocklist", () => {
  it("keeps the published notice wording", () => {
    expect(STORE_STATE_BLOCKLIST_NOTICE).toBe(
      "We don't sell or ship to California, New York, Massachusetts, or Hawaii.",
    );
  });

  it("normalizes codes and names", () => {
    expect(normalizeUsRegion("ca")).toBe("CA");
    expect(normalizeUsRegion(" California ")).toBe("CA");
    expect(normalizeUsRegion("New York")).toBe("NY");
    expect(normalizeUsRegion("massachusetts")).toBe("MA");
    expect(normalizeUsRegion("Hawaii")).toBe("HI");
    expect(normalizeUsRegion("AZ")).toBe("AZ");
    expect(normalizeUsRegion("Arizona")).toBe("AZ");
    expect(normalizeUsRegion("")).toBeNull();
    expect(normalizeUsRegion("XX")).toBeNull();
    expect(normalizeUsRegion("Ontario")).toBeNull();
  });

  it("blocks only California, New York, Massachusetts, and Hawaii", () => {
    expect(isBlockedUsRegion("CA")).toBe(true);
    expect(isBlockedUsRegion("NY")).toBe(true);
    expect(isBlockedUsRegion("MA")).toBe(true);
    expect(isBlockedUsRegion("HI")).toBe(true);
    expect(isBlockedUsRegion("California")).toBe(true);
    expect(isBlockedUsRegion("AZ")).toBe(false);
    expect(isBlockedUsRegion("MI")).toBe(false);
    expect(isBlockedUsRegion("CT")).toBe(false);
    expect(isBlockedUsRegion("")).toBe(false);
    expect(isBlockedUsRegion(undefined)).toBe(false);
  });

  it("flags any blocked billing, shipping, or service address", () => {
    expect(evaluateStoreStateBlocklist({ billTo: "AZ", shipTo: "AZ" }).blocked).toBe(false);
    const billing = evaluateStoreStateBlocklist({ billTo: "CA", shipTo: "AZ" });
    expect(billing.blocked).toBe(true);
    expect(billing.fields).toEqual(["billTo"]);
    expect(billing.regions).toEqual(["CA"]);
    expect(billing.message).toBe(STORE_STATE_BLOCKLIST_NOTICE);
    const shipping = evaluateStoreStateBlocklist({ shipTo: "New York" });
    expect(shipping.fields).toEqual(["shipTo"]);
    const service = evaluateStoreStateBlocklist({ serviceAddress: "HI" });
    expect(service.fields).toEqual(["serviceAddress"]);
  });

  it("returns the same notice in the API payload", () => {
    expect(storeStateBlocklistPayload()).toEqual({
      code: "state_not_served",
      error: STORE_STATE_BLOCKLIST_NOTICE,
      message: STORE_STATE_BLOCKLIST_NOTICE,
    });
  });
});
