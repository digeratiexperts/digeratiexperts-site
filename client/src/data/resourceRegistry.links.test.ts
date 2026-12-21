import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { marketingRedirectFor } from "../../../server/marketingRedirects";

/**
 * Blog and resource landing pages linked to the old /services/proactive,
 * /services/standalone and /services/co-managed-it addresses, which return 404.
 * They now point at the current /solutions pages, and the old addresses
 * redirect there for anyone who still has them bookmarked.
 */
const OLD_TO_NEW: Record<string, string> = {
  "/services/proactive": "/solutions/proactive-ecosystem",
  "/services/standalone": "/solutions/standalone-services",
  "/services/co-managed-it": "/solutions/co-managed-it",
};

const registry = readFileSync(resolve(__dirname, "resourceRegistry.ts"), "utf8");

describe("resource registry links", () => {
  it("does not link to the retired /services/* addresses", () => {
    for (const old of Object.keys(OLD_TO_NEW)) {
      expect(registry, old).not.toContain('"' + old + '"');
    }
  });

  it("links to the current solutions pages instead", () => {
    for (const target of Object.values(OLD_TO_NEW)) {
      expect(registry, target).toContain('"' + target + '"');
    }
  });

  it("redirects each old address to its current page", () => {
    for (const [old, target] of Object.entries(OLD_TO_NEW)) {
      expect(marketingRedirectFor(old), old).toBe(target);
    }
  });
});
