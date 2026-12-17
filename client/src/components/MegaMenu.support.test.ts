import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const src = readFileSync(path.resolve(import.meta.dirname, "MegaMenu.tsx"), "utf8");

describe("header Support link", () => {
  it("goes to DE's ticket page on desktop and mobile, not a vendor site", () => {
    expect(src).toContain("const SUPPORT_HREF = '/support/submit-ticket';");
    expect(src).not.toContain("assist.zoho.com");
    for (const testId of ["utility-support", "mobile-support"]) {
      const at = src.indexOf(`data-testid="${testId}"`);
      expect(at, testId).toBeGreaterThan(-1);
      const tag = src.slice(src.lastIndexOf("<a", at), at);
      expect(tag, testId).toContain("href={SUPPORT_HREF}");
      expect(tag, testId).not.toContain('target="_blank"');
    }
  });
});
