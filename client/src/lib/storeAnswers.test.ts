import { describe, expect, it } from "vitest";
import { STORE_AFTER_REQUEST, STORE_COMPARE_ROWS, STORE_FAQ } from "./storeAnswers";

const allText = [
  ...STORE_COMPARE_ROWS.flatMap((r) => [r.label, r.de, r.payPerCall]),
  ...STORE_AFTER_REQUEST.flatMap((s) => [s.when, s.title, s.detail]),
  ...STORE_FAQ.flatMap((f) => [f.q, f.a]),
].join(" \n");

describe("store answer copy", () => {
  it("keeps out words and numbers the Store does not use", () => {
    expect(allText).not.toMatch(/guarantee|\bSLA\b|discount|\d+\s*%|replies in|\bETA\b/i);
  });

  it("does not promise a response time", () => {
    expect(allText).not.toMatch(/\b(within|in)\s+\d+\s*(minutes?|hours?|business days?)\b/i);
  });

  it("keeps each block short", () => {
    expect(STORE_COMPARE_ROWS.length).toBeLessThanOrEqual(5);
    expect(STORE_AFTER_REQUEST.length).toBe(4);
    expect(STORE_FAQ.length).toBeLessThanOrEqual(6);
  });
});
