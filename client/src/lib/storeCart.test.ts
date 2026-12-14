import { describe, expect, it } from "vitest";
import { normalizeCart, readStoreCart, STORE_CART_KEY, writeStoreCart } from "./storeCart";

function memoryStorage() {
  const map = new Map<string, string>();
  return {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => void map.set(k, v),
    removeItem: (k: string) => void map.delete(k),
    map,
  };
}

describe("store cart", () => {
  it("keeps only ids, SKUs and whole quantities; never prices", () => {
    const cart = normalizeCart([
      { productId: "p1", sku: "S1", quantity: 2, unitPrice: 1 },
      { productId: "p1", sku: "S1", quantity: 1 },
      { productId: "p2", sku: "S2", quantity: 0 },
      { productId: "", sku: "S3", quantity: 1 },
      { productId: "p4", sku: "S4", quantity: 1.5 },
    ]);
    expect(cart.lines).toEqual([{ productId: "p1", sku: "S1", quantity: 3 }]);
    expect(JSON.stringify(cart)).not.toContain("unitPrice");
  });

  it("round-trips through storage and clears when empty", () => {
    const storage = memoryStorage();
    writeStoreCart([{ productId: "p1", sku: "S1", quantity: 1 }], { path: "standalone", kit: null }, storage);
    expect(readStoreCart(storage)).toMatchObject({ lines: [{ productId: "p1", sku: "S1", quantity: 1 }], selection: { path: "standalone", kit: null } });
    writeStoreCart([], null, storage);
    expect(storage.map.has(STORE_CART_KEY)).toBe(false);
    expect(readStoreCart(storage)).toBeNull();
  });

  it("ignores corrupt storage", () => {
    const storage = memoryStorage();
    storage.setItem(STORE_CART_KEY, "{not json");
    expect(readStoreCart(storage)).toBeNull();
  });
});
