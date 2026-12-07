/**
 * DE offering names and rules shared by every marketing page (2026-10-22).
 *
 * - The Cyber Risk Assessment is REQUIRED before Fully Managed and Co-Managed IT.
 * - The third lane serves businesses under 30 users, in Arizona and beyond: DE buys,
 *   sets up, tests and ships the devices, and provides per-user licenses. No assessment
 *   required. Distributors are never named publicly.
 * - 24/7 MDR / SOC is included in ProActive Enterprise and Enterprise GCCH, and is a
 *   paid add-on for other plans.
 */

export {
  MDR_TIER_LINE,
  MDR_QUALIFIER,
  MONITORING_BASE_LINE,
  SLA_TARGETS_LINE,
  TWENTY_FOUR_SEVEN_TIERS,
} from "@shared/publicServiceClaims";

/** Final name for the under-30-user lane. Keep every mention on this constant. */
export const THIRD_LANE_NAME = "Ready-to-Work IT";

/** One sentence for pages that must state the assessment rule. */
export const ASSESSMENT_REQUIRED_LINE =
  "Fully managed and co-managed plans start with a required Cyber Risk Assessment.";
