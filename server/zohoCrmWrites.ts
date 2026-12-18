/**
 * Zoho CRM writes from website forms. The Hub outbox already receives the
 * same leads, quotes and solution requests. Set ZOHO_CRM_WRITES=false after
 * that receipt is confirmed so the site stops calling Zoho.
 *
 * Unset or any other value keeps the current (soft-fail) Zoho calls, so a
 * deploy changes nothing until the setting is made.
 */
export function zohoCrmWritesEnabled(
  raw: string | undefined = process.env.ZOHO_CRM_WRITES,
): boolean {
  return raw !== "false";
}
