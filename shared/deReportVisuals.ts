/**
 * Shared visuals for DE client reports and store documents.
 *
 * HTML and inline SVG only (WeasyPrint and Chromium). Status is always a
 * word plus a shape, never colour alone. Every generator escapes its text.
 * Tokens come from deDocumentTokens; the status colours are proposed and
 * should not go into live client documents until they are approved.
 */
import { DE_DOC_STATUS_TOKENS as S, DE_DOC_TOKENS as T } from "./deDocumentTokens";

export type ReportSeverity = "act_now" | "improve" | "healthy" | "not_assessed";

export const DE_REPORT_DOMAINS = [
  { id: "identity", label: "Identity", question: "Who can sign in, and with what proof?" },
  { id: "email", label: "Email", question: "Can someone pretend to be you over email?" },
  { id: "devices", label: "Devices", question: "Are the computers and phones you use known and protected?" },
  { id: "backup", label: "Backup", question: "Can you get your data back, and how fast?" },
  { id: "network", label: "Network", question: "Who can reach your systems, and from where?" },
  { id: "cloud", label: "Cloud", question: "Are the cloud apps you rely on configured safely?" },
  { id: "people", label: "People", question: "Do people know how to spot and report a threat?" },
  { id: "policy", label: "Policy", question: "Are the rules written down and followed?" },
  { id: "alerts", label: "Alerts", question: "Who is watching, and how quickly can they act?" },
] as const;

export type ReportDomainId = (typeof DE_REPORT_DOMAINS)[number]["id"];

export const DE_REPORT_STATUS_LABEL: Record<ReportSeverity, string> = {
  act_now: "Act now",
  improve: "Improve",
  healthy: "Healthy",
  not_assessed: "Not assessed",
};

export interface ReportFinding {
  id: string;
  domainId: ReportDomainId | string;
  severity: ReportSeverity;
  title: string;
  found: string;
  why: string;
  fix: string;
  effort?: string;
  evidence?: string;
  owner?: string;
  /** Optional path or URL for a related store item; omit when none exists. */
  storeHref?: string;
  storeLabel?: string;
}

export interface ReportPathStep {
  step: string;
  detail: string;
}

export interface DomainCell {
  id: ReportDomainId | string;
  status: ReportSeverity;
}

