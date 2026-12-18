# Site visual tasks (Visual System v2)

Shared ledger for Digerati Experts site visual completion. Canonical rules: `design/VISUAL_SYSTEM_V2.md`. Governance PR: VIS-001.

> **Ledger, not design law (`design/DESIGN-AUTHORITY.md`).** Ownership and status rows coordinate work and are binding for concurrency. The "do not restyle / do not touch" notes inside rows are per-task scope from the time they were written (Tier 3); they do not bind an Exploration Mode concept Joe requests later.

**Rule: No agent starts something marked IN PROGRESS by another owner.** One task = one owner = one branch.

**VIS-001 through VIS-005 should happen before agents start spraying new design treatments across 138 pages.** Vocabulary first. Do not add HUD ticks independently.

Later `main` commits already mounted evidence primitives and flagship visuals onto solutions/resources/trust pages **ahead of this governance PR**:

- `87e2858` — EvidenceFrame, HUDFrame, StatusToken, ProofChip, IncidentFlow
- `2722dd5` — page mounts of those primitives
- `e21dc6e` — DiagramPrimitives, ProtectionCommandDeck, ProActiveEcosystemDiagram, AssessmentReportSample, HowWeProtect section

That work is preserved here. It is **not** visual-QA complete and is **not** license to continue spraying. Do not mark those tasks LIVE until 390 / 768 / 1440 review and copy audit (watch for invented SLA chips).

---

## Status values

`BACKLOG` · `READY` · `IN PROGRESS` · `BLOCKED` · `PR READY` · `VISUAL REVIEW` · `APPROVED` · `MERGED` · `LIVE`

A task is not finished until reviewed, merged, production-verified, and marked **LIVE**.

Definition of complete: rule defined → primitive built → real content used → rendered → 390 / 768 / 1440 tested → self-critique → a11y → tests/build clean → latest-main concurrency audit clean → PR reviewed → merged → production verified → this ledger marked LIVE.

Docs-only rows (VIS-001): rendered visual QA is N/A. Still require a concurrency audit in the PR.

---

## Board

