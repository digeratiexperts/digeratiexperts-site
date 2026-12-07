import { describe, expect, it } from "vitest";
import {
  PUBLIC_GUARANTEE_BADGE,
  PUBLIC_GUARANTEE_FOOTNOTE,
  PUBLIC_GUARANTEE_FULL,
  PUBLIC_GUARANTEE_PATH,
  PUBLIC_GUARANTEE_TITLE,
} from "./publicGuarantee";

describe("publicGuarantee", () => {
  it("keeps the MSA Section 6.5 public wording", () => {
    expect(PUBLIC_GUARANTEE_TITLE).toBe("30-Day Money-Back Guarantee");
    expect(PUBLIC_GUARANTEE_PATH).toBe("/about/guarantee");
    expect(PUBLIC_GUARANTEE_BADGE).toBe(
      "30-day money-back guarantee on managed-service fees*",
    );
    expect(PUBLIC_GUARANTEE_FOOTNOTE).toBe(PUBLIC_GUARANTEE_FULL);
    expect(PUBLIC_GUARANTEE_FULL).toContain("See MSA Section 6.5.");
    expect(PUBLIC_GUARANTEE_FULL).not.toMatch(/100% money-back/i);
  });
});
