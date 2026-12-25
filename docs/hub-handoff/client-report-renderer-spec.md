# Client report renderer spec (for the Hub)

This is a design and renderer contract, not a Hub code change. The site owns report and order document design. The Hub owns PDF renderers (scorecard, proposal, RIC plan, briefing kit, and any Snapshot or Cyber Risk Assessment readout a client actually receives). Please implement the Hub side against this spec after the site draft is reviewed.

Site draft: branch `feat/client-report-design` in `digeratiexperts-site`. Shared generators live in `shared/deReportVisuals.ts` and tokens in `shared/deDocumentTokens.ts`.

## Goal

Client reports should read as a designed deliverable: a cover with a tile illustration, a one-page summary (rating, nine-domain grid, bottom line, top three actions), finding cards, a Now / Next / Later roadmap, and illustrated section breaks. Status is a word plus a shape, never colour alone. Documents stay tagged, with fonts embedded, and pass the existing PDF/UA-1 gate.

Do not invent scores, financial comparisons, client names, or certifications. Sample and fixture output must be stamped **EXAMPLE · NOT CLIENT DATA**.

## What the site is shipping in this draft

- Shared status tokens (proposed; not approved for live non-sample documents yet).
- Status cards use the edge-bar style: a white card, a 0.75 pt light-gray border (`cardBorder` #DADDE2), rounded corners, and a 3 pt coloured bar on the left edge. There is no tinted fill and no full coloured outline. The edge bar, status icon and gauge arc use the status colour: Act now magenta #C8126E, Improve amber #C98500, Healthy teal #1F8C86, Not assessed gray #5B616B. The status word is darker where the status colour is light in small print: Improve #8A5A00 and Healthy #16726E. Act now and Not assessed words use #C8126E and #5B616B. Every status keeps its shape and its word, never colour alone. Status words need 4.5:1 on white; edge bars and gauge arcs need 3:1.
- Reusable HTML/SVG generators: gauge, nine-domain grid, severity chip, finding card, section divider, Now/Next/Later roadmap, four-step "what happens next" path, decorative tile motif.
- The public Cyber Risk Assessment sample rebuilt with those components. Edition `2026.12` on that sample only. Other resource PDFs are unchanged.
- Store quote, order confirmation, receipt and solution packet: a compact tile motif in the cover band and a four-step path. Short documents must still fit on one page. The 1 MB size budget still applies.
- Illustration set v1 is the SVG tile motif (flat, print-safe, no people, no letters, no logos). A later raster set can replace it; do not block the renderer on that.

## Rendering rules (Hub)

- Keep WeasyPrint as the production engine, with tagged output. Use inline SVG for the gauge and motif. Do not use conic gradients or external font/image fetches.
- Import or faithfully copy `DE_DOC_TOKENS` and, once approved, `DE_DOC_STATUS_TOKENS`. Do not keep a third palette. The proposal renderer already uses Hub brand tokens; the RIC plan and briefing kit still use their own colours. New and revised client reports should use the shared DE document tokens only.
- Finish PDFs the same way the site does: artifacts, link text alternatives, language, title, DisplayDocTitle, PDF/UA identifier, PDF 1.7 role map for `Strong`/`Em`.
- Body text stays at the current 9.2 pt unless a later typographic change is approved. Do not drop below 9.2 pt. Decorative art is `aria-hidden` (or a Figure marked artifact). Informative charts are a Figure with a short aria-label, and the adjacent table or word labels are the text alternative.
- File size: keep each deliverable well under 1 MB. SVG motifs are the default; if raster art is added later, optimize each image to about 150 KB.
- Grayscale must still read: shapes and words survive without colour.

## Data contract

The renderer should accept a report payload from the Hub, not recompute scores.

```ts
type ReportSeverity = "act_now" | "improve" | "healthy" | "not_assessed";

type ReportPayload = {
  family: "assessment" | "snapshot" | "scorecard" | "qbr" | "setup";
  docId: string;          // e.g. DE-RP-CRA
  edition: string;
  title: string;
  preparedFor: string;    // client or prospect name already on file
  example?: boolean;      // stamps every page when true
  rating: {
    // Prefer a word rating when no published numeric scale applies.
    label: string;        // e.g. "Moderate to High" or a letter grade already used
    score?: number;       // 0–100 only when the Hub already computes one
    needleAt?: number;    // 0–100 placement when the visible reading is a word
    caption?: string;
  };
  domains: { id: string; status: ReportSeverity }[];
  // Domain ids: identity, email, devices, backup, network, cloud, people, policy, alerts
  bottomLine: string;
  takeaways: { title: string; detail: string }[]; // typically three
  findings: {
    id: string;           // stable across reviews, e.g. F-07
    domainId: string;
    severity: ReportSeverity;
    title: string;
    found: string;
    why: string;
    fix: string;
    effort?: string;
    evidence?: string;
    owner?: string;
    storeHref?: string;   // only a real store path; omit when none
    storeLabel?: string;
  }[];
  roadmap: { lane: "now" | "next" | "later"; title: string; detail: string }[];
  appendix?: { title: string; htmlOrText: string }[];
};
```

Mapping from the existing Hub scorecard:

- Pillars and the letter-grade dial become the summary rating plus the nine-domain grid. If a pillar does not map cleanly, use `not_assessed` rather than inventing a status.
- "Needs attention" and "strengthened" lists become finding cards. Keep stable IDs so "since last review" can be exact later.
- The existing Now / Next / Later list becomes the roadmap lanes.
- Manual reviewer text (the bottom line) stays a human-written overlay. Do not auto-write it.

## Families the Hub should render

| Family | Who starts it | Notes |
|---|---|---|
| Scorecard / assessment readout | Hub renderer | Closest existing artifact. Restyle to this system. |
| Snapshot readout | Confirm the producer | No dedicated generator was found in the site repo. If the Hub already produces this, restyle it. If not, say so and we will not pretend the site does. |
| Cyber Risk Assessment client deliverable | Confirm the producer | The public sample is on the site. The paid client readout may live in the Hub. |
| QBR | Both; Hub holds live data | Phase later. Same visual system, plus a "since last review" comparison that uses only real prior values. |
| Setup report (kits and provisioning) | Site can render; Hub supplies data | New document, after payment. Needs a Hub data source now that order fulfillment no longer goes to Zoho Desk. Agree the payload before building the PDF. |
| Proposal and RIC plan | Hub | Restyle onto shared tokens when those renderers are next touched. |
| Briefing kit print pieces | Hub | Browser-print today. Tagged PDF would be a later change. |

## Open items that need a Hub answer

1. Where is the Snapshot or CSRA readout a paying client actually receives produced today?
2. What is the published score vocabulary we should use everywhere: letter grade, 0–100, word rating, or a combination? The public sample keeps the word rating and treats any needle placement as illustrative.
3. Can the Hub expose a report payload in the shape above (including stable finding IDs) for the site portal web view later?
4. What data can the Hub provide for a post-payment "Your setup report"?
5. Please do not change production renderers until the status colours and this layout are approved, and until the site draft has been reviewed.

## What not to do

- Do not name a monitoring vendor in client-facing reports.
- Do not build this on Zoho.
- Do not invent a before/after financial strip.
- Do not copy another company's layout or artwork. This system uses DE document tokens, the rounded-tile motif, and finding cards written for DE.
