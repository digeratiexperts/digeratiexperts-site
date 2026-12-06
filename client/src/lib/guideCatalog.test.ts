import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { pricing } from "@/data/pricing";
import { storeProducts } from "@/data/storeProducts";
import { CANONICAL_CSRA_ONE_TIME, CANONICAL_CSRA_STORE_SKU } from "@shared/canonicalCsra";
import { GUIDE_CSRA, GUIDE_TIER_KEYS, guideCatalogItem, guideCatalogSkus, guideTier } from "./guideCatalog";

const root = path.resolve(__dirname, "../../..");
const read = (file: string) => readFileSync(path.join(root, file), "utf8");

describe("guide catalog adapter", () => {
  it("serves the site snapshot without changing a price", () => {
    expect(guideCatalogSkus()).toHaveLength(storeProducts.length);
    for (const product of storeProducts) {
      expect(guideCatalogItem(product.sku)?.basePrice).toBe(product.basePrice);
    }
    for (const key of GUIDE_TIER_KEYS) {
      expect(guideTier(key).perUser).toBe(pricing[key].user);
      expect(guideTier(key).monthlyMinimum).toBe(pricing[key].monthlyMinimum);
    }
    expect(GUIDE_CSRA).toEqual({ sku: CANONICAL_CSRA_STORE_SKU, oneTime: CANONICAL_CSRA_ONE_TIME });
  });

  it("is the only way the guide reads prices", () => {
    for (const file of [
      "client/src/lib/storeGuide.ts",
      "client/src/pages/store/StoreGuide.tsx",
      "client/src/components/question/QuestionCard.tsx",
      "client/src/lib/questionCard.ts",
    ]) {
      const source = read(file);
      expect(source, file).not.toMatch(/from "@\/data\/storeProducts"/);
      expect(source, file).not.toMatch(/import \{[^}]*\bpricing\b[^}]*\} from "@\/data\/pricing"/);
      expect(source, file).not.toMatch(/@shared\/canonicalCsra/);
    }
  });
});
