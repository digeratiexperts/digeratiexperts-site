# Client report redesign (draft, 2026.12)

Direction: make the reports clients receive — especially store-order documents and assessment readouts — a designed deliverable in the existing DE document system. This file records what this draft changes. It does not replace the approved 2026.10 content-change register.

## In this draft

- Shared generators in `shared/deReportVisuals.ts` (gauge, nine-domain grid, chips, finding cards, dividers, roadmap, next-step path, tile motif).
- Status colours in `shared/deDocumentTokens.ts` (`DE_DOC_STATUS_TOKENS`), in the chosen edge-bar card style: white cards, a light-gray border and a coloured left edge, with magenta for Act now, amber for Improve, teal for Healthy and a darker gray for Not assessed. Improve and Healthy words use darker shades (#8A5A00 and #16726E) so they read in small print. They meet the contrast floors in unit tests. They are not approved for live non-sample documents yet.
- Public Cyber Risk Assessment sample (`DE-RP-CRA`, edition 2026.12): summary page with an example word-rating gauge and a nine-domain grid, finding cards for the five existing sample observations, and a Now / Next / Later roadmap that keeps the same 30 / 60 / 90-day substance. Cloud, people, policy and alerts are marked **Not assessed** in the sample grid, because the original sample only covered five areas. Still stamped EXAMPLE on every page. No new numeric score is published; the needle is illustrative.
- Store quote, order, receipt and solution packet: a decorative tile motif in the cover band, and a compact four-step "what happens next" path. Short documents must remain one page.
- Renderer contract for the Hub: `docs/hub-handoff/client-report-renderer-spec.md`.

## Left for later

- QBR sample and compliance-report overview restyle.
- A post-payment "Your setup report" (needs a Hub data source).
- Portal web view and a findings CSV.
- Optional raster illustration set. v1 is the SVG tile motif so files stay small and print cleanly.
- Body text stays 9.2 pt (the approved system). A 10 pt body would reflow every existing document and is not in this draft.

## Approval needed before anything goes live

- Status colours.
- Publishing the rebuilt CSRA sample (and a documents rebuild in CI with veraPDF).
- Hub renderer restyle of the live scorecard / readout.
- Confirmation of where the Snapshot and paid CSRA client documents are produced.
