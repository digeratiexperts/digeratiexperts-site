import { describe, expect, it } from "vitest";
import {
  BILLING_UNIT_DEFINITIONS,
  CANONICAL_BILLING_UNITS,
  INVOICE_REASON_CODES,
  INVOICE_REASON_LABELS,
  INVOICE_ROLLUP_BUCKETS,
  INVOICE_SOURCE_REF_KINDS,
  INVOICE_TAXONOMY_SCHEMA,
  describeInvoiceLine,
  formatSourceRef,
  mapLegacyStoreUnitToCanonical,
  storeSkuBilling,
} from "./billingTaxonomy";
import { storeProducts } from "../client/src/data/storeProducts";

describe("canonical invoice taxonomy", () => {
  it("pins the schema version and exact Hub PR #57 keys", () => {
    expect(INVOICE_TAXONOMY_SCHEMA).toBe("de.invoice-taxonomy/v1");
    expect([...CANONICAL_BILLING_UNITS]).toEqual([
      "per_user", "per_site", "per_device", "per_company", "per_data_unit",
      "project_fixed", "hardware_kit", "remote_labor", "onsite_visit", "adjustment_credit",
    ]);
    expect([...INVOICE_ROLLUP_BUCKETS]).toEqual([
      "managed_services", "service_desk", "projects_assessments", "hardware_store", "adjustments_credits",
    ]);
    expect([...INVOICE_REASON_CODES]).toEqual([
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
    ]);
    expect([...INVOICE_SOURCE_REF_KINDS]).toEqual([
      "agreement", "sow", "order", "ticket", "telemetry_snapshot", "credit_memo",
    ]);
  });

  it("gives every unit and reason code a label and bucket", () => {
    for (const unit of CANONICAL_BILLING_UNITS) {
      const def = BILLING_UNIT_DEFINITIONS[unit];
      expect(def.label.length).toBeGreaterThan(0);
      expect(INVOICE_ROLLUP_BUCKETS).toContain(def.rollupBucket);
      expect(INVOICE_REASON_CODES).toContain(def.defaultReason);
      expect(def.defaultInvoiceReason.length).toBeGreaterThan(0);
    }
    for (const code of INVOICE_REASON_CODES) {
      expect(INVOICE_REASON_LABELS[code].length).toBeGreaterThan(0);
    }
  });

  it("maps every legacy Store unit to canonical unit + reason code", () => {
    const cases: Array<[string, string | undefined, string | undefined, string, string]> = [
      ["per_user", undefined, undefined, "per_user", "proactive_ecosystem_seats"],
      ["per_location", undefined, undefined, "per_site", "managed_site_plan"],
      ["per_endpoint", undefined, undefined, "per_device", "managed_endpoint_fleet"],
      ["per_hour", "professional_services", "DE-SVC-CONSULT-VCIO-HR", "remote_labor", "remote_service_desk"],
      ["per_hour", "networking_projects", "DE-SVC-NET-ONSITE-HR", "onsite_visit", "onsite_dispatch_visit"],
      ["per_hour", "hardware_handling", "DE-SVC-FIELD-INSTALL-HR", "onsite_visit", "onsite_dispatch_visit"],
      ["one_time", "hardware_physical", "DE-HW-NET-FW-SMB-OT", "hardware_kit", "hardware_or_kit_order"],
      ["one_time", "digital_assessments", "DE-DIG-ASMT-SNAP-OT", "project_fixed", "assessment_diagnostic"],
      ["one_time", "professional_services", "DE-SVC-BLK-10HR-OT", "remote_labor", "support_block_hours"],
      ["monthly", "contract_services", "DE-SVC-MGD-BCDR-MO", "per_data_unit", "backup_storage_or_usage"],
      ["monthly", "networking_managed", "X", "per_site", "managed_site_plan"],
      ["yearly", "digital_training", "DE-DIG-TRN-AWARE-BASIC-YR", "per_company", "company_program_or_minimum"],
    ];
    for (const [unit, cat, sku, expectedUnit, expectedReason] of cases) {
      const m = mapLegacyStoreUnitToCanonical(unit, cat, sku);
      expect(m.billingUnit, `${unit} ${cat} ${sku}`).toBe(expectedUnit);
      expect(m.invoiceReason, `${unit} ${cat} ${sku}`).toBe(expectedReason);
      expect(m.billingUnitLabel).toBe(BILLING_UNIT_DEFINITIONS[m.billingUnit].label);
      expect(m.invoiceReasonLabel.length).toBeGreaterThan(0);
    }
  });

  it("exposes canonical billing metadata and Security Snapshot ($249) across Store SKUs", () => {
    expect(storeProducts.length).toBeGreaterThan(40);
    const snap = storeProducts.find((p) => p.sku === "DE-DIG-ASMT-SNAP-OT");
    expect(snap?.name).toBe("Security Snapshot");
    expect(snap?.basePrice).toBe(249);
    for (const p of storeProducts) {
      const m = storeSkuBilling(p);
      expect(CANONICAL_BILLING_UNITS, p.sku).toContain(m.billingUnit);
      expect(INVOICE_REASON_CODES, p.sku).toContain(m.invoiceReason);
      expect(m.invoiceReasonLabel.length, p.sku).toBeGreaterThan(0);
    }
  });

  it("describes structured Hub PR #57 lines and falls back on older records", () => {
    const structuredRef = formatSourceRef("agreement", "A-12");
    expect(structuredRef).toEqual({ kind: "agreement", id: "A-12", label: "Agreement #A-12" });

    const d = describeInvoiceLine({
      billingUnit: "per_site",
      invoiceReason: "managed_site_plan",
      quantity: 2,
      unitRateCents: 50000,
      sourceRef: structuredRef,
    });
    expect(d.hasTaxonomy).toBe(true);
    expect(d.billingUnitLabel).toBe("Per Site");
    expect(d.rollupBucket).toBe("managed_services");
    expect(d.invoiceReason).toBe("managed_site_plan");
    expect(d.invoiceReasonLabel).toBe(INVOICE_REASON_LABELS.managed_site_plan);
    expect(d.sourceRef).toBe("Agreement #A-12");

    const legacyFlatRef = describeInvoiceLine({
      billingUnit: "remote_labor",
      invoiceReason: "remote_service_desk",
      sourceRef: "Ticket #8812",
    });
    expect(legacyFlatRef.sourceRef).toBe("Ticket #8812");

    expect(describeInvoiceLine({ description: "Legacy line", quantity: 1 }).hasTaxonomy).toBe(false);
    expect(describeInvoiceLine(undefined).hasTaxonomy).toBe(false);
    expect(describeInvoiceLine({ sku: "DE-HW-NET-SW-24-OT", unit: "one_time" }).billingUnit).toBe("hardware_kit");
    expect(formatSourceRef("ticket", "#8812")).toEqual({ kind: "ticket", id: "8812", label: "Ticket #8812" });
  });
});