| ID | Task | Owner | Branch | Dependencies | Files expected | Status | Visual QA | PR | Approved |
|----|------|-------|--------|--------------|----------------|--------|-----------|-----|----------|
| VIS-1104 | Approved design and public site journeys | Codex (#1104) | `codex/de-next-home-logo-20261216` | Approved home and supplied logo pair | Shared navigation, public routes, search, examples, estimator, handoffs, route metadata and visual QA | DRAFT | Production client build and budget passed. 237 layout checks across 129 routes. Retired decorative tiles and added cross-page image review. Authenticated and payment testing pending | #1105 | Updated owner review. Production release pending |
| VIS-CHOOSER-918 | Keep Ask DE chooser reachable on short screens | Codex (issue #918) | `chatgpt/desk-chooser-height-20261101` | #877 consent smoke dependency; separate scope | `client/src/components/SiteBottomBar.tsx`; additional chooser cases in `scripts/desk-browser-smoke.mjs` | IMPLEMENTED LOCAL (unreleased) | 844x390, narrow/tall, landscape, zoom-equivalent, consent present/absent, pointer/keyboard; acceptance evidence/gates in local manifest | Not published | Joe approved fix and claim 2026-11-01; no publication/release authorization |
| VIS-001 | Visual System v2 docs + rules (governance). Original board suggested Claude; a short v2 note was pushed to `main` in `87e2858` (Antigravity / Joe) and marked LIVE prematurely. This Cursor Cloud Agent owns completing the corpus, rules, ledger, and PR template. | Cursor Cloud Agent (this PR) | `cursor/vis-001-visual-system-v2-c9ac` | — | `design/VISUAL_SYSTEM_V2.md` (expand, do not drop Layer 0 lock), sibling `design/*.md`, `docs/SITE-VISUAL-TASKS.md`, `docs/PR-CONCURRENCY-AUDIT.md`, `.cursor/rules/visual-system-v2.mdc`, AGENTS.md / `.cursorrules` §9A, PR template | PR READY | N/A (docs) | TBD | — |
| VIS-002 | EvidenceFrame + classifications (`dark` \| `paper` \| `interactive`) | Antigravity (code on `main`); Cursor/Codex for visual review — **do not start a parallel rewrite** | `main` @ `87e2858` | VIS-001 governance | `client/src/components/evidence/EvidenceFrame.tsx` + tests. Now also consumed by `2722dd5` page mounts. | VISUAL REVIEW | pending 390 / 768 / 1440 | landed on `main` (not a PR) | — |
| VIS-003 | HUDFrame + StatusToken + ProofChip | Antigravity (code on `main`); Cursor for visual review against `HUD_CHROME.md` (emerald-on-active, `accentBorder` glow, `.de-hud-card` on plan tiles) | `main` @ `87e2858` + mounts `2722dd5` | VIS-001 | `HUDFrame.tsx`, `StatusToken.tsx`, `ProofChip.tsx`, `.de-hud-card` in `index.css` | VISUAL REVIEW | pending | landed on `main` | — |
| VIS-004 | Diagram primitives (`DiagramNode`, `DiagramEdge`, `SecurityBoundary`, `ControlGate`, `RiskMarker`, `StatusMarker`, `TelemetryLabel`) | Antigravity (code on `main`); Codex/Cursor for visual review against `DIAGRAM_SYSTEM.md` — **do not start a parallel rewrite** | `main` @ `e21dc6e` | VIS-001 | `client/src/components/evidence/DiagramPrimitives.tsx` | VISUAL REVIEW | pending 390 / 768 / 1440 | landed on `main` | — |
| VIS-004S | DE diagram system: stateful SVG diagrams on the `DIAGRAM_SYSTEM.md` grammar (one environment, layered protection, the inspection, ProActive coverage depth, the operating cadence); wide + narrow layouts; dark + paper; classification baked in; drives from Scrollcraft progress via `setDiagramState` | Claude Code (Experience Plan Phase 3, services first) | branch `claude/digerati-experts-v2-scrollcraft-7fkrfd` | VIS-004, `scrollcraft/EXPERIENCE-PLAN.md` | `client/src/diagrams/diagrams.ts` + `diagrams.css` + `diagrams.test.ts`; review gallery `scrollcraft/diagrams/` (`node scrollcraft/diagrams/build-gallery.mjs`) | VISUAL REVIEW | gallery shot 390 / 768 / 1440, dark + paper, zero page errors | PR #178 (draft) | Not mounted on any route; Phase 3 material only. Coverage rings reuse `proactiveCoverage.ts`; the inspection is EXAMPLE-classified; no invented figures (guarded by test). |
| VIS-005 | DE Protection Coverage | Antigravity (code on `main` as command-deck coverage UI); Claude + frontend for visual review | `main` @ `e21dc6e` | VIS-001, VIS-002 visual review | `client/src/components/visual/ProtectionCommandDeck.tsx`; flagship coverage using EvidenceFrame + real package inclusions | VISUAL REVIEW | pending | landed on `main` | — |
| VIS-006 | ProActive Ecosystem diagram | Antigravity (code on `main`); Claude for visual review | `main` @ `e21dc6e` | VIS-004 visual review | `client/src/components/visual/ProActiveEcosystemDiagram.tsx`; ecosystem vs standalone vs co-managed vs assessments; canonical IT / Office / Business / Enterprise | VISUAL REVIEW | pending | landed on `main` | — |
| VIS-007 | Assessment EvidenceFrame | Antigravity (code on `main`); Claude for copy/classification review | `main` @ `e21dc6e` | VIS-002 visual review | `client/src/components/evidence/AssessmentReportSample.tsx`; classify SANITIZED REAL or EXAMPLE | VISUAL REVIEW | pending | landed on `main` | — |
| VIS-008 | IncidentFlow example module | Antigravity (code on `main`); Claude/Cursor for copy/visual review | `main` @ `87e2858`; mounted `2722dd5` | VIS-002 | `IncidentFlow.tsx` is EXAMPLE-classified. Contains “under 5 minutes” — must never read as live DE performance. | VISUAL REVIEW | pending | landed on `main` | — |
| VIS-009 | Protection Command Deck (6 domains) | Antigravity (code on `main`); Cursor for visual review | `main` @ `e21dc6e` | VIS-005 visual review | `ProtectionCommandDeck.tsx` + `client/src/pages/sections/DigeratiHowWeProtectSection.tsx` | VISUAL REVIEW | pending | landed on `main` | — |
| VIS-010 | Environment plate set (four plates) | Image generation + art direction | TBD | VIS-001, `PHOTOGRAPHY.md` / `IMAGERY.md` | Layer 1 plates; ILLUSTRATIVE; no live Arizona telemetry implication | BACKLOG | required | — | — |
| VIS-011 | Store product-media system (P0) | Claude / Cursor | TBD | VIS-001 + `design/PRODUCT_MEDIA.md` | Elevate `ProductMedia` / vendor-in-front grammar. **Do not restyle Store color lock** | BACKLOG | required | — | — |
| VIS-012 | Photography plan / assets | Human / content | TBD | VIS-001, `PHOTOGRAPHY.md` | Real people; no generated faces | BACKLOG | human review | — | — |
| VIS-013 | Proof system implementation | Claude / Cursor | TBD | VIS-002 | ProofChip usage + proof chapter; no fabricated trust. Audit `2722dd5` chips (`RTO/RPO` SLA language) before treating as approved proof. | BACKLOG | required | — | — |
| VIS-014 | Threat-story template | Claude | TBD | VIS-001, `EDITORIAL_ASSETS.md` | Journal amber stays. LIVE feed dates stay honest | BACKLOG | required | — | — |
| VIS-015 | Editorial / publication templates: DE document system (spec / editorial / brief registers; datasheet, checklist, report families) and the 13 public resource PDFs | Claude Code (issue #366) | branch `claude/elegant-dijkstra-k4z8gc` | Joe direction 2026-10-03 (technical precision backbone; editorial + briefing as registers) | `scripts/de-documents/**`; `client/public/assets/resources/**/*.pdf` (same URLs); evidence `artifacts/visual-qa/resource-pdfs-redesign-2026-10/` | LIVE (2026-10-03) | every page inspected; site 390 / 768 / 1440 + pdf.js; veraPDF PDF/UA-1 13/13; production: all 13 live URLs byte-identical to `main` after a Cloudflare purge of 3 stale edge copies | PR #367 merged `9e3c285`, deployed 05:51 UTC | Follow-ups: the deploy purges changed public files from Cloudflare (PR #387) once Joe adds the `CLOUDFLARE_API_TOKEN` / `CLOUDFLARE_ZONE_ID` secrets; Cloudflare Browser Cache TTL should be "Respect Existing Headers". Store PDFs adopted the system as VIS-018. Since 2026-10-04 the build fails on any word that extracts split. |
| VIS-016 | Final site propagation + QA | All, coordinated | Partial work on `main` @ `2722dd5` + `e21dc6e` | VIS-001–VIS-015 as applicable | Coordinated rollout — not a drive-by HUD pass on 138 pages. **Partial unreviewed mounts already on:** `SolutionsIndex.tsx`, `ProActiveEcosystemPage.tsx`, `BackupDisasterRecovery.tsx`, `GenericServicePage.tsx`, `CyberFacts.tsx`, `TrustCenter.tsx`, `DigeratiHowWeProtectSection.tsx`. Stop further spray until VIS-001 merges and visual review runs. | VISUAL REVIEW | pending | landed on `main` | — |
| VIS-017 | `/quote-wizard` as a one-question-per-screen plan match (RiseGuide-level answering in DE design): paper quiz room with thin chrome, stage-named progress, large tiles that answer on tap, plan shown before email; front doors on the pricing page and in the MegaMenu; three context answers stored on the lead | Claude Code (issue #419) | `claude/beautiful-hopper-1uem0k` | — | `client/src/pages/LeadQuoteWizard.tsx`, `client/src/components/quote/**`, `client/src/lib/quoteMatch.ts`, `shared/quoteContext.ts`, one MegaMenu item, one pricing-page link, the `/api/lead-quote` handler; evidence `artifacts/visual-qa/quote-wizard-quiz/` | LIVE (2026-10-04) | 390 / 768 / 1440 every screen, local and production; `scripts/qa/quote-wizard-quiz-check.mjs` 42/42 per width, axe serious/critical 0 | PR #425 merged `6f8b646`, deployed 00:04 UTC | Joe 2026-10-03: yes to thin chrome and plan before email, merge. |
| VIS-018 | Store client documents on the DE document system: preliminary quote, order confirmation, portal receipt, solution packet (transaction family: brief band → spec body → brief close; IDs DE-ST-QTE / ORD / RCP / SOL) | Claude Code (issue #388) | `claude/store-pdfs-de-system` | VIS-015 system; PR #339 (shared renderer and routes) | `server/pdf/dePdfBrand.ts`, `storeOrderPdf.ts`, `solutionPacketPdf.ts`, `renderHtmlToPdf.ts`, `server/storeQuotePdf.ts`, `shared/deDocumentTokens.ts`; evidence `artifacts/visual-qa/store-pdfs-de-system-2026-10/` | LIVE (2026-10-03) | all four rendered with WeasyPrint and Chromium, every page inspected; production: live solution packet is the new design (tagged, fonts embedded, release `823e4d0`) and its labels extract as whole words after #399 | PR #389 (after #339), fix PR #399 | Joe 2026-10-03: merge #339 and #389; quote "Annual" note and `sales@digerati-experts.com` confirmed. PDF/UA-1 since #450, and since #480 for Chromium 151 orders and receipts too (the `/Strong` role map). CI runs the Store PDF check on every PR: 13 samples; page counts; the close never alone on a last page (#488); content and accessibility checks. A nightly live check covers the solution packet and the 13 resource PDFs. Quote, order and receipt are not fetched live, because that creates real records. |

Owner labels (Claude / Codex / Cursor / Antigravity) are **preferred pairing**, not a race. DE may restore Claude as VIS-001 owner historically; this row records who actually wrote the governance.

The `87e2858` / `2722dd5` / `e21dc6e` ledgers on `main` marked VIS-001–VIS-009 as **LIVE** with “Visual QA Passed.” That is not accepted here: no 390 / 768 / 1440 evidence is attached, governance docs were incomplete when those commits landed, and ProofChip copy may overclaim. Status stays **VISUAL REVIEW**.

---

## How to take a task

1. Fetch latest `origin/main`.
2. Read `design/BRAND.md`, `DESIGN_SYSTEM.md`, `UX_PRINCIPLES.md`, `IMAGERY.md`, and Visual System v2 docs.
3. Confirm this ledger: your ID is assigned to you and is not IN PROGRESS elsewhere.
4. Isolated branch / worktree. Name `cursor/<task>-<suffix>` (or the team’s equivalent). Do not work on another owner’s branch.
5. Set status to IN PROGRESS in this file on your branch (and keep it updated as you PR).
6. Do not implement primitives that belong to another ID.
7. Before PR: concurrency audit (`docs/PR-CONCURRENCY-AUDIT.md`). Do not merge your own PR.

---

## Out of scope / do not collide

| Work | Branch / surface | Rule |
|------|------------------|------|
| DE Desk black + grey + gold (Joe's pick, 2026-10-01; live) and the gold Ask DE launcher (Joe, 2026-10-03; live) | `claude/awesome-bardeen-4pbl2m` · `client/src/components/ZohoASAPWidget.tsx` (stylesheet), `SiteBottomBar.tsx` (the Ask DE chooser and launcher), `client/src/index.css` (phone chrome inset) | Joe-decided; change only on his say. Visual System v2 does not restyle Desk in VIS-001–VIS-016 unless DE adds a ledger row. |
| Blog / Journal colors | `/resources`, `/case-studies` | Locked amber |
| Store colors | `/store` | Locked electric + 14 pills |
| Draft PRs #57, #59, #72 | See quarantine below | Do not merge as-is |
| Premature page HUD (`2722dd5`, `e21dc6e`) | solutions / resources / trust pages listed under VIS-016 | Preserved. Do not revert in VIS-001. Do not extend the spray from this branch. |

---

## PR quarantine

Recorded **2026-08-27** during VIS-001.

| Ref | SHA / note |
|-----|------------|
| `origin/main` at VIS-001 **start** (user check) | `45eafe7e17be56f08faba193814de27f95b2b6e4` — Homepage paper-ink contrast #75 |
| Then | `87e2858a3544cf4d065b33300d5f9e84d8bc631e` — evidence primitives + short v2 note + short ledger |
| Then | `2722dd5c2c0407b69e6e216740d2b4b02dc57f95` — page mounts of those primitives + ledger marked LIVE |
| Then | `e21dc6e` — diagram primitives, command deck, ecosystem diagram, assessment sample + ledger marked LIVE again |
| `origin/main` at this reconcile | `e21dc6e` |
| Overlap with this PR | `docs/SITE-VISUAL-TASKS.md` (merged by hand, not whole-file ours/theirs). Page TSX from `2722dd5` / `e21dc6e` kept as-is. `design/VISUAL_SYSTEM_V2.md` was not touched by those commits. |
| False LIVE | `87e2858` / `2722dd5` / `e21dc6e` ledgers marked VIS-001–VIS-009 **LIVE**. Premature. This PR corrects the ledger. |
| Parallel Desk work | `cursor/de-desk-ask-support-style-c9ac` owns `ZohoASAPWidget.tsx` — not this branch |

### Draft PRs that must not merge as-is

These PRs may contain valuable work. They are **stale** relative to current main. Quarantine until each is individually rebased and audited against current `origin/main`. **Do not close unless DE asks. Do not merge.**

| PR | Title | Head | Base OID when opened | Distance from current main |
|----|-------|------|----------------------|----------------------------|
| [#57](https://github.com/digeratiexperts/digeratiexperts-site/pull/57) | Use Digerati Experts or DE, never standalone Digerati | `cursor/digerati-experts-or-de-23d4` | `54d29c019919f4994a1572c1d1a80cfaa78a202b` | Stale (`54d29c…`); main has moved through #73–#75, `87e2858`, `2722dd5`, and `e21dc6e` |
| [#59](https://github.com/digeratiexperts/digeratiexperts-site/pull/59) | Campaign landing pages, executive briefs, and real datasheet downloads | `cursor/campaign-landing-pages-23d4` | `54d29c019919f4994a1572c1d1a80cfaa78a202b` | Same stale base as #57 |
| [#72](https://github.com/digeratiexperts/digeratiexperts-site/pull/72) | Document canonical Hub vs legacy TechSales freeze | `cursor/repository-authority-23d4` | `f099ace5e749fa24021d690a60f622f7c747bff6` | Stale; main since includes #73–#75, `87e2858`, `2722dd5`, `e21dc6e` |

Blind-merging #57 / #59 / #72 would skip Store, homepage, visual-system, and page-mount history.

---

## Sprints (program map)

See `design/VISUAL_SYSTEM_V2.md` for the full Sprint 0–8 narrative. Short form:

| Sprint | IDs |
|--------|-----|
| 0 Governance | VIS-001 |
| 1 Primitives | VIS-002, VIS-003, VIS-004 |
| 2 Flagship assets | VIS-005–VIS-008 |
| 3 Command deck | VIS-009 |
| 4 Environment plates | VIS-010 |
| 5 Store visual system (P0) | VIS-011 |
| 6 Human proof | VIS-012, VIS-013 |
| 7 Threat storytelling | VIS-014 |
| 8 Publication + propagation | VIS-015, VIS-016 |
