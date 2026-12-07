/**
 * Vendor logo assets for store merchandising (brief point 9).
 * Files live at /images/vendors/<slug>.png — copied from DE-supplied assets.
 * Catalog has no vendor fields yet; map real SKUs / categories to known DE stack.
 */

export const VENDOR_LOGO_BASE = "/images/vendors";

/** Clean slug → display name for logos we shipped. */
export const vendorLogoCatalog: Record<string, string> = {
  "1password": "1Password",
  atakama: "Atakama",
  augmentt: "Augmentt",
  avanan: "Avanan",
  axcient: "Axcient",
  bitdefender: "Bitdefender",
  blackpoint: "Blackpoint",
  bvoip: "bvoip",
  cis: "CIS",
  cloudflare: "Cloudflare",
  coro: "Coro",
  "cove-data-protection": "Cove Data Protection",
  cyberfox: "CyberFOX",
  cyrisma: "Cyrisma",
  cytracom: "Cytracom",
  "cytracom-controlone": "Cytracom ControlOne",
  "d-h-distributing": "D&H Distributing",
  dropsuite: "Dropsuite",
  egnyte: "Egnyte",
  gtia: "GTIA",
  hatz: "Hatz",
  hudu: "Hudu",
  huntress: "Huntress",
  jumpcloud: "JumpCloud",
  kaseya: "Kaseya",
  keeper: "Keeper",
  lenovo: "Lenovo",
  liongard: "Liongard",
  mimecast: "Mimecast",
  msp360: "MSP360",
  mspbots: "MSPBots",
  narmada: "Narmada",
  nerdio: "Nerdio",
  ninjaone: "NinjaOne",
  ninjio: "NINJIO",
  nodeware: "Nodeware",
  opti9: "Opti9",
  pax8: "Pax8",
  proofpoint: "Proofpoint",
  qualys: "Qualys",
  rewst: "Rewst",
  scalepad: "ScalePad",
  seedpodcyber: "Seedpod Cyber",
  sonicwall: "SonicWall",
  sophos: "Sophos",
  "td-synnex": "TD Synnex",
  telivy: "Telivy",
  threatlocker: "ThreatLocker",
  todyl: "Todyl",
  "uplevel-systems": "Uplevel Systems",
  wazuh: "Wazuh",
  zoho: "Zoho",
};

/** SKU → vendor slug (DE architecture stack, not invented products). */
export const skuVendorMap: Record<string, string> = {
  // Managed packages — stack vendors as merchandising identity
  "DE-SVC-MGD-OFFICE-MO": "ninjaone",
  "DE-SVC-MGD-WORKPLACE-MO": "ninjaone",
  "DE-SVC-MGD-BCDR-MO": "opti9",
  "DE-SVC-COMANAGED-CUSTOM-MO": "ninjaone",
  // Co-managed
  "DE-SVC-CM-ENDPOINT-CORE-MO": "coro",
  "DE-SVC-CM-ENDPOINT-EDR-MO": "coro",
  "DE-SVC-CM-EMAIL-SEC-MO": "mimecast",
  "DE-SVC-CM-IDENTITY-CORE-MO": "jumpcloud",
  "DE-SVC-CM-SAAS-MGMT-MO": "augmentt",
  "DE-SVC-CM-HELPDESK-ASSIST-MO": "ninjaone",
  "DE-SVC-CM-SERVER-MON-MO": "ninjaone",
  "DE-SVC-CM-ONBOARD-S-OT": "hudu",
  "DE-SVC-CM-ONBOARD-M-OT": "hudu",
  "DE-SVC-CM-ONBOARD-L-OT": "hudu",
  "DE-SVC-CM-DOC-PACK-OT": "hudu",
  // Network / SASE
  "DE-SVC-NET-ENG-HR": "sonicwall",
  "DE-SVC-NET-ONSITE-HR": "sonicwall",
  "DE-SVC-NET-CUTOVER-OT": "todyl",
  // UCaaS
  "DE-SVC-UC-SEAT-STD-MO": "cytracom",
  "DE-SVC-UC-SEAT-PRO-MO": "cytracom",
  "DE-SVC-UC-AUTOATT-MO": "cytracom",
  "DE-SVC-UC-SMS-MO": "cytracom",
  "DE-SVC-UC-ONBOARD-S-OT": "cytracom",
  "DE-SVC-UC-ONBOARD-M-OT": "cytracom",
  "DE-SVC-UC-ONBOARD-L-OT": "cytracom",
  "DE-SVC-UC-PORT-OT": "cytracom",
  "DE-SVC-UC-CALLFLOW-OT": "cytracom",
  // Hardware
  "DE-HW-PROV-ENDPOINT-OT": "lenovo",
  "DE-HW-PROV-NET-OT": "sonicwall",
  "DE-HW-PROV-VOIP-OT": "cytracom",
  "DE-HW-NET-FW-SMB-OT": "sonicwall",
  "DE-HW-NET-SW-24-OT": "sonicwall",
  "DE-HW-NET-AP-BIZ-OT": "sonicwall",
  "DE-HW-ENDPOINT-PC-BASE-OT": "lenovo",
  "DE-HW-ENDPOINT-LT-BASE-OT": "lenovo",
  "DE-HW-UC-PHONE-STD-OT": "cytracom",
  "DE-HW-UC-PHONE-EXEC-OT": "cytracom",
  "DE-HW-SHIP-HANDLE-OT": "d-h-distributing",
  // Digital / awareness / assessments
  "DE-DIG-TRN-AWARE-BASIC-YR": "ninjio",
  "DE-DIG-TRN-AWARE-PRO-YR": "ninjio",
  "DE-DIG-TRN-ONBOARD-OT": "ninjio",
  "DE-DIG-ASMT-PHISH-MO": "ninjio",
  "DE-DIG-ASMT-CSRA-OT": "telivy",
  "DE-DIG-ASMT-QUICK-OT": "seedpodcyber",
  "DE-DIG-ASMT-DMARC-OT": "mimecast",
  "DE-DIG-TPL-POLICY-CORE-OT": "cis",
  "DE-DIG-TPL-POLICY-ADV-OT": "cis",
  "DE-DIG-TPL-BCP-OT": "opti9",
  // Professional
  "DE-SVC-CONSULT-VCIO-HR": "zoho",
};

