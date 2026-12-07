import { afterEach, describe, expect, it } from "vitest";
import { zohoCrmWritesEnabled } from "./zohoCrmWrites";

const original = process.env.ZOHO_CRM_WRITES;

afterEach(() => {
  if (original === undefined) delete process.env.ZOHO_CRM_WRITES;
  else process.env.ZOHO_CRM_WRITES = original;
});

describe("zohoCrmWritesEnabled", () => {
  it("stays on unless the value is exactly false", () => {
    expect(zohoCrmWritesEnabled(undefined)).toBe(true);
    expect(zohoCrmWritesEnabled("")).toBe(true);
    expect(zohoCrmWritesEnabled("true")).toBe(true);
    expect(zohoCrmWritesEnabled("false")).toBe(false);
  });
});
