import { describe, expect, it } from "vitest";
import { EMPTY_SHIP, feeNote, shipProblems } from "./storePay";

const STATES = ["AZ", "CO", "MN", "CA"];

describe("shipProblems", () => {
  it("asks for every part of a delivery address", () => {
    expect(Object.keys(shipProblems(EMPTY_SHIP, STATES)).sort()).toEqual(["city", "line1", "postalCode", "state"]);
  });

  it("accepts a complete address with a 5 or 9 digit ZIP", () => {
    const ok = { ...EMPTY_SHIP, line1: "1 Main St", city: "Denver", state: "CO" };
    expect(shipProblems({ ...ok, postalCode: "80202" }, STATES)).toEqual({});
    expect(shipProblems({ ...ok, postalCode: "80202-1234" }, STATES)).toEqual({});
    expect(shipProblems({ ...ok, postalCode: "8020" }, STATES)).toHaveProperty("postalCode");
    expect(shipProblems({ ...ok, state: "ZZ", postalCode: "80202" }, STATES)).toHaveProperty("state");
  });
});

describe("feeNote", () => {
  it("says nothing for a charged fee and a short reason for one that was not charged", () => {
    expect(feeNote("charged")).toBe("");
    expect(feeNote("exempt_buyer")).toMatch(/not charged/i);
    expect(feeNote("below_threshold")).toMatch(/not charged/i);
    expect(feeNote("anything_else")).toBe("Not charged");
  });
});