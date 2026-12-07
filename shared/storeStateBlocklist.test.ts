import { describe, expect, it } from "vitest";
import {
  REQUIRED_EXCLUDED_STORE_STATES,
  isBlockedStoreState,
  isStoreStateBlocklistEnabled,
  storeStateBlocklist,
  storeStateBlocklistReady,
  STORE_STATE_NOT_SERVED_MESSAGE,
  blockedStoreRegions,
  buyerStateNotServedMessage,
} from "./storeStateBlocklist";

const complete = {
  DE_STORE_STATE_BLOCKLIST_ENABLED: "on",
  DE_STORE_STATE_BLOCKLIST: "CA,NY,MA,HI",
};

describe("store state blocklist", () => {
  it("is off and empty by default, and checkout is not ready then", () => {
    expect(isStoreStateBlocklistEnabled({})).toBe(false);
    expect(storeStateBlocklist({})).toEqual([]);
    expect(storeStateBlocklistReady({})).toBe(false);
    expect(storeStateBlocklistReady({ DE_STORE_STATE_BLOCKLIST_ENABLED: "off", DE_STORE_STATE_BLOCKLIST: "CA,NY,MA,HI" })).toBe(false);
    expect(storeStateBlocklistReady({ DE_STORE_STATE_BLOCKLIST_ENABLED: "on" })).toBe(false);
    expect(storeStateBlocklistReady({ DE_STORE_STATE_BLOCKLIST_ENABLED: "on", DE_STORE_STATE_BLOCKLIST: "CA,NY" })).toBe(false);
  });

  it("is ready only when the flag is on and CA, NY, MA and HI are all listed", () => {
    expect(REQUIRED_EXCLUDED_STORE_STATES).toEqual(["CA", "NY", "MA", "HI"]);
    expect(storeStateBlocklistReady(complete)).toBe(true);
    expect(storeStateBlocklistReady({ ...complete, DE_STORE_STATE_BLOCKLIST: "ca, ny, ma, hi, pr" })).toBe(true);
    expect(storeStateBlocklist(complete)).toEqual(["CA", "NY", "MA", "HI"]);
    expect(STORE_STATE_NOT_SERVED_MESSAGE).toBe(
      "We don't sell or ship to California, New York, Massachusetts, or Hawaii.",
    );
  });

  it("recognizes a blocked state only from the configured list", () => {
    expect(isBlockedStoreState("CA", complete)).toBe(true);
    expect(isBlockedStoreState("co", complete)).toBe(false);
    expect(isBlockedStoreState("CA", {})).toBe(false);
  });
});

  it("maps a CA/NY/MA/HI blocklist refusal to the approved notice", () => {
    expect(blockedStoreRegions(["ca", "HI", 7])).toEqual(["CA", "HI"]);
    expect(
      buyerStateNotServedMessage({
        blockedRegions: ["HI"],
        hubError: "We do not ship to Hawaii right now.",
      }),
    ).toBe(STORE_STATE_NOT_SERVED_MESSAGE);
    expect(
      buyerStateNotServedMessage({
        blockedRegions: ["CA"],
        blockedItemTypes: ["hardware"],
        hubError: "Digerati Experts does not currently sell hardware into California.",
      }),
    ).toBe("Digerati Experts does not currently sell hardware into California.");
  });

