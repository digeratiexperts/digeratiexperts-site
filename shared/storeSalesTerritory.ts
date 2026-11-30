export const COUNTRY_NOT_SERVED_MESSAGE = "We cannot accept orders for this address. You have not been charged.";

export function isUsSalesCountry(country: unknown): boolean {
  return typeof country === "string" && country.trim().toUpperCase() === "US";
}
