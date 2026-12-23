/**
 * Digerati Experts canonical invoice line-item & reason taxonomy.
 *
 * Shared keys across the Intelligence Hub, Store, Client Portal and telemetry so
 * every charge shows an obvious billing unit, plain-English reason and source
 * reference. Mirrors Hub schema `de.invoice-taxonomy/v1`.
 */

export const INVOICE_TAXONOMY_SCHEMA = "de.invoice-taxonomy/v1" as const;

export const CANONICAL_BILLING_UNITS = [
  "per_user",
  "per_site",
  "per_device",
  "per_company",
  "per_data_unit",
  "project_fixed",
  "hardware_kit",
  "remote_labor",
  "onsite_visit",
  "adjustment_credit",
] as const;

export type BillingUnit = (typeof CANONICAL_BILLING_UNITS)[number];

export const INVOICE_ROLLUP_BUCKETS = [
  "managed_services",
  "service_desk",
  "projects_assessments",
  "hardware_store",
  "adjustments_credits",
] as const;

export type InvoiceRollupBucket = (typeof INVOICE_ROLLUP_BUCKETS)[number];

export interface BillingUnitDefinition {
  billingUnit: BillingUnit;
  /** Short client-facing badge label. */
  label: string;
  rollupBucket: InvoiceRollupBucket;
  /** Plain-English default reason shown when a line has no specific reason. */
  defaultInvoiceReason: string;
  /** What this unit covers (internal description). */
  covers: string;
}

export const BILLING_UNIT_DEFINITIONS: Record<BillingUnit, BillingUnitDefinition> = {
  per_user: {
    billingUnit: "per_user",
    label: "Per User",
    rollupBucket: "managed_services",
    defaultInvoiceReason: "Monthly ProActive Ecosystem and licensed seats for active users",
    covers: "ProActive Ecosystem seats, M365/licensing, IAM/email security, UCaaS seats",
  },
  per_site: {
    billingUnit: "per_site",
    label: "Per Site",
    rollupBucket: "managed_services",
    defaultInvoiceReason: "Monthly site plan and managed network services for each location",
    covers: "DE Essentials / Custom Buildout site plans, managed firewall/network, Wi-Fi/WAN, multi-site add-ons",
  },
  per_device: {
    billingUnit: "per_device",
    label: "Per Device",
    rollupBucket: "managed_services",
    defaultInvoiceReason: "Monthly management for each covered device",
    covers: "Servers, workstations, kiosks, shared/unassigned endpoints, network gear",
  },
  per_company: {
    billingUnit: "per_company",
    label: "Per Company",
    rollupBucket: "managed_services",
    defaultInvoiceReason: "Monthly company-wide program or minimum for your organization",
    covers: "Tenant-wide programs, compliance/vCISO retainer, org base, monthly minimum true-up",
  },
  per_data_unit: {
    billingUnit: "per_data_unit",
    label: "Per GB / TB",
    rollupBucket: "managed_services",
    defaultInvoiceReason: "Storage or usage billed by data volume",
    covers: "Backup/BCDR storage volume & overages, cloud archiving, log retention, telecom usage",
  },
  project_fixed: {
    billingUnit: "project_fixed",
    label: "Fixed Project / Assessment",
    rollupBucket: "projects_assessments",
    defaultInvoiceReason: "Fixed-price project, onboarding or assessment",
    covers: "Onboarding/stabilization, CSRA/Security Snapshot, migrations, milestone SOWs",
  },
  hardware_kit: {
    billingUnit: "hardware_kit",
    label: "Hardware & Kits",
    rollupBucket: "hardware_store",
    defaultInvoiceReason: "Hardware, kits, shipping and protection (separate from managed service minimums)",
    covers: "Devices, ready-to-work kits, shipping & protection — always separate from MSP minimums",
  },
  remote_labor: {
    billingUnit: "remote_labor",
    label: "Remote Service Desk",
    rollupBucket: "service_desk",
    defaultInvoiceReason: "Remote support time outside your plan or drawn from a prepaid support block",
    covers: "Out-of-scope remote support, after-hours/emergency, prepaid support block drawdown",
  },
  onsite_visit: {
    billingUnit: "onsite_visit",
    label: "Onsite Dispatch",
    rollupBucket: "service_desk",
    defaultInvoiceReason: "Onsite visit, dispatch or physical installation",
    covers: "Scheduled or emergency onsite dispatch, smart-hands, physical installs",
  },
  adjustment_credit: {
    billingUnit: "adjustment_credit",
    label: "Adjustment / Credit",
    rollupBucket: "adjustments_credits",
    defaultInvoiceReason: "Billing adjustment, proration or credit applied to your account",
    covers: "Mid-cycle prorations, TechPoints/Cash-Back credits, SLA/billing adjustments",
  },
};

export const INVOICE_ROLLUP_BUCKET_LABELS: Record<InvoiceRollupBucket, string> = {
  managed_services: "Managed Services",
  service_desk: "Service Desk & Onsite",
  projects_assessments: "Projects & Assessments",
  hardware_store: "Hardware & Store Orders",
  adjustments_credits: "Adjustments & Credits",
};

