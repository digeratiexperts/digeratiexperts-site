/**
 * Client-facing Chain of Custody contract — mirrors Intelligence Hub
 * `@workspace/db/utils/chain-of-custody` (`de.chain-of-custody/v1`, DE-SOP-COC-001).
 *
 * Intelligence Hub is the single source of truth for custody cases, hash-chained
 * events, and verification. The Client Portal renders `PortalCustodySummary`
 * payloads directly without exposing internal technician notes.
 */

export const CHAIN_OF_CUSTODY_VERSION = "de.chain-of-custody/v1" as const;
export const CHAIN_OF_CUSTODY_SOP_ID = "DE-SOP-COC-001" as const;

export const CUSTODY_SCENARIOS = [
  "hardware_procurement",
  "shipping_receiving",
  "bench_intake_repair",
  "rma_warranty",
  "employee_onboarding",
  "device_transfer",
  "employee_offboarding",
  "lost_or_stolen",
  "legal_hold",
  "incident_forensics",
  "ediscovery_export",
  "sanitization_disposal",
  "backup_media",
  "credential_hardware_key",
] as const;

export type CustodyScenario = (typeof CUSTODY_SCENARIOS)[number];

export const CUSTODY_EVENT_TYPES = [
  "created",
  "received",
  "inspected",
  "sealed",
  "transferred",
  "issued",
  "returned",
  "quarantined",
  "imaged",
  "hashed",
  "exported",
  "sanitized",
  "destroyed",
  "released",
  "exception_noted",
] as const;

export type CustodyEventType = (typeof CUSTODY_EVENT_TYPES)[number];

export const CUSTODY_STATUSES = [
  "open",
  "in_transit",
  "in_custody",
  "quarantined_legal_hold",
  "transferred_external",
  "sanitized_disposed",
  "closed",
] as const;

export type CustodyStatus = (typeof CUSTODY_STATUSES)[number];

export type CustodyScenarioGroup =
  | "hardware_lifecycle"
  | "user_transitions"
  | "legal_forensics"
  | "sanitization_media";

export interface CustodyScenarioMeta {
  scenario: CustodyScenario;
  label: string;
  group: CustodyScenarioGroup;
  retention: string;
  controlsSummary: string;
}

export const CUSTODY_SCENARIO_CATALOG: readonly CustodyScenarioMeta[] = [
  {
    scenario: "hardware_procurement",
    label: "Hardware Procurement & Staging",
    group: "hardware_lifecycle",
    retention: "7 years",
    controlsSummary: "Verify packing slip against PO, record serial/MAC/IMEI, inspect tamper seals, log received and inspected before staging.",
  },
  {
    scenario: "shipping_receiving",
    label: "Shipping, Receiving & Courier Handoff",
    group: "hardware_lifecycle",
    retention: "7 years",
    controlsSummary: "Tamper-evident box seal ID, carrier and tracking number, serial/box photo, and signed delivery confirmation.",
  },
  {
    scenario: "bench_intake_repair",
    label: "Bench Intake, Repair & Client Pickup",
    group: "hardware_lifecycle",
    retention: "7 years",
    controlsSummary: "Intake condition photos, serial and drive encryption status, backup acknowledgment, and signed intake/return receipts.",
  },
  {
    scenario: "rma_warranty",
    label: "RMA & Vendor Warranty Replacement",
    group: "hardware_lifecycle",
    retention: "7 years",
    controlsSummary: "Drive-retention rule: storage is removed or NIST 800-88 sanitized before vendor shipment unless a written waiver is signed.",
  },
  {
    scenario: "employee_onboarding",
    label: "Employee Onboarding & Asset Issuance",
    group: "user_transitions",
    retention: "7 years",
    controlsSummary: "Matched tenant, device, and user identity, serial/asset tag and accessories recorded, and end-user receipt acceptance.",
  },
  {
    scenario: "device_transfer",
    label: "Internal Device Transfer & Reassignment",
    group: "user_transitions",
    retention: "7 years",
    controlsSummary: "Logged return from prior user, full wipe and re-provision gate, and signed issuance receipt for the new assignee.",
  },
  {
    scenario: "employee_offboarding",
    label: "Employee Offboarding & Retrieval",
    group: "user_transitions",
    retention: "7 years (or indefinite if hold)",
    controlsSummary: "Immediate session revocation, logged device return with condition, and automatic quarantine if HR or legal hold applies.",
  },
  {
    scenario: "lost_or_stolen",
    label: "Lost, Stolen, or Missing Asset",
    group: "user_transitions",
    retention: "7 years",
    controlsSummary: "Immediate exception log, remote lock/locate (wipe only after legal-hold check), and police/insurance report reference.",
  },
  {
    scenario: "legal_hold",
    label: "Legal Hold & Preservation",
    group: "legal_forensics",
    retention: "Indefinite until written release + 7 years",
    controlsSummary: "Immediate quarantine prohibiting wipe or reuse, locked tamper-sealed storage, and release only on written counsel authorization.",
  },
  {
    scenario: "incident_forensics",
    label: "Incident Response & Digital Forensics",
    group: "legal_forensics",
    retention: "7 years (or legal-hold duration)",
    controlsSummary: "Hardware write-blocked imaging, volatile capture first, SHA-256 hash manifest, immutable evidence storage, and witnessed transfers.",
  },
  {
    scenario: "ediscovery_export",
    label: "eDiscovery & Audit Evidence Export",
    group: "legal_forensics",
    retention: "7 years (or legal-hold duration)",
    controlsSummary: "Recorded scope/query, collector identity, SHA-256 archive manifest, encrypted transfer, and recipient receipt acknowledgment.",
  },
  {
    scenario: "sanitization_disposal",
    label: "Media Sanitization & Physical Disposal",
    group: "sanitization_media",
    retention: "7 years",
    controlsSummary: "NIST SP 800-88 Rev. 1 Clear/Purge or physical destruction with serial log, verifier, and R2v3/NAID AAA certificate reference.",
  },
  {
    scenario: "backup_media",
    label: "Backup Drives & Offsite Vault Media",
    group: "sanitization_media",
    retention: "7 years",
    controlsSummary: "Encryption-at-rest check, seal ID, vault location, rotation handoff log, restore-test verification, and certified failed-drive disposal.",
  },
  {
    scenario: "credential_hardware_key",
    label: "Hardware Security Keys & Recovery Media",
    group: "sanitization_media",
    retention: "7 years",
    controlsSummary: "Key serial logged at issuance and revocation, no plaintext secrets stored in notes, and factory-reset or destruction at retirement.",
  },
];

