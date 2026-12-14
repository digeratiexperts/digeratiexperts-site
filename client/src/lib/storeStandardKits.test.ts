import { describe, expect, it } from "vitest";
import { storeProducts } from "@/data/storeProducts";
import { STANDARD_KITS, STANDARD_KIT_PRICE_LABEL } from "./storeStandardKits";

describe("standard drop-ship kits", () => {
  it("lists the four kit families once each", () => {
    expect(STANDARD_KITS.map((k) => k.code)).toEqual(["DE-KIT-WS1", "DE-KIT-LT1", "DE-KIT-NS1", "DE-KIT-PW1"]);
    expect(new Set(STANDARD_KITS.map((k) => k.name)).size).toBe(STANDARD_KITS.length);
  });

  it("only points at catalog items that exist", () => {
    for (const kit of STANDARD_KITS) {
      expect(kit.skus.length).toBeGreaterThan(0);
      for (const sku of kit.skus) expect(storeProducts.some((p) => p.sku === sku)).toBe(true);
    }
  });

  it("never shows a price, a delivery vendor or VPN wording", () => {
    expect(STANDARD_KIT_PRICE_LABEL).toBe("Quoted after review");
    const text = STANDARD_KITS.flatMap((k) => [k.name, k.blurb, ...k.includes]).join("\n");
    expect(text).not.toMatch(/\$\d/);
    expect(text).not.toMatch(/\bVPN\b/i);
    expect(text).not.toMatch(/\bDigerati\b(?! Experts)/);
    for (const vendor of ["Pax8", "Ingram", "TD SYNNEX", "D&H", "Sherweb", "Griffin", "Puppy", "Climb", "Rain Networks", "Blackpoint", "Todyl"]) {
      expect(text).not.toContain(vendor);
    }
    for (const kit of STANDARD_KITS) expect(kit.name.startsWith("DE ")).toBe(true);
  });
});
