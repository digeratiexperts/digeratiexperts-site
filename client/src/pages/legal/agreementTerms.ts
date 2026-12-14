/**
 * Version and effective-date facts shared by the MSA, the Invoice Terms and
 * the version archive.
 *
 * New clients: the terms apply from the publish date. Existing clients: the
 * prior terms keep applying until 30 days after DE gives written notice
 * (MSA Section 5.7).
 */

export const AGREEMENT_VERSION = "v2026.10";

/** Set to the publish date when the full text goes live. */
export const AGREEMENT_PUBLISH_DATE = "December 8, 2026";

export const AGREEMENT_PATHS = {
  msa: "/legal/msa",
  invoiceTerms: "/legal/invoice-terms",
  archive: "/legal/archive",
} as const;