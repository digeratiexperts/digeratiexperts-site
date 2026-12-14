/**
 * Documents a buyer accepts before a store order is paid.
 *
 * The wording of every document belongs to Legal. This file only lists which
 * published page applies, which version is current, and when it applies. A
 * document with `version: null` has no approved text yet; online payment stays
 * closed for any cart that needs it, so an order can never be paid against a
 * draft. Setting a version is a reviewed change that names who approved it.
 *
 * These four versions stay null until Joseph approves the MSA and the
 * published store texts. Text drift between the site pages and the source
 * documents has to be fixed first. The label proposed for that approval is
 * `2026.10-store`. Do not set the versions, or approvedBy, ahead of that.
 *
 * The pages themselves are published by the legal-pages work (see
 * /legal/store-terms-of-sale and the related store policy routes).
 */

export type StoreAgreementTrigger = "every_order" | "hardware";

export interface StoreOrderAgreement {
  key: string;
  title: string;
  href: string;
  /** Current approved version; null keeps online payment closed for carts that need it. */
  version: string | null;
  appliesTo: StoreAgreementTrigger;
  approvedBy: { by: string; on: string } | null;
}

export const STORE_ORDER_AGREEMENTS: readonly StoreOrderAgreement[] = [
  {
    key: "store-terms-of-sale",
    title: "Store Terms of Sale",
    href: "/legal/store-terms-of-sale",
    version: null,
    appliesTo: "every_order",
    approvedBy: null,
  },
  {
    key: "store-return-and-refund",
    title: "Return and Refund Policy",
    href: "/legal/return-and-refund",
    version: null,
    appliesTo: "every_order",
    approvedBy: null,
  },
  {
    key: "store-limited-warranty",
    title: "Limited Warranty",
    href: "/legal/limited-warranty",
    version: null,
    appliesTo: "hardware",
    approvedBy: null,
  },
  {
    key: "store-preinstalled-software",
    title: "Preinstalled Software Notice",
    href: "/legal/preinstalled-software",
    version: null,
    appliesTo: "hardware",
    approvedBy: null,
  },
];

export interface AgreementAcceptanceInput {
  key: string;
  version: string;
}

/** The documents that apply to a cart. */
export function agreementsForCart(
  cart: { hasHardware: boolean },
  agreements: readonly StoreOrderAgreement[] = STORE_ORDER_AGREEMENTS,
): StoreOrderAgreement[] {
  return agreements.filter((a) => a.appliesTo === "every_order" || (a.appliesTo === "hardware" && cart.hasHardware));
}

export type AgreementCheck =
  | { ok: true; accepted: Array<{ key: string; version: string }> }
  | { ok: false; code: "AGREEMENTS_NOT_APPROVED"; keys: string[] }
  | { ok: false; code: "AGREEMENTS_REQUIRED"; keys: string[] };

/**
 * Every applicable document must have an approved version, and the buyer must
 * have accepted exactly that version. Extra or stale acceptances are ignored.
 */
export function checkAgreementAcceptances(
  required: readonly StoreOrderAgreement[],
  supplied: unknown,
): AgreementCheck {
  const notApproved = required.filter((a) => !a.version).map((a) => a.key);
  if (notApproved.length > 0) return { ok: false, code: "AGREEMENTS_NOT_APPROVED", keys: notApproved };

  const given = new Map<string, string>();
  if (Array.isArray(supplied)) {
    for (const raw of supplied) {
      if (!raw || typeof raw !== "object") continue;
      const { key, version } = raw as Record<string, unknown>;
      if (typeof key === "string" && typeof version === "string") given.set(key, version);
    }
  }
  const missing = required.filter((a) => given.get(a.key) !== a.version).map((a) => a.key);
  if (missing.length > 0) return { ok: false, code: "AGREEMENTS_REQUIRED", keys: missing };
  return { ok: true, accepted: required.map((a) => ({ key: a.key, version: a.version as string })) };
}
