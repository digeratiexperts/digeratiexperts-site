import { describe, expect, it } from "vitest";
import { DE_DOC_STATUS_TOKENS as S, DE_DOC_TOKENS as T } from "./deDocumentTokens";
import {
  DE_REPORT_DOMAINS,
  contrastRatio,
  coverTileMotifSvg,
  domainGridHtml,
  esc,
  findingCardHtml,
  nextPathHtml,
  scoreGaugeSvg,
  severityChipHtml,
  STORE_ORDER_PATH,
} from "./deReportVisuals";

describe("status colour contrast", () => {
  it("keeps text pairs at 4.5:1 and gauge arcs at 3:1 on white", () => {
    expect(contrastRatio(S.healthyText, "#FFFFFF")).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(S.improveText, "#FFFFFF")).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(S.actNowText, "#FFFFFF")).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(S.infoText, "#FFFFFF")).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(S.healthyText, S.healthyBg)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(S.improveText, S.improveBg)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(S.actNowText, S.actNowBg)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(S.healthyArc, "#FFFFFF")).toBeGreaterThanOrEqual(3);
    expect(contrastRatio(S.improveArc, "#FFFFFF")).toBeGreaterThanOrEqual(3);
    expect(contrastRatio(S.actNowArc, "#FFFFFF")).toBeGreaterThanOrEqual(3);
    expect(contrastRatio(T.ink, "#FFFFFF")).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(T.muted, "#FFFFFF")).toBeGreaterThanOrEqual(4.5);
  });
});

describe("score gauge", () => {
  it("clamps the needle and labels an example score", () => {
    const high = scoreGaugeSvg({ score: 140, example: true });
    expect(high).toContain("100");
    expect(high).toContain("EXAMPLE score out of 100");
    expect(high).toContain('role="img"');
    const low = scoreGaugeSvg({ score: -12, example: true });
    expect(low).toContain(">0</text>");
  });

  it("can show a word rating instead of inventing a numeric score", () => {
    const svg = scoreGaugeSvg({
      label: "Moderate to High",
      needleAt: 45,
      example: true,
    });
    expect(svg).toContain("Moderate to High");
    expect(svg).toContain("EXAMPLE rating");
    expect(svg).not.toMatch(/>45</);
  });
});

describe("severity chips and domain grid", () => {
  it("pairs a shape with a word for every status", () => {
    expect(severityChipHtml("act_now")).toContain("Act now");
    expect(severityChipHtml("act_now")).toContain("polygon");
    expect(severityChipHtml("improve")).toContain("Improve");
    expect(severityChipHtml("improve")).toContain("rotate(45");
    expect(severityChipHtml("healthy")).toContain("Healthy");
    expect(severityChipHtml("healthy")).toContain("<circle");
    expect(severityChipHtml("not_assessed")).toContain("Not assessed");
    expect(severityChipHtml("not_assessed")).toContain('fill="none"');
  });

  it("renders nine domains and fills gaps as not assessed", () => {
    const html = domainGridHtml({
      cells: [
        { id: "identity", status: "improve" },
        { id: "backup", status: "act_now" },
      ],
      example: true,
    });
    for (const d of DE_REPORT_DOMAINS) {
      expect(html).toContain(d.label);
    }
    expect(html.match(/Not assessed/g)?.length).toBe(7);
    expect(html).toContain("EXAMPLE nine-domain grid");
  });
});

describe("finding cards and next-step path", () => {
  it("escapes finding text and keeps the card structure", () => {
    const html = findingCardHtml({
      id: "F-07",
      domainId: "backup",
      severity: "act_now",
      title: "Restores <untested>",
      found: "Backups exist & no restore is on record.",
      why: "Recovery may fail.",
      fix: "Run a restore test.",
      effort: "Small — 1 session",
      evidence: "Screenshot A-3",
    });
    expect(html).toContain("F-07");
    expect(html).toContain("Backup");
    expect(html).toContain("Restores &lt;untested&gt;");
    expect(html).toContain("Backups exist &amp; no restore");
    expect(html).toContain("What we found");
    expect(html).toContain("Why it matters");
    expect(html).toContain("Fix");
    expect(html).toContain("Screenshot A-3");
    expect(html).not.toContain("<untested>");
  });

  it("builds a four-step table path for store documents", () => {
    const html = nextPathHtml(STORE_ORDER_PATH, { layout: "table", current: 2 });
    expect(html).toContain("<table");
    expect(html).toContain("Ordered");
    expect(html).toContain("Setup");
    expect(html).toContain("Live");
    expect(html).toContain("Review");
    expect(html).toContain("path-current");
    expect(esc(`O'Brien & Sons <Dental>`)).toBe("O'Brien &amp; Sons &lt;Dental&gt;");
  });
});

describe("cover motif", () => {
  it("is decorative and has no letters", () => {
    const svg = coverTileMotifSvg();
    expect(svg).toContain("aria-hidden=\"true\"");
    expect(svg).not.toMatch(/<text/);
    expect(svg).toContain("<rect");
  });
});
