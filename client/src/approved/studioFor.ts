/** Shared presentation only. Auth, eligibility, pricing and routing stay in their owning surfaces. */
export function studioFor(location: string) {
  const path = location.split(/[?#]/)[0].toLowerCase();
  const area = path.split("/")[1] || "home";
  if (/^(version-|concepts$|internal$|admin$|sandbox$)/.test(area)) return undefined;
  if (area === "portal") return "portal";
  if (area === "store" || path.startsWith("/solutions/request")) return "store";
  if (["support", "help-desk"].includes(area)) return "support";
  if (["resources", "blog", "trust", "legal"].includes(area)) return "reading";
  if (["book", "contact", "assessment", "quote-wizard", "quote-confirmation", "thank-you-success-page"].includes(area)) return "contact";
  if (area.includes("pricing") || area.includes("matrix")) return "pricing";
  if (["solutions", "services"].includes(area)) return "services";
  if (area === "industries") return "industry";
  if (area === "home") return "home";
  if (["locations", "about"].includes(area)) return "local";
  return "public";
}
