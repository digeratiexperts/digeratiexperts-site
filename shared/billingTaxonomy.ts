/**
 * Digerati Experts canonical invoice line-item & reason taxonomy.
 *
 * Shared keys across the Intelligence Hub, Store, Client Portal and telemetry so
 * every charge shows an obvious billing unit, plain-English reason and source
 * reference. Mirrors Hub schema `de.invoice-taxonomy/v1` (PR #57).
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

export const INVOICE_REASON_CODES = [
  "proactive_ecosystem_seats",
  "managed_site_plan",
  "managed_endpoint_fleet",
  "company_program_or_minimum",
  "backup_storage_or_usage",
  "onboarding_stabilization",
  "assessment_diagnostic",
  "project_milestone",
  "hardware_or_kit_order",
  "remote_service_desk",
  "onsite_dispatch_visit",
  "support_block_hours",
  "proration_or_trueup",
  "techpoints_or_cashback_credit",
  "sla_or_billing_adjustment",
] as const;

export type InvoiceReasonCode = (typeof INVOICE_REASON_CODES)[number];

export const INVOICE_REASON_LABELS: Record<InvoiceReasonCode, string> = {
  proactive_ecosystem_seats: "Monthly ProActive Ecosystem managed user seats & licensing",
  managed_site_plan: "Monthly per-site managed IT, network, or SASE coverage",
  managed_endpoint_fleet: "Managed servers, workstations, or shared endpoints",
  company_program_or_minimum: "Tenant-wide security program or monthly agreement minimum",
  backup_storage_or_usage: "Protected backup storage (GB/TB) or metered service usage",
  onboarding_stabilization: "One-time onboarding and environment stabilization",
  assessment_diagnostic: "Security Snapshot ($249) or Cyber Risk Assessment (CSRA)",
  project_milestone: "Approved project, migration, or remediation milestone",
  hardware_or_kit_order: "Hardware, workstation kit, shipping, or protection order",
  remote_service_desk: "Out-of-scope, after-hours, or T&M remote service desk support",
  onsite_dispatch_visit: "Scheduled or emergency onsite technician visit / dispatch",
  support_block_hours: "Prepaid support hour block purchase or overage",
  proration_or_trueup: "Mid-cycle seat, device, or site true-up / proration",
  techpoints_or_cashback_credit: "DE TechPoints or Store Cash-Back credit applied",
  sla_or_billing_adjustment: "SLA credit or billing adjustment",
};

export const INVOICE_SOURCE_REF_KINDS = [
  "agreement",
  "sow",
  "order",
  "ticket",
  "telemetry_snapshot",
  "credit_memo",
] as const;

export type InvoiceSourceRefKind = (typeof INVOICE_SOURCE_REF_KINDS)[number];

export interface InvoiceSourceRef {
  kind: InvoiceSourceRefKind;
  id: string;
  label: string;
}

const SOURCE_REF_PREFIX: Record<InvoiceSourceRefKind, string> = {
  agreement: "Agreement #",
  sow: "SOW #",
  order: "Order #",
  ticket: "Ticket #",
  telemetry_snapshot: "Telemetry #",
  credit_memo: "Credit #",
};

export interface BillingUnitDefinition {
  billingUnit: BillingUnit;
  /** Short client-facing badge label. */
  label: string;
  rollupBucket: InvoiceRollupBucket;
  defaultReason: InvoiceReasonCode;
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
    defaultReason: "proactive_ecosystem_seats",
    defaultInvoiceReason: INVOICE_REASON_LABELS.proactive_ecosystem_seats,
    covers: "ProActive Ecosystem seats, M365/licensing, IAM/email security, UCaaS seats",
  },
  per_site: {
    billingUnit: "per_site",
    label: "Per Site",
    rollupBucket: "managed_services",
    defaultReason: "managed_site_plan",
    defaultInvoiceReason: INVOICE_REASON_LABELS.managed_site_plan,
    covers: "DE Essentials / Custom Buildout site plans, managed firewall/network, Wi-Fi/WAN, multi-site add-ons",
  },
  per_device: {
    billingUnit: "per_device",
    label: "Per Device",
    rollupBucket: "managed_services",
    defaultReason: "managed_endpoint_fleet",
    defaultInvoiceReason: INVOICE_REASON_LABELS.managed_endpoint_fleet,
    covers: "Servers, workstations, kiosks, shared/unassigned endpoints, network gear",
  },
  per_company: {
    billingUnit: "per_company",
    label: "Per Company",
    rollupBucket: "managed_services",
    defaultReason: "company_program_or_minimum",
    defaultInvoiceReason: INVOICE_REASON_LABELS.company_program_or_minimum,
    covers: "Tenant-wide programs, compliance/vCISO retainer, org base, monthly minimum true-up",
  },
  per_data_unit: {
    billingUnit: "per_data_unit",
    label: "Per GB / TB",
    rollupBucket: "managed_services",
    defaultReason: "backup_storage_or_usage",
    defaultInvoiceReason: INVOICE_REASON_LABELS.backup_storage_or_usage,
    covers: "Backup/BCDR storage volume & overages, cloud archiving, log retention, telecom usage",
  },
  project_fixed: {
    billingUnit: "project_fixed",
    label: "Fixed Project / Assessment",
    rollupBucket: "projects_assessments",
    defaultReason: "project_milestone",
    defaultInvoiceReason: INVOICE_REASON_LABELS.project_milestone,
    covers: "Onboarding/stabilization, CSRA/Security Snapshot, migrations, milestone SOWs",
  },
  hardware_kit: {
    billingUnit: "hardware_kit",
    label: "Hardware & Kits",
    rollupBucket: "hardware_store",
    defaultReason: "hardware_or_kit_order",
    defaultInvoiceReason: INVOICE_REASON_LABELS.hardware_or_kit_order,
    covers: "Devices, ready-to-work kits, shipping & protection — always separate from MSP minimums",
  },
  remote_labor: {
    billingUnit: "remote_labor",
    label: "Remote Service Desk",
    rollupBucket: "service_desk",
    defaultReason: "remote_service_desk",
    defaultInvoiceReason: INVOICE_REASON_LABELS.remote_service_desk,
    covers: "Out-of-scope remote support, after-hours/emergency, prepaid support block drawdown",
  },
  onsite_visit: {
    billingUnit: "onsite_visit",
    label: "Onsite Dispatch",
    rollupBucket: "service_desk",
    defaultReason: "onsite_dispatch_visit",
    defaultInvoiceReason: INVOICE_REASON_LABELS.onsite_dispatch_visit,
    covers: "Scheduled or emergency onsite dispatch, smart-hands, physical installs",
  },
  adjustment_credit: {
    billingUnit: "adjustment_credit",
    label: "Adjustment / Credit",
    rollupBucket: "adjustments_credits",
    defaultReason: "sla_or_billing_adjustment",
    defaultInvoiceReason: INVOICE_REASON_LABELS.sla_or_billing_adjustment,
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

/** Standard invoice line fields shared by Hub, Store, Portal and telemetry. */
export interface CanonicalInvoiceLine {
  schema?: typeof INVOICE_TAXONOMY_SCHEMA;
  billingUnit: BillingUnit;
  rollupBucket: InvoiceRollupBucket;
  invoiceReason: InvoiceReasonCode;
  invoiceReasonLabel: string;
  quantity: number;
  unitRateCents: number;
  sourceRef?: InvoiceSourceRef;
}

export function isBillingUnit(value: unknown): value is BillingUnit {
  return typeof value === "string" && (CANONICAL_BILLING_UNITS as readonly string[]).includes(value);
}

export function isInvoiceReasonCode(value: unknown): value is InvoiceReasonCode {
  return typeof value === "string" && (INVOICE_REASON_CODES as readonly string[]).includes(value);
}

export function billingUnitLabel(unit: BillingUnit): string {
  return BILLING_UNIT_DEFINITIONS[unit].label;
}

export function rollupBucketForBillingUnit(unit: BillingUnit): InvoiceRollupBucket {
  return BILLING_UNIT_DEFINITIONS[unit].rollupBucket;
}

export function formatSourceRef(kind: InvoiceSourceRefKind, id: string | number): InvoiceSourceRef {
  const cleanId = String(id).trim().replace(/^#/, "");
  return {
    kind,
    id: cleanId,
    label: `${SOURCE_REF_PREFIX[kind]}${cleanId}`,
  };
}

/** Accepts either Hub's structured `{ kind, id, label }` or a legacy flat string. */
export function sourceRefLabel(ref: InvoiceSourceRef | string | null | undefined): string | undefined {
  if (!ref) return undefined;
  if (typeof ref === "string") {
    const trimmed = ref.trim();
    return trimmed || undefined;
  }
  if (typeof ref === "object") {
    if (typeof ref.label === "string" && ref.label.trim()) return ref.label.trim();
    if (
      typeof ref.kind === "string" &&
      (INVOICE_SOURCE_REF_KINDS as readonly string[]).includes(ref.kind) &&
      typeof ref.id === "string" &&
      ref.id.trim()
    ) {
      return formatSourceRef(ref.kind as InvoiceSourceRefKind, ref.id).label;
    }
  }
  return undefined;
}

export interface LegacyStoreUnitMapping {
  billingUnit: BillingUnit;
  billingUnitLabel: string;
  rollupBucket: InvoiceRollupBucket;
  invoiceReason: InvoiceReasonCode;
  invoiceReasonLabel: string;
  defaultInvoiceReason: string;
}

const HARDWARE_CATEGORIES = new Set(["hardware_physical", "hardware_provisioning"]);

function result(billingUnit: BillingUnit, reason?: InvoiceReasonCode, label?: string): LegacyStoreUnitMapping {
  const def = BILLING_UNIT_DEFINITIONS[billingUnit];
  const code = reason ?? def.defaultReason;
  const text = label ?? INVOICE_REASON_LABELS[code];
  return {
    billingUnit,
    billingUnitLabel: def.label,
    rollupBucket: def.rollupBucket,
    invoiceReason: code,
    invoiceReasonLabel: text,
    defaultInvoiceReason: text,
  };
}

/**
 * Map an existing Store pricing unit (`per_user`, `per_location`, `per_endpoint`,
 * `per_device`, `per_seat`, `per_hour`, `monthly`, `yearly`, `one_time`) to the
 * canonical billing unit and reason code, using the SKU category and SKU code as hints.
 */
export function mapLegacyStoreUnitToCanonical(
  unit: string | null | undefined,
  category?: string | null,
  sku?: string | null,
): LegacyStoreUnitMapping {
  const u = (unit ?? "").trim().toLowerCase();
  const cat = (category ?? "").trim().toLowerCase();
  const code = (sku ?? "").trim().toUpperCase();
  const hardware =
    HARDWARE_CATEGORIES.has(cat) ||
    code.startsWith("DE-HW-PROV") ||
    code.startsWith("DE-HW-NET") ||
    code.startsWith("DE-HW-ENDPOINT") ||
    code.startsWith("DE-HW-UC") ||
    code.startsWith("DE-HW-INFRA");
  const onsiteHint = /ONSITE|FIELD|INSTALL|DISPATCH/.test(code);

  switch (u) {
    case "per_user":
    case "per_seat":
      return result(
        "per_user",
        "proactive_ecosystem_seats",
        cat === "ucaas_subscriptions" ? "Monthly UCaaS phone seats for active users" : undefined,
      );
    case "per_location":
    case "per_site":
      return result("per_site", "managed_site_plan");
    case "per_endpoint":
    case "per_device":
    case "per_server":
      return result("per_device", "managed_endpoint_fleet");
    case "per_gb":
    case "per_tb":
    case "usage_based":
    case "per_data_unit":
      return result("per_data_unit", "backup_storage_or_usage");
    case "per_company":
      return result("per_company", "company_program_or_minimum");
    case "per_hour":
      if (onsiteHint) return result("onsite_visit", "onsite_dispatch_visit");
      return result("remote_labor", "remote_service_desk");
    case "monthly":
    case "yearly": {
      if (cat === "hardware_physical" || cat === "hardware_handling") return result("hardware_kit", "hardware_or_kit_order");
      if (code.includes("BCDR") || code.includes("BACKUP")) return result("per_data_unit", "backup_storage_or_usage");
      if (code.includes("SERVER")) return result("per_device", "managed_endpoint_fleet");
      if (cat === "networking_managed") return result("per_site", "managed_site_plan");
      if (cat === "digital_assessments" || cat === "digital_training") return result("per_company", "company_program_or_minimum");
      if (cat === "ucaas_subscriptions") return result("per_company", "company_program_or_minimum");
      return result("per_company", "company_program_or_minimum");
    }
    case "one_time": {
      if (hardware || cat === "hardware_handling" || code.startsWith("DE-HW-")) return result("hardware_kit", "hardware_or_kit_order");
      if (code.includes("-BLK-")) return result("remote_labor", "support_block_hours");
      if (onsiteHint) return result("onsite_visit", "onsite_dispatch_visit");
      if (cat === "digital_assessments") return result("project_fixed", "assessment_diagnostic");
      if (code.includes("ONBOARD")) return result("project_fixed", "onboarding_stabilization");
      return result("project_fixed", "project_milestone");
    }
    default:
      if (isBillingUnit(u)) return result(u);
      if (hardware) return result("hardware_kit", "hardware_or_kit_order");
      return result("project_fixed", "project_milestone");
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
  sourceRef?: InvoiceSourceRef | string | null;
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
  invoiceReason?: InvoiceReasonCode;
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
  const refLabel = sourceRefLabel(line.sourceRef);
  if (isBillingUnit(line.billingUnit)) {
    const def = BILLING_UNIT_DEFINITIONS[line.billingUnit];
    const bucket = (INVOICE_ROLLUP_BUCKETS as readonly string[]).includes(String(line.rollupBucket))
      ? (line.rollupBucket as InvoiceRollupBucket)
      : def.rollupBucket;
    const reasonCode = isInvoiceReasonCode(line.invoiceReason) ? line.invoiceReason : def.defaultReason;
    const reason =
      (typeof line.invoiceReasonLabel === "string" && line.invoiceReasonLabel.trim()) ||
      INVOICE_REASON_LABELS[reasonCode];
    return {
      hasTaxonomy: true,
      billingUnit: line.billingUnit,
      billingUnitLabel: def.label,
      rollupBucket: bucket,
      rollupBucketLabel: INVOICE_ROLLUP_BUCKET_LABELS[bucket],
      invoiceReason: reasonCode,
      invoiceReasonLabel: reason,
      sourceRef: refLabel,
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
      invoiceReason: m.invoiceReason,
      invoiceReasonLabel: reason,
      sourceRef: refLabel,
    };
  }
  if (refLabel || (typeof line.invoiceReasonLabel === "string" && line.invoiceReasonLabel.trim())) {
    return {
      hasTaxonomy: true,
      invoiceReasonLabel: typeof line.invoiceReasonLabel === "string" ? line.invoiceReasonLabel.trim() || undefined : undefined,
      sourceRef: refLabel,
    };
  }
  return { hasTaxonomy: false };
}
