import { describe, expect, it } from "vitest";
import {
  BILLING_UNIT_DEFINITIONS,
  CANONICAL_BILLING_UNITS,
  INVOICE_ROLLUP_BUCKETS,
  INVOICE_TAXONOMY_SCHEMA,
  describeInvoiceLine,
  formatSourceRef,
  mapLegacyStoreUnitToCanonical,
  storeSkuBilling,
} from "./billingTaxonomy";
import { storeProducts } from "../client/src/data/storeProducts";

describe("canonical invoice taxonomy", () => {
  it("pins the schema version and exact keys", () => {
    expect(INVOICE_TAXONOMY_SCHEMA).toBe("de.invoice-taxonomy/v1");
    expect([...CANONICAL_BILLING_UNITS]).toEqual([
      "per_user", "per_site", "per_device", "per_company", "per_data_unit",
      "project_fixed", "hardware_kit", "remote_labor", "onsite_visit", "adjustment_credit",
    ]);
    expect([...INVOICE_ROLLUP_BUCKETS]).toEqual([
      "managed_services", "service_desk", "projects_assessments", "hardware_store", "adjustments_credits",
    ]);
  });

  it("gives every unit a label, bucket and default reason", () => {
    for (const unit of CANONICAL_BILLING_UNITS) {
      const def = BILLING_UNIT_DEFINITIONS[unit];
      expect(def.label.length).toBeGreaterThan(0);
      expect(INVOICE_ROLLUP_BUCKETS).toContain(def.rollupBucket);
      expect(def.defaultInvoiceReason.length).toBeGreaterThan(0);
    }
    expect(BILLING_UNIT_DEFINITIONS.per_data_unit.label).toBe("Per GB / TB");
    expect(BILLING_UNIT_DEFINITIONS.remote_labor.label).toBe("Remote Service Desk");
    expect(BILLING_UNIT_DEFINITIONS.onsite_visit.label).toBe("Onsite Dispatch");
  });

  it("maps every legacy Store unit to a canonical unit", () => {
    const cases: Array<[string, string?, string?, string]> = [
      ["per_user", undefined, undefined, "per_user"],
      ["per_location", undefined, undefined, "per_site"],
      ["per_endpoint", undefined, undefined, "per_device"],
      ["per_hour", "professional_services", "DE-SVC-CONSULT-VCIO-HR", "remote_labor"],
      ["per_hour", "networking_projects", "DE-SVC-NET-ONSITE-HR", "onsite_visit"],
      ["per_hour", "hardware_handling", "DE-SVC-FIELD-INSTALL-HR", "onsite_visit"],
      ["one_time", "hardware_physical", "DE-HW-NET-FW-SMB-OT", "hardware_kit"],
      ["one_time", "digital_assessments", "DE-DIG-ASMT-QUICK-OT", "project_fixed"],
      ["one_time", "professional_services", "DE-SVC-BLK-10HR-OT", "remote_labor"],
      ["monthly", "contract_services", "DE-SVC-MGD-BCDR-MO", "per_data_unit"],
      ["monthly", "networking_managed", "X", "per_site"],
      ["yearly", "digital_training", "DE-DIG-TRN-AWARE-BASIC-YR", "per_company"],
    ];
    for (const [unit, cat, sku, expected] of cases) {
      const m = mapLegacyStoreUnitToCanonical(unit, cat, sku);
      expect(m.billingUnit, `${unit} ${cat} ${sku}`).toBe(expected);
      expect(m.billingUnitLabel).toBe(BILLING_UNIT_DEFINITIONS[m.billingUnit].label);
      expect(m.defaultInvoiceReason.length).toBeGreaterThan(0);
    }
  });

  it("exposes canonical billing metadata for every Store SKU", () => {
    expect(storeProducts.length).toBeGreaterThan(40);
    for (const p of storeProducts) {
      const m = storeSkuBilling(p);
      expect(CANONICAL_BILLING_UNITS, p.sku).toContain(m.billingUnit);
      expect(m.invoiceReasonLabel.length, p.sku).toBeGreaterThan(0);
    }
  });

  it("describes invoice lines and falls back on older records", () => {
    const d = describeInvoiceLine({
      billingUnit: "per_site", invoiceReason: "per_site.site_plan",
      invoiceReasonLabel: "DE Essentials Monitoring for 2 sites", quantity: 2, unitRateCents: 50000, sourceRef: "Agreement #A-12",
    });
    expect(d.hasTaxonomy).toBe(true);
    expect(d.billingUnitLabel).toBe("Per Site");
    expect(d.rollupBucket).toBe("managed_services");
    expect(d.invoiceReasonLabel).toBe("DE Essentials Monitoring for 2 sites");
    expect(d.sourceRef).toBe("Agreement #A-12");

    expect(describeInvoiceLine({ description: "Legacy line", quantity: 1 }).hasTaxonomy).toBe(false);
    expect(describeInvoiceLine(undefined).hasTaxonomy).toBe(false);
    expect(describeInvoiceLine({ sku: "DE-HW-NET-SW-24-OT", unit: "one_time" }).billingUnit).toBe("hardware_kit");
    expect(formatSourceRef("Ticket", "#8812")).toBe("Ticket #8812");
  });
});
