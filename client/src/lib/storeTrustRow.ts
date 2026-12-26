import { formatAddressOneLine } from "@shared/companyContact";
import type { StorePlanOption } from "./storeAppModel";

/**
 * The three short promises under the Store's main button. Each one is a fact
 * DE already states elsewhere; the source is noted beside it.
 */
export interface StoreTrustItem {
  id: "billing" | "first-month" | "local";
  title: string;
  detail: string;
  href?: string;
}

/**
 * MSA v2026-10 §6.5 covers the first Managed Services order for ProActive
 * Office and Business (and ProActive IT); §6.10 gives every order a 30-day
 * evaluation period. Enterprise and GCC High get the §6.10 line.
 */
export function firstMonthTrustItem(plan: Pick<StorePlanOption, "baseTier" | "isGcch">): StoreTrustItem {
  const moneyBack = !plan.isGcch && (plan.baseTier === "office" || plan.baseTier === "business");
  return moneyBack
    ? {
        id: "first-month",
        title: "30-day money back",
        detail: "On your first ProActive plan, cancel in 30 days for a full refund.",
        href: "/legal/msa",
      }
    : {
        id: "first-month",
        title: "30-day evaluation",
        detail: "Either side can end a new order in its first 30 days.",
        href: "/legal/msa",
      };
}

export function storeTrustItems(plan: Pick<StorePlanOption, "baseTier" | "isGcch">): StoreTrustItem[] {
  return [
    {
      id: "billing",
      title: "No surprise bills",
      detail: "Estimates only. DE confirms your price before anything is billed.",
    },
    firstMonthTrustItem(plan),
    {
      id: "local",
      title: "Local team",
      detail: "Based in " + formatAddressOneLine() + ".",
    },
  ];
}