export function esc(s: unknown): string {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** WCAG 2 relative-luminance contrast ratio for two #RRGGBB colours. */
export function contrastRatio(a: string, b: string): number {
  const L = (hex: string) => {
    const h = hex.replace("#", "");
    const ch = (i: number) => {
      const c = parseInt(h.slice(i, i + 2), 16) / 255;
      return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    };
    return 0.2126 * ch(0) + 0.7152 * ch(2) + 0.0722 * ch(4);
  };
  const l1 = L(a);
  const l2 = L(b);
  const hi = Math.max(l1, l2);
  const lo = Math.min(l1, l2);
  return (hi + 0.05) / (lo + 0.05);
}

export function domainById(id: string) {
  return DE_REPORT_DOMAINS.find((d) => d.id === id);
}

function clampScore(n: number): number {
  if (!Number.isFinite(n)) return 0;
  return Math.min(100, Math.max(0, n));
}

function pt(cx: number, cy: number, r: number, s: number) {
  const a = Math.PI - (Math.PI * s) / 100;
  return { x: cx + r * Math.cos(a), y: cy - r * Math.sin(a) };
}

function arcPath(cx: number, cy: number, r: number, s1: number, s2: number): string {
  const p1 = pt(cx, cy, r, s1);
  const p2 = pt(cx, cy, r, s2);
  const large = s2 - s1 > 50 ? 1 : 0;
  return `M ${p1.x.toFixed(1)} ${p1.y.toFixed(1)} A ${r} ${r} 0 ${large} 1 ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
}

/** fg: status word. icon: status shape and card edge bar. arc: gauge arc. */
function statusFill(sev: ReportSeverity): { fg: string; icon: string; arc: string } {
  switch (sev) {
    case "healthy":
      return { fg: S.healthyText, icon: S.healthyArc, arc: S.healthyArc };
    case "improve":
      return { fg: S.improveText, icon: S.improveArc, arc: S.improveArc };
    case "act_now":
      return { fg: S.actNowText, icon: S.actNowArc, arc: S.actNowArc };
    default:
      return { fg: S.notAssessed, icon: S.notAssessed, arc: S.notAssessed };
  }
}

/** Shape plus word. The SVG is hidden from assistive tech; the word is the name. */
export function severityChipHtml(severity: ReportSeverity): string {
  const label = DE_REPORT_STATUS_LABEL[severity];
  const { icon } = statusFill(severity);
  let shape = "";
  if (severity === "healthy") {
    shape = `<circle cx="7" cy="7" r="5" fill="${icon}"/>`;
  } else if (severity === "improve") {
    shape = `<rect x="3.2" y="3.2" width="7.6" height="7.6" fill="${icon}" transform="rotate(45 7 7)"/>`;
  } else if (severity === "act_now") {
    shape = `<polygon points="7,2.2 12.2,12.2 1.8,12.2" fill="${icon}"/>`;
  } else {
    shape = `<circle cx="7" cy="7" r="4.6" fill="none" stroke="${icon}" stroke-width="1.4"/>`;
  }
  return `<span class="sev sev-${severity}"><svg class="sev-shape" viewBox="0 0 14 14" width="9" height="9" aria-hidden="true">${shape}</svg>${esc(label)}</span>`;
}

/**
 * 0–100 gauge as inline SVG. Pass a numeric score for the needle, or a word
 * rating in `label` when no published numeric scale applies. The sample
 * documents always set `example`.
 */
export function scoreGaugeSvg(opts: {
  score?: number;
  label?: string;
  caption?: string;
  example?: boolean;
  needleAt?: number;
}): string {
  const cx = 110;
  const cy = 118;
  const r = 86;
  const needleAt =
    opts.needleAt != null
      ? clampScore(opts.needleAt)
      : opts.score != null
        ? clampScore(opts.score)
        : undefined;
  const n = needleAt != null ? pt(cx, cy, r - 24, needleAt) : null;
  const label =
    opts.label ??
    (opts.score != null ? String(Math.round(clampScore(opts.score))) : "");
  const caption =
    opts.caption ??
    (opts.example
      ? opts.score != null
        ? "EXAMPLE score out of 100"
        : "EXAMPLE rating — not a client score"
      : opts.score != null
        ? "Score out of 100"
        : "");
  const altParts = [
    opts.example ? "Example gauge." : "Score gauge.",
    label ? `Reading: ${label}.` : "",
    caption,
  ]
    .filter(Boolean)
    .join(" ");

  return `<figure class="gauge keep" role="img" aria-label="${esc(altParts)}">
<svg viewBox="0 0 220 176" width="100%" aria-hidden="true">
  <path d="${arcPath(cx, cy, r, 0, 40)}" stroke="${S.actNowArc}" stroke-width="18" fill="none" stroke-linecap="butt"/>
  <path d="${arcPath(cx, cy, r, 40, 70)}" stroke="${S.improveArc}" stroke-width="18" fill="none" stroke-linecap="butt"/>
  <path d="${arcPath(cx, cy, r, 70, 100)}" stroke="${S.healthyArc}" stroke-width="18" fill="none" stroke-linecap="butt"/>
  ${n ? `<line x1="${cx}" y1="${cy}" x2="${n.x.toFixed(1)}" y2="${n.y.toFixed(1)}" stroke="${T.ink}" stroke-width="3.5" stroke-linecap="round"/>` : ""}
  <circle cx="${cx}" cy="${cy}" r="6" fill="${T.ink}"/>
  <text x="${cx}" y="${cy + 28}" text-anchor="middle" font-family="Space Grotesk, sans-serif" font-weight="600" font-size="${label.length > 8 ? 14 : 22}" fill="${T.ink}">${esc(label)}</text>
  <text x="${cx}" y="${cy + 46}" text-anchor="middle" font-family="Inter, sans-serif" font-size="8.5" fill="${T.muted}">${esc(caption)}</text>
  <text x="${cx - r - 2}" y="${cy + 16}" text-anchor="middle" font-family="Plex Mono, monospace" font-size="8" fill="${T.muted}">0</text>
  <text x="${cx + r + 2}" y="${cy + 16}" text-anchor="middle" font-family="Plex Mono, monospace" font-size="8" fill="${T.muted}">100</text>
</svg>
</figure>`;
}

export function domainGridHtml(opts: { cells: DomainCell[]; example?: boolean; caption?: string }): string {
  const byId = new Map(opts.cells.map((c) => [c.id, c]));
  const rows: DomainCell[][] = [];
  for (let r = 0; r < 3; r++) {
    rows.push(
      DE_REPORT_DOMAINS.slice(r * 3, r * 3 + 3).map((d) => byId.get(d.id) ?? { id: d.id, status: "not_assessed" }),
    );
  }
  const caption =
    opts.caption ??
    (opts.example
      ? "EXAMPLE nine-domain grid. Status is a word and a shape, not a colour alone."
      : "Nine-domain status grid. Status is a word and a shape, not a colour alone.");
  const body = rows
    .map((row) => {
      const tds = row
        .map((cell) => {
          const meta = domainById(cell.id);
          const label = meta?.label ?? cell.id;
          const { icon } = statusFill(cell.status);
          return `<td class="domain-cell" style="border-left-color:${icon}">
            ${severityChipHtml(cell.status)}
            <b>${esc(label)}</b>
          </td>`;
        })
        .join("");
      return `<tr>${tds}</tr>`;
    })
    .join("");
  return `<table class="domain-grid" aria-label="${esc(caption)}">
  ${body}
  <caption>${esc(caption)}</caption>
</table>`;
}

export function findingCardHtml(finding: ReportFinding): string {
  const { icon: arc } = statusFill(finding.severity);
  const domain = domainById(finding.domainId);
  const meta = [
    finding.effort ? ["Effort", finding.effort] : null,
    finding.owner ? ["Owner", finding.owner] : null,
    finding.evidence ? ["Evidence", finding.evidence] : null,
  ].filter((x): x is [string, string] => Boolean(x));
  const store =
    finding.storeHref && finding.storeLabel
      ? `<p class="finding-store"><a class="link" href="${esc(finding.storeHref)}">${esc(finding.storeLabel)}</a></p>`
      : "";
  return `<article class="finding keep${meta.length === 1 ? " finding-simple" : ""}" style="border-left-color:${arc}">
  <header class="finding-head">
    ${severityChipHtml(finding.severity)}
    <span class="finding-id">${esc(finding.id)}${domain ? ` · ${esc(domain.label)}` : ""}${meta.length === 1 ? ` <span class="finding-effort"><span class="lbl">${esc(meta[0][0])}</span> <b>${esc(meta[0][1])}</b></span>` : ""}</span>
  </header>
  <h3>${esc(finding.title)}</h3>
  <table class="finding-cols" role="presentation"><tr>
    <td><p class="lbl">What we found</p><p>${esc(finding.found)}</p></td>
    <td><p class="lbl">Why it matters</p><p>${esc(finding.why)}</p></td>
    <td><p class="lbl">Fix</p><p>${esc(finding.fix)}</p></td>
  </tr></table>
  ${
    meta.length > 1
      ? `<table class="finding-meta" role="presentation"><tr>${meta
          .map(([k, v]) => `<td><span class="lbl">${esc(k)}</span><b>${esc(v)}</b></td>`)
          .join("")}</tr></table>`
      : ""
  }
  ${store}
</article>`;
}

export function findingsListHtml(findings: ReportFinding[]): string {
  return `<div class="findings">${findings.map(findingCardHtml).join("\n")}</div>`;
}

export function sectionDividerHtml(opts: {
  n: string;
  title: string;
  question: string;
  domainId?: string;
}): string {
  const art = coverTileMotifSvg({ compact: true, inkOnDark: true });
  return `<section class="divider keep" aria-label="${esc(`Section ${opts.n}: ${opts.title}`)}">
  <div class="divider-copy">
    <p class="divider-n">${esc(opts.n)}</p>
    <h2>${esc(opts.title)}</h2>
    <p class="divider-q">${esc(opts.question)}</p>
  </div>
  <div class="divider-art" aria-hidden="true">${art}</div>
</section>`;
}

export function roadmapHtml(
  lanes: { lane: "now" | "next" | "later"; title: string; detail: string }[],
  opts?: { example?: boolean },
): string {
  const label: Record<"now" | "next" | "later", string> = {
    now: "Now",
    next: "Next",
    later: "Later",
  };
  const items = lanes
    .map(
      (l) => `<li class="road-lane road-${l.lane}">
      <span class="lbl">${esc(label[l.lane])}</span>
      <b>${esc(l.title)}</b>
      <span>${esc(l.detail)}</span>
    </li>`,
    )
    .join("");
  const aria = opts?.example
    ? "EXAMPLE roadmap in Now, Next and Later lanes"
    : "Remediation roadmap in Now, Next and Later lanes";
  return `<ol class="roadmap keep" aria-label="${esc(aria)}">${items}</ol>`;
}

/**
 * Four-step path. `layout: "table"` is WeasyPrint-safe for store documents.
 * `layout: "flow"` matches the resource-PDF step row.
 */
export function nextPathHtml(
  steps: ReportPathStep[],
  opts?: { layout?: "table" | "flow"; label?: string; current?: number; compact?: boolean },
): string {
  const layout = opts?.layout ?? "table";
  const label = opts?.label ?? "What happens next";
  if (layout === "flow") {
    return `<ol class="flow path-flow" style="grid-template-columns:repeat(${steps.length},1fr)" aria-label="${esc(label)}">${steps
      .map((s, i) => {
        const cur = opts?.current === i + 1 ? " path-current" : "";
        return `<li class="${cur.trim()}"><span class="n">STEP ${String(i + 1).padStart(2, "0")}</span><b>${esc(s.step)}</b>${opts?.compact ? "" : `<span>${esc(s.detail)}</span>`}</li>`;
      })
      .join("")}</ol>`;
  }
  const cols = steps
    .map((s, i) => {
      const cur = opts?.current === i + 1 ? " path-current" : "";
      return `<td class="path-step${cur}"><span class="n">STEP ${String(i + 1).padStart(2, "0")}</span><b>${esc(s.step)}</b>${opts?.compact ? "" : `<span>${esc(s.detail)}</span>`}</td>`;
    })
    .join("");
  return `<table class="path" role="presentation" aria-label="${esc(label)}"><tr>${cols}</tr></table>`;
}

export const STORE_ORDER_PATH: ReportPathStep[] = [
  { step: "Ordered", detail: "We have your order." },
  { step: "Setup", detail: "Remote setup first, then on-site work." },
  { step: "Live", detail: "Systems are handed over." },
  { step: "Review", detail: "Track progress in your portal." },
];

export const STORE_QUOTE_PATH: ReportPathStep[] = [
  { step: "Requested", detail: "This PDF restates the catalog request." },
  { step: "Review", detail: "A consultant reviews scope and terms." },
  { step: "Confirm", detail: "You agree the offer before anything is provisioned." },
  { step: "Provision", detail: "Setup begins after confirmation." },
];

export const STORE_SOLUTION_PATH: ReportPathStep[] = [
  { step: "Assembled", detail: "This packet restates the solution you built." },
  { step: "Review", detail: "A consultant confirms scope and pricing." },
  { step: "Confirm", detail: "Terms are agreed before work or shipping starts." },
  { step: "Setup", detail: "Provisioning follows the confirmed packet." },
];

/**
 * Decorative cover motif: a quiet lattice of hairline outlines with one
 * magenta accent, drawn in the cover ink. Hidden from assistive tech when
 * used as cover art; never contains letters, logos or people.
 */
export function coverTileMotifSvg(opts?: { compact?: boolean; inkOnDark?: boolean }): string {
  const dark = Boolean(opts?.inkOnDark);
  const line = dark ? "#6f6b7a" : "#b9b5c2";
  const faint = dark ? "#3a3746" : "#dcd9e2";
  const size = opts?.compact ? 18 : 22;
  const gap = 4;
  const cols = opts?.compact ? 3 : 4;
  const rows = 3;
  const pad = 2;
  const w = pad * 2 + cols * size + (cols - 1) * gap;
  const h = pad * 2 + rows * size + (rows - 1) * gap;
  let tiles = "";
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = pad + c * (size + gap);
      const y = pad + r * (size + gap);
      const accent = r === 1 && c === cols - 2;
      const stroke = accent ? T.mag : (c + r) % 3 === 0 ? line : faint;
      tiles += `<rect x="${(x + 0.4).toFixed(1)}" y="${(y + 0.4).toFixed(1)}" width="${size - 0.8}" height="${size - 0.8}" rx="5" fill="none" stroke="${stroke}" stroke-width="${accent ? 1.2 : 0.8}"/>`;
    }
  }
  return `<svg class="tile-motif" viewBox="0 0 ${w} ${h}" width="100%" aria-hidden="true">${tiles}</svg>`;
}

/** CSS shared by resource PDFs and store documents. */
export function reportVisualCss(font?: { display: string; body: string; label: string }): string {
  const display = font?.display ?? `"Space Grotesk", "Helvetica Neue", Arial, sans-serif`;
  const body = font?.body ?? `Inter, "Helvetica Neue", Arial, sans-serif`;
  const label = font?.label ?? `"Plex Mono", "Courier New", monospace`;
  return `
.sev{display:inline-flex;align-items:center;gap:4pt;font-family:${label};font-size:7pt;letter-spacing:.04em;text-transform:uppercase;font-weight:500}
.sev-shape{display:inline-block;flex:0 0 auto;vertical-align:middle}
.sev-act_now{color:${S.actNowText}}
.sev-improve{color:${S.improveText}}
.sev-healthy{color:${S.healthyText}}
.sev-not_assessed{color:${S.notAssessed}}
.gauge{margin:0;max-width:200pt}
.gauge svg{width:100%;height:auto}
.domain-grid{width:100%;border-collapse:separate;border-spacing:6pt;font-size:8.2pt}
.domain-grid td{width:33.33%;vertical-align:top;padding:7pt 8pt 8pt 9pt;border-radius:4pt;background:#fff;border:0.75pt solid ${S.cardBorder};border-left:3pt solid ${S.notAssessed}}
.domain-grid b{display:block;font-family:${display};font-weight:600;font-size:10pt;margin-top:6pt;color:${T.ink}}
.domain-grid caption{caption-side:bottom;text-align:left;font-size:7.4pt;color:${T.muted};padding-top:4pt}
.finding{border:0.75pt solid ${S.cardBorder};border-left:3pt solid ${S.actNowArc};border-radius:4pt;padding:8pt 10pt 9pt;margin:8pt 0;background:#fff}
.finding-head{display:flex;justify-content:space-between;align-items:center;gap:8pt;margin-bottom:4pt}
.finding-id{font-family:${label};font-size:7pt;letter-spacing:.04em;color:${T.muted}}
.finding h3{font-family:${display};font-weight:600;font-size:11.5pt;margin:2pt 0 7pt;padding-bottom:6pt;border-bottom:.5pt solid ${T.rule}}
.finding .lbl{margin-top:6pt;margin-bottom:1pt}
.finding p{font-size:8.8pt;line-height:1.42;color:${T.ink}}
.finding-meta{width:100%;border-collapse:collapse;margin-top:8pt;background:${T.tint}}
.finding-meta td{padding:5pt 8pt;vertical-align:top;width:33.33%}
.finding-meta b{display:block;font-size:8.6pt;margin-top:1pt}
.finding-store{margin-top:6pt}
.finding-cols{width:100%;border-collapse:collapse;table-layout:fixed}
.finding-cols td{vertical-align:top;padding:0 10pt 0 0;width:33.33%}
.finding-cols td:last-child{padding-right:0}
.finding-cols .lbl{margin-top:0}
.finding h3{margin-bottom:6pt}
.finding-meta{margin-top:6pt}
.divider{background:${T.ink};color:#fff;padding:18pt 20pt;margin:12pt 0;overflow:hidden}
.divider-n{font-family:${display};font-weight:600;font-size:36pt;line-height:1;color:#fff}
.divider h2{font-family:${display};font-weight:600;font-size:16pt;color:#fff;margin:6pt 0 4pt}
.divider-q{color:#d8d5df;font-size:9.2pt}
.divider-art{margin-top:10pt;max-width:140pt}
.roadmap{display:table;width:100%;border-collapse:separate;border-spacing:8pt 0;margin:4pt 0 0;padding:0;list-style:none}
.roadmap li{display:table-cell;width:33.33%;vertical-align:top;background:${T.tint};padding:8pt 10pt;border-top:2.4pt solid ${T.ink}}
.roadmap .road-now{border-top-color:${S.actNowArc}}
.roadmap .road-next{border-top-color:${S.improveArc}}
.roadmap .road-later{border-top-color:${T.ink}}
.roadmap b{display:block;font-family:${display};font-weight:600;font-size:10pt;margin:3pt 0}
.roadmap span{display:block;color:${T.ink2};font-size:8.2pt}
table.path{width:100%;border-collapse:collapse;margin:2pt 0 0}
table.path td{width:25%;vertical-align:top;padding:0 8pt 0 0}
table.path td:last-child{padding-right:0}
table.path .n{font-family:${label};font-size:6.6pt;letter-spacing:.06em;color:${T.muted};display:block;padding-bottom:2pt;border-bottom:.8pt solid ${T.ink};margin-bottom:3pt}
table.path b{display:block;font-family:${display};font-weight:600;font-size:8.6pt;line-height:1.2;margin-top:2pt}
table.path span{display:block;color:${T.ink2};font-size:7.4pt;line-height:1.3;margin-top:1pt}
table.path .path-current .n{color:${T.ink};border-bottom-color:${T.mag}}
.panel table.path{margin-top:5pt}
.band-art{width:88pt;vertical-align:bottom;padding-left:12pt}
.band-art svg{display:block;width:88pt;height:auto}
.score-row{width:100%;border-collapse:collapse;margin-top:10pt}
.score-row td{vertical-align:top}
.score-row td.gauge-cell{width:38%;padding-right:12pt}
.vis-caption{font-size:7.4pt;color:${T.muted};margin-top:4pt}
`;
}
