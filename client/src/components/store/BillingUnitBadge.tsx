import { storeSkuBilling, type StoreSkuLike } from "@shared/billingTaxonomy";

/**
 * Small canonical billing-unit badge for a Store SKU (for example "Per User",
 * "Per Site", "Hardware & Kits"). Price and estimate labels stay unchanged.
 */
export function BillingUnitBadge({ product, tone = "light", className = "" }: { product: StoreSkuLike; tone?: "light" | "dark"; className?: string }) {
  const billing = storeSkuBilling(product);
  const colors = tone === "dark" ? "border-white/20 bg-white/5 text-white/75" : "border-black/10 bg-black/[0.03] text-black/60";
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium leading-4 ${colors} ${className}`}
      title={billing.invoiceReasonLabel}
      data-testid={`billing-unit-${product.sku}`}
      data-billing-unit={billing.billingUnit}
    >
      Billed: {billing.billingUnitLabel}
    </span>
  );
}
