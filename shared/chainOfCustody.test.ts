import { describe, expect, it } from "vitest";
import {
  CHAIN_OF_CUSTODY_SOP_ID,
  CHAIN_OF_CUSTODY_VERSION,
  CUSTODY_EVENT_TYPES,
  CUSTODY_SCENARIOS,
  CUSTODY_SCENARIO_CATALOG,
  CUSTODY_STATUSES,
  formatCustodyReceiptMarkdown,
  type PortalCustodySummary,
} from "./chainOfCustody";

describe("shared/chainOfCustody (de.chain-of-custody/v1 parity with Hub)", () => {
  it("matches Hub PR #58 canonical scenarios, events, and statuses", () => {
    expect(CHAIN_OF_CUSTODY_VERSION).toBe("de.chain-of-custody/v1");
    expect(CHAIN_OF_CUSTODY_SOP_ID).toBe("DE-SOP-COC-001");
    expect(CUSTODY_SCENARIOS).toHaveLength(14);
    expect(CUSTODY_SCENARIO_CATALOG).toHaveLength(14);
    expect(CUSTODY_SCENARIO_CATALOG.map((c) => c.scenario)).toEqual([...CUSTODY_SCENARIOS]);
    expect(CUSTODY_EVENT_TYPES).toHaveLength(15);
    expect(CUSTODY_STATUSES).toHaveLength(7);
  });

  it("formats a verifiable client custody receipt without exposing internal notes", () => {
    const sample: PortalCustodySummary = {
      version: "de.chain-of-custody/v1",
      caseId: "COC-2026-0001",
      scenario: "sanitization_disposal",
      scenarioLabel: "Media Sanitization & Physical Disposal",
      status: "sanitized_disposed",
      assetRef: "LT-4410",
      assetSerial: "SN-99887766",
      chainVerified: true,
      totalEvents: 2,
      headHash: "a".repeat(64),
      timeline: [
        {
          seq: 1,
          eventType: "received",
          occurredAt: "2026-12-23T21:00:00Z",
          location: "DE Chandler Bench",
          fromCustodian: "Client IT Lead",
          toCustodian: "DE Bench Engineer",
          sealId: "SEAL-402",
          certificateRef: null,
          evidenceSha256: null,
          summary: "Received laptop for end-of-life NIST 800-88 wipe",
          eventHash: "b".repeat(64),
        },
        {
          seq: 2,
          eventType: "sanitized",
          occurredAt: "2026-12-23T22:00:00Z",
          location: "DE Chandler Bench",
          fromCustodian: "DE Bench Engineer",
          toCustodian: "DE Compliance Archive",
          sealId: "SEAL-402",
          certificateRef: "NIST-800-88-2026-0001",
          evidenceSha256: null,
          summary: "Completed NIST SP 800-88 Rev. 1 Purge",
          eventHash: "a".repeat(64),
        },
      ],
    };

    const md = formatCustodyReceiptMarkdown(sample);
    expect(md).toContain("COC-2026-0001");
    expect(md).toContain("SN-99887766");
    expect(md).toContain("VERIFIED");
    expect(md).toContain("NIST-800-88-2026-0001");
    expect(md).toContain("SEAL-402");
  });
});
