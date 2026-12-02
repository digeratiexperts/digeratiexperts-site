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

/** Unpriced combined / SASE store entries until a public price is approved. */
export const PRICING_AFTER_REVIEW_LABEL = "Pricing after review";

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
