import { describe, expect, it } from "vitest";
import { STORE_STATE_NOT_SERVED_MESSAGE, blockedStoreRegions, buyerStateNotServedMessage, isBlockedStoreState, storeStateBlocklistReady } from "./storeStateBlocklist";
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
describe("store checkout blocklist helpers", () => {
  it("treats the blocklist as ready whatever the old env settings say", () => {
    expect(storeStateBlocklistReady({})).toBe(true);
    expect(storeStateBlocklistReady({ DE_STORE_STATE_BLOCKLIST_ENABLED: "off", DE_STORE_STATE_BLOCKLIST: "" })).toBe(true);
  });

  it("blocks California, New York, Massachusetts and Hawaii by code or name", () => {
    for (const s of ["CA", "ny", "Massachusetts", "HI"]) expect(isBlockedStoreState(s), s).toBe(true);
    expect(isBlockedStoreState("AZ")).toBe(false);
    expect(isBlockedStoreState(undefined)).toBe(false);
  });

  it("maps a CA/NY/MA/HI refusal to the approved notice", () => {
    expect(STORE_STATE_NOT_SERVED_MESSAGE).toBe("We don't sell or ship to California, New York, Massachusetts, or Hawaii.");
    expect(blockedStoreRegions(["ca", "HI", 7])).toEqual(["CA", "HI"]);
    expect(buyerStateNotServedMessage({ blockedRegions: ["HI"], hubError: "We do not ship to Hawaii right now." })).toBe(
      STORE_STATE_NOT_SERVED_MESSAGE,
    );
    expect(
      buyerStateNotServedMessage({
        blockedRegions: ["CA"],
        blockedItemTypes: ["hardware"],
        hubError: "Digerati Experts does not currently sell hardware into California.",
      }),
    ).toBe("Digerati Experts does not currently sell hardware into California.");
  });
});