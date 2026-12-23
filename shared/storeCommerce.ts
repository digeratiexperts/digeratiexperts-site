/**
 * DE Solution commerce math.
 *
 * The Solution is the canonical object. Browser totals are display-only;
 * the server recalculates from the catalog before persist / quote / checkout.
 * Zoho Payments remains the money path — this module never talks to Stripe.
 */

import {
  enforceSkuMonthlyMinimum,
  isHardwareOrKitLine,
  resolveOnboardingForSkus,
  type OnboardingResolution,
} from "./storePricingRules";

export {
  enforceSkuMonthlyMinimum,
  isHardwareOrKitLine,
  recommendServicePath,
  resolveOnboardingForSkus,
} from "./storePricingRules";

export type CommercePricingType =
  | "one_time"
  | "monthly"
  | "yearly"
  | "per_hour"
  | "per_user"
  | "per_endpoint"
  | "per_device"
  | "per_location"
  | "per_seat";

export type CommerceProduct = {
  id: string;
  sku: string;
  name: string;
  basePrice: number;
  pricingType: CommercePricingType;
  pricingUnit?: string;
  minimumQuantity: number;
  isCheckoutEnabled: boolean;
  isContractOnly: boolean;
  /** Catalog category, used to keep hardware/kits out of MSP minimums. */
  category?: string;
  /** Hub monthly minimum for this SKU (per site), when one applies. */
  monthlyMinimum?: number | null;
};

export type SolutionLineInput = {
  productId: string;
  sku?: string;
  quantity: number;
};

export type CanonicalSolutionLine = {
  productId: string;
  sku: string;
  name: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  pricingType: CommercePricingType;
  pricingUnit: string;
  bucket: "dueToday" | "monthly" | "annual";
  /** Hub monthly minimum applied to this line (monthly lines only). */
  monthlyMinimumApplied?: boolean;
};

export type SolutionTotals = {
  dueToday: number;
  monthly: number;
  annual: number;
  oneTime: number;
  recurringMonthlyEquivalent: number;
  itemCount: number;
  lineCount: number;
};

export type SolutionSnapshot = {
  lines: CanonicalSolutionLine[];
  totals: SolutionTotals;
  /**
   * Onboarding floor for the managed/small-client items in this solution.
   * Hardware/kit-only and diagnostic-only solutions resolve to $0 — Store
   * hardware and kit checkouts never carry an MSP onboarding minimum.
   */
  onboarding?: OnboardingResolution;
  /** SKUs of hardware/kit lines, which are never subject to MSP minimums. */
  hardwareSkus?: string[];
};

export function money(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function isRecurringPricingType(pricingType: CommercePricingType): boolean {
  return (
    pricingType === "monthly" ||
    pricingType === "yearly" ||
    pricingType === "per_user" ||
    pricingType === "per_endpoint" ||
    pricingType === "per_device" ||
    pricingType === "per_location" ||
    pricingType === "per_seat"
  );
}

export function pricingBucket(pricingType: CommercePricingType): CanonicalSolutionLine["bucket"] {
  if (pricingType === "yearly") return "annual";
  if (isRecurringPricingType(pricingType)) return "monthly";
  return "dueToday";
}

export function billingLabel(pricingType: CommercePricingType, unit?: string): string {
  switch (pricingType) {
    case "one_time":
      return "One-time";
    case "yearly":
      return unit ? `Per ${unit} / year` : "Annual";
    case "monthly":
      return unit ? `Per ${unit} / month` : "Monthly";
    case "per_hour":
      return "Hourly / as used";
    case "per_user":
    case "per_seat":
      return "Per user / month";
    case "per_endpoint":
    case "per_device":
      return "Per endpoint / month";
    case "per_location":
      return "Per site / month";
    default:
      return "Quoted";
  }
}

function findProduct(
  catalog: CommerceProduct[],
  productId: string,
  sku?: string,
): CommerceProduct | undefined {
  const byId = catalog.find((product) => product.id === productId);
  if (!byId) return undefined;
  if (sku && byId.sku !== sku) return undefined;
  return byId;
}

/**
 * Recalculate a solution from catalog list prices.
 * Client-supplied unit prices are ignored — they are not authoritative.
 */
export function computeSolutionSnapshot(
  lines: SolutionLineInput[],
  catalog: CommerceProduct[],
  options: { sites?: number } = {},
): SolutionSnapshot {
  const merged = new Map<string, number>();
  for (const line of lines) {
    if (!line || typeof line.productId !== "string") continue;
    const quantity = Number(line.quantity);
    if (!Number.isFinite(quantity)) continue;
    merged.set(line.productId, (merged.get(line.productId) ?? 0) + quantity);
  }

  const canonical: CanonicalSolutionLine[] = [];
  for (const [productId, rawQuantity] of merged) {
    const input = lines.find((line) => line.productId === productId);
    const product = findProduct(catalog, productId, input?.sku);
    if (!product || product.isContractOnly || !product.isCheckoutEnabled) continue;
    const quantity = Math.min(10000, Math.max(product.minimumQuantity, Math.floor(rawQuantity)));
    const unitPrice = money(product.basePrice);
    const bucket = pricingBucket(product.pricingType);
    let lineTotal = money(unitPrice * quantity);
    let monthlyMinimumApplied = false;
    // Hub monthlyMinimum rules apply to monthly managed / small-client lines only.
    // Hardware, kits, one-time, and annual lines are never raised to an MSP minimum.
    if (
      bucket === "monthly" &&
      product.pricingType !== "yearly" &&
      !isHardwareOrKitLine(product.sku, product.category)
    ) {
      const floored = enforceSkuMonthlyMinimum({
        sku: product.sku,
        category: product.category,
        lineMonthly: lineTotal,
        sites: options.sites,
      });
      lineTotal = floored.monthly;
      monthlyMinimumApplied = floored.minimumApplied;
    }
    canonical.push({
      productId: product.id,
      sku: product.sku,
      name: product.name,
      quantity,
      unitPrice,
      lineTotal,
      monthlyMinimumApplied,
      pricingType: product.pricingType,
      pricingUnit: product.pricingUnit || "unit",
      bucket,
    });
  }

  const totals: SolutionTotals = {
    dueToday: money(canonical.filter((line) => line.bucket === "dueToday").reduce((sum, line) => sum + line.lineTotal, 0)),
    monthly: money(canonical.filter((line) => line.bucket === "monthly").reduce((sum, line) => sum + line.lineTotal, 0)),
    annual: money(canonical.filter((line) => line.bucket === "annual").reduce((sum, line) => sum + line.lineTotal, 0)),
    oneTime: 0,
    recurringMonthlyEquivalent: 0,
    itemCount: canonical.reduce((sum, line) => sum + line.quantity, 0),
    lineCount: canonical.length,
  };
  totals.oneTime = totals.dueToday;
  totals.recurringMonthlyEquivalent = money(totals.monthly + totals.annual / 12);

  const productById = new Map(catalog.map((product) => [product.id, product]));
  const onboarding = resolveOnboardingForSkus(
    canonical.map((line) => ({ sku: line.sku, category: productById.get(line.productId)?.category })),
    { monthlyRecurring: totals.recurringMonthlyEquivalent },
  );
  const hardwareSkus = canonical
    .filter((line) => isHardwareOrKitLine(line.sku, productById.get(line.productId)?.category))
    .map((line) => line.sku);

  return { lines: canonical, totals, onboarding, hardwareSkus };
}