export const SOURCE_REF_KINDS = ["Agreement", "SOW", "Order", "Ticket", "Telemetry", "Credit"] as const;
export type SourceRefKind = (typeof SOURCE_REF_KINDS)[number];

/** Reference back to the record that caused the charge, e.g. "Agreement #A-1042" or "Ticket #8812". */
export type SourceRef = string;

/** Standard invoice line fields shared by Hub, Store, Portal and telemetry. */
export interface CanonicalInvoiceLine {
  billingUnit: BillingUnit;
  rollupBucket: InvoiceRollupBucket;
  invoiceReason: string;
  invoiceReasonLabel: string;
  quantity: number;
  unitRateCents: number;
  sourceRef?: SourceRef;
}

export function isBillingUnit(value: unknown): value is BillingUnit {
  return typeof value === "string" && (CANONICAL_BILLING_UNITS as readonly string[]).includes(value);
}

export function billingUnitLabel(unit: BillingUnit): string {
  return BILLING_UNIT_DEFINITIONS[unit].label;
}

export function rollupBucketForBillingUnit(unit: BillingUnit): InvoiceRollupBucket {
  return BILLING_UNIT_DEFINITIONS[unit].rollupBucket;
}

export function formatSourceRef(kind: SourceRefKind, id: string | number): string {
  return `${kind} #${String(id).replace(/^#/, "")}`;
}

export interface LegacyStoreUnitMapping {
  billingUnit: BillingUnit;
  billingUnitLabel: string;
  rollupBucket: InvoiceRollupBucket;
  invoiceReason: string;
  invoiceReasonLabel: string;
  defaultInvoiceReason: string;
}

const HARDWARE_CATEGORIES = new Set(["hardware_physical", "hardware_provisioning"]);

function reasonKey(unit: BillingUnit, suffix: string): string {
  return `${unit}.${suffix}`;
}

function result(billingUnit: BillingUnit, suffix: string, label?: string): LegacyStoreUnitMapping {
  const def = BILLING_UNIT_DEFINITIONS[billingUnit];
  const text = label ?? def.defaultInvoiceReason;
  return {
    billingUnit,
    billingUnitLabel: def.label,
    rollupBucket: def.rollupBucket,
    invoiceReason: reasonKey(billingUnit, suffix),
    invoiceReasonLabel: text,
    defaultInvoiceReason: text,
  };
}

/**
 * Map an existing Store pricing unit (`per_user`, `per_location`, `per_endpoint`,
 * `per_device`, `per_seat`, `per_hour`, `monthly`, `yearly`, `one_time`) to the
 * canonical billing unit, using the SKU category and SKU code as hints.
 */
export function mapLegacyStoreUnitToCanonical(
  unit: string | null | undefined,
  category?: string | null,
  sku?: string | null,
): LegacyStoreUnitMapping {
  const u = (unit ?? "").trim().toLowerCase();
  const cat = (category ?? "").trim().toLowerCase();
  const code = (sku ?? "").trim().toUpperCase();
  const hardware = HARDWARE_CATEGORIES.has(cat) || code.startsWith("DE-HW-PROV") || code.startsWith("DE-HW-NET") || code.startsWith("DE-HW-ENDPOINT") || code.startsWith("DE-HW-UC") || code.startsWith("DE-HW-INFRA");
  const onsiteHint = /ONSITE|FIELD|INSTALL|DISPATCH/.test(code);

  switch (u) {
    case "per_user":
    case "per_seat":
      return result("per_user", "seats", cat === "ucaas_subscriptions" ? "Monthly UCaaS phone seats for active users" : undefined);
    case "per_location":
    case "per_site":
      return result("per_site", "site_plan");
    case "per_endpoint":
    case "per_device":
    case "per_server":
      return result("per_device", "managed_devices");
    case "per_gb":
    case "per_tb":
    case "usage_based":
    case "per_data_unit":
      return result("per_data_unit", "data_volume");
    case "per_company":
      return result("per_company", "company_program");
    case "per_hour":
      if (onsiteHint) return result("onsite_visit", "onsite_labor", "Onsite installation or dispatch time");
      return result("remote_labor", "remote_labor", "Remote engineering, consulting or support time");
    case "monthly":
    case "yearly": {
      if (cat === "hardware_physical" || cat === "hardware_handling") return result("hardware_kit", "hardware");
      if (code.includes("BCDR") || code.includes("BACKUP")) return result("per_data_unit", "backup_plan", "Backup and recovery plan billed by protected data and workload");
      if (code.includes("SERVER")) return result("per_device", "server_monitoring", "Monthly monitoring for each covered server");
      if (cat === "networking_managed") return result("per_site", "managed_network", "Monthly managed network and secure connectivity for each site");
      if (cat === "digital_assessments" || cat === "digital_training") return result("per_company", "company_program", "Recurring company-wide security awareness or assessment program");
      if (cat === "ucaas_subscriptions") return result("per_company", "shared_line", "Monthly shared phone line or messaging add-on for your organization");
      return result("per_company", u === "yearly" ? "annual_program" : "company_plan");
    }
    case "one_time": {
      if (hardware || cat === "hardware_handling" || code.startsWith("DE-HW-")) return result("hardware_kit", "hardware_order");
      if (code.includes("-BLK-")) return result("remote_labor", "support_block", "Prepaid support block of remote service desk hours");
      if (onsiteHint) return result("onsite_visit", "onsite_visit");
      if (cat === "digital_assessments") return result("project_fixed", "assessment", "Fixed-price security assessment");
      if (code.includes("ONBOARD")) return result("project_fixed", "onboarding", "One-time onboarding and stabilization");
      return result("project_fixed", "fixed_project");
    }
    default:
      if (isBillingUnit(u)) return result(u, "default");
      if (hardware) return result("hardware_kit", "hardware_order");
      return result("project_fixed", "fixed_project");
  }
}

