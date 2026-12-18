/**
 * Public Zoho widgets and Assist links stay as they are until this switch is
 * on. When VITE_RETIRE_ZOHO_PUBLIC_WIDGETS=1, the marketing Desk script is
 * not loaded, the booking calendar uses the Hub booking URL (or /contact),
 * and the Assist links are hidden unless VITE_REMOTE_SUPPORT_URL is set.
 *
 * Off by default so a deploy changes nothing until that value is set.
 */

/** Same rule as other public site switches: only the string "1" turns it on. */
export function publicZohoWidgetsRetired(
  raw: string | undefined = import.meta.env.VITE_RETIRE_ZOHO_PUBLIC_WIDGETS,
): boolean {
  return raw === "1";
}

/**
 * Accept a site-relative path or an https URL. Reject anything else so a
 * mistyped setting cannot become a javascript: link.
 */
export function safePublicUrl(raw: string | undefined): string | null {
  if (typeof raw !== "string") return null;
  const value = raw.trim();
  if (!value) return null;
  if (value.startsWith("/") && !value.startsWith("//") && !value.includes("\\")) {
    return value;
  }
  try {
    const url = new URL(value);
    if (url.protocol === "https:") return url.toString();
  } catch {
    return null;
  }
  return null;
}

export function hubBookingUrl(
  raw: string | undefined = import.meta.env.VITE_HUB_BOOKING_URL,
): string {
  return safePublicUrl(raw) ?? "/contact";
}

export function remoteSupportUrl(
  raw: string | undefined = import.meta.env.VITE_REMOTE_SUPPORT_URL,
): string | null {
  return safePublicUrl(raw);
}