/**
 * DE-owned security services sold as DE Security Foundation / Managed Threat
 * Protection (#226). Provider identity (Guardz primary, Blackpoint alternate)
 * is internal, so these SKUs carry no third-party mark: they skip the SKU map,
 * the category fallback and text inference, and render the DE mark instead.
 */
export const deOwnedServiceSkus: ReadonlySet<string> = new Set([
  "DE-SVC-MGD-BUSINESS-MO",
  "DE-SVC-MGD-ENTERPRISE-MO",
  "DE-SVC-MGD-CYBER-MO",
  "DE-DIG-TPL-IR-RUNBOOK-OT",
  "DE-SVC-NET-MANAGED-CORE-MO",
  "DE-SVC-NET-MANAGED-ADV-MO",
  "DE-SVC-NET-MANAGED-MSITE-MO",
  "DE-SVC-NET-ZT-CONNECT-MO",
  "DE-SVC-NET-SECURESITE-PRO-MO",
  "DE-SVC-UC-SEAT-STD-MO",
  "DE-SVC-UC-SEAT-PRO-MO",
  "DE-SVC-UC-AUTOATT-MO",
  "DE-SVC-UC-SMS-MO",
  "DE-SVC-UC-ONBOARD-S-OT",
  "DE-SVC-UC-ONBOARD-M-OT",
  "DE-SVC-UC-ONBOARD-L-OT",
  "DE-SVC-UC-PORT-OT",
  "DE-SVC-UC-CALLFLOW-OT",
]);

/** Security providers that never appear as a Store mark on a DE-owned service. */
export const internalSecurityProviderSlugs: ReadonlySet<string> = new Set(["guardz", "blackpoint"]);

/** Delivery providers for the DE networking lineup; never shown as a Store mark. */
export const internalNetworkingProviderSlugs: ReadonlySet<string> = new Set([
  "todyl",
  "uplevel-systems",
  "cytracom-controlone",
  "timus",
]);

export function isDeOwnedServiceSku(sku: string): boolean {
  return deOwnedServiceSkus.has(sku);
}

/** Soft category defaults when a SKU is unmapped (still real DE stack vendors). */
export const categoryVendorFallback: Partial<Record<string, string>> = {
  contract_services: "ninjaone",
  comanaged_subscriptions: "coro",
  comanaged_onboarding: "hudu",
  networking_projects: "sonicwall",
  ucaas_subscriptions: "cytracom",
  ucaas_setup: "cytracom",
  hardware_provisioning: "lenovo",
  hardware_physical: "lenovo",
  hardware_handling: "d-h-distributing",
  digital_assessments: "seedpodcyber",
  digital_templates: "cis",
  digital_training: "ninjio",
  professional_services: "zoho",
};

export function vendorLogoUrl(slug: string): string {
  return `${VENDOR_LOGO_BASE}/${slug}.png`;
}

export function resolveVendorSlug(
  sku: string,
  category?: string
): string | null {
  if (isDeOwnedServiceSku(sku)) return null;
  const mapped = skuVendorMap[sku];
  if (mapped && vendorLogoCatalog[mapped]) return mapped;
  if (category) {
    const fallback = categoryVendorFallback[category];
    if (fallback && vendorLogoCatalog[fallback]) return fallback;
  }
  return null;
}

export function getVendorForSku(
  sku: string,
  category?: string
): { slug: string; name: string; logoUrl: string } | null {
  const slug = resolveVendorSlug(sku, category);
  if (!slug || !vendorLogoCatalog[slug]) return null;
  return { slug, name: vendorLogoCatalog[slug], logoUrl: vendorLogoUrl(slug) };
}

/** Heuristic fallback from product name/description when SKU unmapped. */
export function inferVendorFromText(text: string): { slug: string; name: string; logoUrl: string } | null {
  const hay = text.toLowerCase();
  const hints: [string, string][] = [
    ["jumpcloud", "jumpcloud"],
    ["mimecast", "mimecast"],
    ["coro", "coro"],
    ["blackpoint", "blackpoint"],
    ["huntress", "huntress"],
    ["sophos", "sophos"],
    ["proofpoint", "proofpoint"],
    ["threatlocker", "threatlocker"],
    ["sonicwall", "sonicwall"],
    ["ninjaone", "ninjaone"],
    ["keeper", "keeper"],
    ["1password", "1password"],
    ["opti9", "opti9"],
    ["axcient", "axcient"],
    ["cove", "cove-data-protection"],
    ["todyl", "todyl"],
    ["cytracom", "cytracom"],
    ["bvoip", "bvoip"],
    ["nerdio", "nerdio"],
    ["wazuh", "wazuh"],
    ["zoho", "zoho"],
    ["qualys", "qualys"],
    ["bitdefender", "bitdefender"],
  ];
  for (const [needle, slug] of hints) {
    if (hay.includes(needle) && vendorLogoCatalog[slug]) {
      return { slug, name: vendorLogoCatalog[slug], logoUrl: vendorLogoUrl(slug) };
    }
  }
  return null;
}
