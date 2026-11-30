/**
 * Staff Pay Now needs a complete US billing address: sales tax is calculated
 * from it (server/services/salesTax.ts, which re-checks the same rules).
 */
import { normalizeUsRegion } from "@shared/deStoreContract";
import { isUsSalesCountry } from "@shared/storeSalesTerritory";

export type AddressField = "line1" | "city" | "state" | "postalCode" | "country";

/** The address fields still missing or malformed. */
export function missingBillingAddress(data: Partial<Record<AddressField, string>>): AddressField[] {
  const missing: AddressField[] = [];
  if (!data.line1?.trim()) missing.push("line1");
  if (!data.city?.trim()) missing.push("city");
  if (!normalizeUsRegion(data.state)) missing.push("state");
  if (!/^\d{5}(-\d{4})?$/.test(data.postalCode?.trim() ?? "")) missing.push("postalCode");
  if (!isUsSalesCountry(data.country)) missing.push("country");
  return missing;
}

export const ADDRESS_ERRORS: Record<AddressField, string> = {
  country: "Enter US only if this billing address is in the United States.",
  line1: "Street address is required for Pay Now",
  city: "City is required for Pay Now",
  state: "Use the two-letter state code, e.g. AZ",
  postalCode: "Use a 5-digit ZIP code",
};