export interface StoreSkuLike {
  sku: string;
  category?: string | null;
  pricingType?: string | null;
}

/** Canonical billing metadata for a Store SKU. */
export function storeSkuBilling(product: StoreSkuLike): LegacyStoreUnitMapping {
  return mapLegacyStoreUnitToCanonical(product.pricingType, product.category, product.sku);
}

/** Loose invoice line as it may arrive from older Portal/Zoho/Hub records. */
export interface LooseInvoiceLine {
  billingUnit?: string | null;
  rollupBucket?: string | null;
  invoiceReason?: string | null;
  invoiceReasonLabel?: string | null;
  quantity?: number | string | null;
  unitRateCents?: number | null;
  rate?: number | string | null;
  sourceRef?: string | null;
  description?: string | null;
  name?: string | null;
  sku?: string | null;
  unit?: string | null;
  category?: string | null;
  [key: string]: unknown;
}

export interface InvoiceLineDisplay {
  /** False for older lines that carried no taxonomy fields; render nothing extra. */
  hasTaxonomy: boolean;
  billingUnit?: BillingUnit;
  billingUnitLabel?: string;
  rollupBucket?: InvoiceRollupBucket;
  rollupBucketLabel?: string;
  invoiceReasonLabel?: string;
  sourceRef?: string;
}

/**
 * Resolve what the Portal should show for an invoice line. Lines that already
 * carry canonical fields use them; older lines fall back to a legacy unit or
 * SKU when one is present, and otherwise show no badge at all.
 */
export function describeInvoiceLine(line: LooseInvoiceLine | null | undefined): InvoiceLineDisplay {
  if (!line || typeof line !== "object") return { hasTaxonomy: false };
  const sourceRef = typeof line.sourceRef === "string" && line.sourceRef.trim() ? line.sourceRef.trim() : undefined;
  if (isBillingUnit(line.billingUnit)) {
    const def = BILLING_UNIT_DEFINITIONS[line.billingUnit];
    const bucket = (INVOICE_ROLLUP_BUCKETS as readonly string[]).includes(String(line.rollupBucket))
      ? (line.rollupBucket as InvoiceRollupBucket)
      : def.rollupBucket;
    const reason =
      (typeof line.invoiceReasonLabel === "string" && line.invoiceReasonLabel.trim()) ||
      (typeof line.invoiceReason === "string" && line.invoiceReason.trim() && !/^[a-z_]+\.[a-z_]+$/.test(line.invoiceReason) ? line.invoiceReason.trim() : "") ||
      def.defaultInvoiceReason;
    return {
      hasTaxonomy: true,
      billingUnit: line.billingUnit,
      billingUnitLabel: def.label,
      rollupBucket: bucket,
      rollupBucketLabel: INVOICE_ROLLUP_BUCKET_LABELS[bucket],
      invoiceReasonLabel: reason,
      sourceRef,
    };
  }
  const legacyUnit = typeof line.unit === "string" ? line.unit : undefined;
  const sku = typeof line.sku === "string" ? line.sku : undefined;
  if (legacyUnit || sku) {
    const m = mapLegacyStoreUnitToCanonical(legacyUnit, typeof line.category === "string" ? line.category : undefined, sku);
    const reason = (typeof line.invoiceReasonLabel === "string" && line.invoiceReasonLabel.trim()) || m.invoiceReasonLabel;
    return {
      hasTaxonomy: true,
      billingUnit: m.billingUnit,
      billingUnitLabel: m.billingUnitLabel,
      rollupBucket: m.rollupBucket,
      rollupBucketLabel: INVOICE_ROLLUP_BUCKET_LABELS[m.rollupBucket],
      invoiceReasonLabel: reason,
      sourceRef,
    };
  }
  if (sourceRef || (typeof line.invoiceReasonLabel === "string" && line.invoiceReasonLabel.trim())) {
    return {
      hasTaxonomy: true,
      invoiceReasonLabel: typeof line.invoiceReasonLabel === "string" ? line.invoiceReasonLabel.trim() || undefined : undefined,
      sourceRef,
    };
  }
  return { hasTaxonomy: false };
}
