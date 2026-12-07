import { describe, expect, it } from "vitest";
import { hubBookingUrl, publicZohoWidgetsRetired, remoteSupportUrl, safePublicUrl } from "./publicZohoWidgets";

describe("publicZohoWidgetsRetired", () => {
  it("stays off unless the value is exactly 1", () => {
    expect(publicZohoWidgetsRetired(undefined)).toBe(false);
    expect(publicZohoWidgetsRetired("")).toBe(false);
    expect(publicZohoWidgetsRetired("true")).toBe(false);
    expect(publicZohoWidgetsRetired("0")).toBe(false);
    expect(publicZohoWidgetsRetired("1")).toBe(true);
  });
});

describe("safePublicUrl", () => {
  it("allows a site path or an https URL and rejects the rest", () => {
    expect(safePublicUrl("/contact")).toBe("/contact");
    expect(safePublicUrl("https://book.digeratiexperts.com/discovery")).toBe(
      "https://book.digeratiexperts.com/discovery",
    );
    expect(safePublicUrl("http://book.digeratiexperts.com/discovery")).toBeNull();
    expect(safePublicUrl("javascript:alert(1)")).toBeNull();
    expect(safePublicUrl("//evil.example/path")).toBeNull();
    expect(safePublicUrl("  ")).toBeNull();
    expect(safePublicUrl(undefined)).toBeNull();
  });
});

describe("hubBookingUrl and remoteSupportUrl", () => {
  it("falls back to /contact when no booking URL is set, and hides support when unset", () => {
    expect(hubBookingUrl(undefined)).toBe("/contact");
    expect(hubBookingUrl("/book")).toBe("/book");
    expect(remoteSupportUrl(undefined)).toBeNull();
    expect(remoteSupportUrl("https://support.digeratiexperts.com/join")).toBe(
      "https://support.digeratiexperts.com/join",
    );
  });
});
