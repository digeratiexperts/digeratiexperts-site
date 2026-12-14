/** Canonical public names for the DE networking lineup (decision of 2026-12-02). */

export const DE_ZEROTRUST_CONNECT_SASE = "DE ZeroTrust Connect SASE";
export const DE_CORESTACK_NETWORK = "DE CoreStack Network";
export const DE_SECURESITE_PRO = "DE SecureSite Pro";

/** End-user action label in the portal, help text, and DE Desk replies. */
export const CONNECT_TO_OFFICE_LABEL = "Connect to office";

export const CONNECT_TO_OFFICE_PATH = "/portal/connect-to-office";
export const CONNECT_TO_OFFICE_LEGACY_PATH = "/portal/vpn";

export const DE_ZEROTRUST_CONNECT_SASE_SKU = "DE-SVC-NET-ZT-CONNECT-MO";
export const DE_SECURESITE_PRO_SKU = "DE-SVC-NET-SECURESITE-PRO-MO";

/** Used when a public figure cannot be shown. */
export const PRICING_AFTER_REVIEW_LABEL = "Pricing after review";

/** Official network planner (noindex). Source of the SASE rate and the combined-saving estimate. */
export const OFFICIAL_NETWORK_PLANNER_PATH = "/official-network-planner";

/** Planner list rate for DE ZeroTrust Connect SASE. Shown as an estimate, never as a checkout price. */
export const ZT_CONNECT_ESTIMATE_PER_USER_MONTHLY = 29;

export const ZT_CONNECT_ESTIMATE_LABEL = "$29 / user / month, estimate";

export const SECURESITE_PRO_ESTIMATE_LABEL = "Estimate from the planner";

export const NETWORK_PRICING_ESTIMATE_NOTE =
  "This figure is an estimate, not a quote. Final price is confirmed after review of company size, compliance, and complexity.";

export const SECURESITE_PRO_ESTIMATE_NOTE =
  "Combined pricing is estimated in the official network planner and includes a 10% combined saving when DE ZeroTrust Connect SASE and DE CoreStack Network are selected together. This figure is an estimate, not a quote. Final price is confirmed after review of company size, compliance, and complexity.";

export const NETWORK_PLANNER_LINK_LABEL = "Open the official network planner";

export const NETWORKING_LINEUP = {
  zeroTrustConnect: {
    name: DE_ZEROTRUST_CONNECT_SASE,
    sku: DE_ZEROTRUST_CONNECT_SASE_SKU,
  },
  coreStack: {
    name: DE_CORESTACK_NETWORK,
  },
  secureSitePro: {
    name: DE_SECURESITE_PRO,
    sku: DE_SECURESITE_PRO_SKU,
  },
} as const;
