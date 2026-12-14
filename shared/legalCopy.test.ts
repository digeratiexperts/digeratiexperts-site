import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  PUBLIC_GUARANTEE_BADGE,
  PUBLIC_GUARANTEE_FOOTNOTE,
  PUBLIC_GUARANTEE_FULL,
} from "./publicGuarantee";
import {
  MDR_TIER_LINE,
  MONITORING_BASE_LINE,
  SLA_TARGETS_LINE,
} from "./publicServiceClaims";

const repoRoot = path.resolve(import.meta.dirname, "..");

const SERVED_ROOTS = ["client/src", "shared", "public"];

/** Not rendered as public marketing or legal copy. */
const EXCLUDED_PATH = (rel: string) =>
  /\.test\.(ts|tsx)$/.test(rel) ||
  rel.endsWith(".md") ||
  rel.includes("/quoteMatch.ts") ||
  rel.startsWith("public/scrollcraft/docs/") ||
  rel.includes("\\quoteMatch.ts") ||
  rel.startsWith("public\\scrollcraft\\docs\\");

const TEXT_EXT = /\.(ts|tsx|js|jsx|json|html|css)$/i;

function walk(abs: string, acc: string[] = []): string[] {
  for (const name of readdirSync(abs)) {
    if (name === "node_modules" || name === "dist") continue;
    const child = path.join(abs, name);
    if (statSync(child).isDirectory()) walk(child, acc);
    else if (TEXT_EXT.test(name)) acc.push(child);
  }
  return acc;
}

function servedFiles(): { rel: string; text: string }[] {
  const files: { rel: string; text: string }[] = [];
  for (const root of SERVED_ROOTS) {
    const absRoot = path.join(repoRoot, root);
    for (const abs of walk(absRoot)) {
      const rel = path.relative(repoRoot, abs).replaceAll("\\", "/");
      if (EXCLUDED_PATH(rel)) continue;
      files.push({ rel, text: readFileSync(abs, "utf8") });
    }
  }
  return files;
}

const FORBIDDEN_GUARANTEE = [
  /no questions asked/i,
  /no-questions-asked/i,
  /no-small-print/i,
  /no small print/i,
  /release you from any contract/i,
  /release from contracts without penalties/i,
];

const UPTIME_PROMISE =
  /99\.9+\s*%[\s\S]{0,80}\b(uptime|availability)\b|\b(uptime|availability)\b[\s\S]{0,80}99\.9+\s*%/i;

/**
 * A 24/7 / around-the-clock line is allowed only when it is emergency
 * incident response, a clearly qualified Enterprise / GCCH / add-on MDR
 * claim, a correctly tiered matrix row, or a question that is not a DE claim.
 */
const ALLOWED_247 = [
  /24\/7 MDR available as (an |a paid )?add-on/i,
  /24\/7 MDR is available as (an |a paid )?add-on/i,
  /24\/7 MDR is a paid add-on/i,
  /24\/7 MDR on Enterprise/i,
  /24\/7 MDR, included in ProActive Enterprise/i,
  /24\/7 MDR included/i,
  /24\/7 MDR is included/i,
  /24\/7 MDR \/ SOC is included in ProActive Enterprise and Enterprise GCCH/i,
  /24\/7 MDR \(on Enterprise or as a paid add-on\)/i,
  /Where 24\/7 managed detection and response is included/,
  /24\/7 Managed Detection & Response \(MDR\) available as a paid add-on/i,
  /24\/7 SOC [Mm]onitoring available as add-on/,
  /24\/7 MDR: included in ProActive Enterprise and Enterprise GCCH; paid add-on for other tiers/,
  /product: "24\/7 MDR service"/,
  /capability: "24\/7 SOC Monitoring"[\s\S]{0,200}office: "Add-on", business: "Add-on", enterprise: "Included"/,
  /emergency incident/i,
  /emergency response/i,
  /Emergency availability/i,
  /emergency support/i,
  /Emergency Contact/i,
  /emergency hotline/i,
  /after-hours emergencies/i,
  /24\/7\/365 incident response/i,
  /24\/7 Emergency:/,
  /Available 24\/7 for active clients/,
  /Non-24\/7/,
  /Who is watching, and around the clock\?/,
  /Do they provide true 24\/7 monitoring/,
  /Insurance and customers ask about 24\/7 monitoring/,
];

const WATCH =
  /24\s*\/\s*7|24\s*x\s*7|around the clock|around-the-clock|round-the-clock|round the clock/i;

const files = servedFiles();

/**
 * The full agreements (`client/src/pages/legal/content/`) are Legal-reviewed
 * contract text. Their 24/7 and uptime wording is tier-qualified or is a
 * disclaimer, which these marketing-copy line checks cannot read, so
 * server/agreementPages.test.ts checks that wording against its own rules.
 */
const isAgreementText = (rel: string) => rel.startsWith("client/src/pages/legal/content/");
const copyFiles = files.filter(({ rel }) => !isAgreementText(rel));

describe("public legal wording", () => {
  it("keeps the approved guarantee, SLA, and monitoring strings intact", () => {
    expect(PUBLIC_GUARANTEE_FULL).toContain("See MSA Section 6.5.");
    expect(PUBLIC_GUARANTEE_BADGE).toBe("30-day money-back guarantee on managed-service fees*");
    expect(PUBLIC_GUARANTEE_FOOTNOTE).toBe(PUBLIC_GUARANTEE_FULL);
    expect(SLA_TARGETS_LINE).toBe(
      "Service levels, recovery objectives (RTO/RPO), and response times are targets, not guarantees. No uptime percentage applies. The signed agreement governs.",
    );
    expect(MONITORING_BASE_LINE).toBe(
      "Automated security alert monitoring, with alerts triaged by DE technicians during business hours, on plans that include it.",
    );
    expect(MDR_TIER_LINE).toBe(
      "24/7 MDR / SOC is included in ProActive Enterprise and Enterprise GCCH, and is a paid add-on for other plans.",
    );
  });

  it("does not promise a 99.9% uptime figure in served copy", () => {
    const hits = copyFiles.flatMap(({ rel, text }) =>
      UPTIME_PROMISE.test(text) ? [`${rel}: ${text.match(UPTIME_PROMISE)?.[0]}`] : [],
    );
    expect(hits).toEqual([]);
  });

  it("does not use the retired guarantee phrases in served copy", () => {
    const hits: string[] = [];
    for (const { rel, text } of files) {
      for (const re of FORBIDDEN_GUARANTEE) {
        const match = text.match(re);
        if (match) hits.push(`${rel}: ${match[0]}`);
      }
    }
    expect(hits).toEqual([]);
  });

  it("limits 24/7 claims to emergency incident response or Enterprise / GCCH / add-on MDR", () => {
    const hits: string[] = [];
    for (const { rel, text } of copyFiles) {
      const lines = text.split(/\r?\n/);
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        if (!WATCH.test(line)) continue;
        if (ALLOWED_247.some((re) => re.test(line))) continue;
        hits.push(`${rel}:${i + 1}: ${line.trim().slice(0, 220)}`);
      }
    }
    expect(hits).toEqual([]);
  });
});