export const CUSTODY_STATUS_LABELS: Record<CustodyStatus, string> = {
  open: "Open",
  in_transit: "In Transit",
  in_custody: "In DE Custody",
  quarantined_legal_hold: "Legal Hold (Quarantined)",
  transferred_external: "Transferred External",
  sanitized_disposed: "Sanitized / Disposed",
  closed: "Closed",
};

export interface PortalCustodyTimelineItem {
  seq: number;
  eventType: CustodyEventType;
  occurredAt: string;
  location: string;
  fromCustodian: string | null;
  toCustodian: string | null;
  sealId: string | null;
  certificateRef: string | null;
  evidenceSha256: string | null;
  summary: string;
  eventHash: string;
}

export interface PortalCustodySummary {
  version: typeof CHAIN_OF_CUSTODY_VERSION;
  caseId: string;
  scenario: CustodyScenario;
  scenarioLabel: string;
  status: CustodyStatus;
  assetRef: string;
  assetSerial: string | null;
  chainVerified: boolean;
  totalEvents: number;
  headHash: string | null;
  timeline: PortalCustodyTimelineItem[];
}

export function formatCustodyReceiptMarkdown(summary: PortalCustodySummary): string {
  const lines: string[] = [
    `# Digerati Experts — Chain of Custody Receipt`,
    ``,
    `- **Policy / Contract:** ${CHAIN_OF_CUSTODY_SOP_ID} (${summary.version})`,
    `- **Case ID:** ${summary.caseId}`,
    `- **Scenario:** ${summary.scenarioLabel} (\`${summary.scenario}\`)`,
    `- **Status:** ${CUSTODY_STATUS_LABELS[summary.status] || summary.status}`,
    `- **Asset Reference:** ${summary.assetRef}`,
    `- **Serial Number:** ${summary.assetSerial ?? "N/A"}`,
    `- **Hash Chain Verification:** ${summary.chainVerified ? "VERIFIED" : "ATTENTION REQUIRED"}`,
    `- **Total Recorded Events:** ${summary.totalEvents}`,
    `- **Chain Head SHA-256:** ${summary.headHash ?? "None"}`,
    ``,
    `## Custody Timeline`,
    ``,
  ];

  if (summary.timeline.length === 0) {
    lines.push("_No client-visible custody events recorded yet._");
  } else {
    for (const ev of summary.timeline) {
      const handoff =
        ev.fromCustodian || ev.toCustodian
          ? ` | Handoff: ${ev.fromCustodian ?? "—"} -> ${ev.toCustodian ?? "—"}`
          : "";
      const extras = [
        ev.sealId ? `Seal: ${ev.sealId}` : null,
        ev.certificateRef ? `Cert: ${ev.certificateRef}` : null,
        ev.evidenceSha256 ? `Evidence SHA-256: ${ev.evidenceSha256}` : null,
      ]
        .filter(Boolean)
        .join(" | ");
      lines.push(
        `${ev.seq}. **${ev.eventType.replace(/_/g, " ").toUpperCase()}** (${ev.occurredAt}) — ${ev.location}${handoff}`,
      );
      lines.push(`   - ${ev.summary}`);
      if (extras) lines.push(`   - ${extras}`);
      lines.push(`   - Event Hash: \`${ev.eventHash}\``);
    }
  }

  lines.push(``, `---`, `Digerati Experts · Chandler, Arizona · (480) 896-0033`);
  return lines.join("\n");
}
