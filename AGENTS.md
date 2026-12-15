# Agent workflow (Digerati Experts)

## AI engineering governance — mandatory

Authoritative multi-agent policy: **`docs/AI-ENGINEERING-GOVERNANCE.md`**. GitHub-visible active issues + open PRs are the authoritative concurrency locks; **`.ai/ACTIVE_WORK.yaml`** is a mirror only. Required procedure: **`docs/ACTIVE-WORK-COORDINATION.md`**. This policy is mandatory for Claude Code, Cursor, Antigravity/Gemini, ChatGPT-assisted repository work, and other agents.

**Agent Relay (Joe, 2026-11-05).** Claude, OpenCode and ChatGPT share ownership of **relay tasks**: issues labelled `relay` in this repo or Intelligence-Hub. The issue is the live lock and handoff: claim with a `RELAY CLAIM` comment, post `RELAY PULSE` while working, end with `RELAY HANDOFF` so the next agent continues from your last pushed SHA. A lease idle for 3 hours expires and anyone may take over. Protocol: Intelligence-Hub `docs/AGENT-RELAY.md` ([issue #886](https://github.com/digeratiexperts/Intelligence-Hub/issues/886)). Board: [open relay tasks](https://github.com/search?q=org%3Adigeratiexperts+label%3Arelay+is%3Aopen&type=issues). The YAML mirror and ledger row are still written, with the issue link; the relay issue counts as the GitHub-visible lock in the order below.

Default authority: Joe is final product/release authority; Claude Code is the default lead website implementation/integration agent; Cursor and Antigravity/Gemini are specialist/review agents unless Joe explicitly reassigns the role for a specific task. There is only one website integration authority at a time.

Every agent must use an isolated branch/worktree, check open active GitHub issues + all current open PRs + relevant remote branches before editing, then inspect the YAML mirror. Reconcile against current `origin/main` before merge, and treat `MERGED` and `LIVE` as separate states. Specialist agents do not independently merge/deploy website work by default.

For visual work, rendered quality is an acceptance gate separate from code correctness. Inspect the actual UI in context before changing it and verify at 390 / 768 / 1440.

Authoritative policy: **`.cursorrules`** (sections 0-42, including section 9A Visual System v2), read through the tier model in **`design/DESIGN-AUTHORITY.md`**. Always-applied pointers: `.cursor/rules/00-follow-cursorrules.mdc`, `.cursor/rules/de-ecosystem.mdc`, `.cursor/rules/agent-governance.mdc`, `.cursor/rules/account-lifecycle.mdc`.

## Design authority — tiers and modes

`design/DESIGN-AUTHORITY.md` decides how much weight every design rule carries. **Tier 0** (security, truth, accessibility, responsive operability, performance, business/data correctness, functional preservation, engineering governance) and **Tier 1** (brand identity as meaning) hold in every task. **Tier 2** (the current palette, type stack, field ladder, archetypes, primitives, HUD/imagery/motion recipes) is the mandatory default in **Maintenance Mode** and a challengeable starting point in **Exploration Mode**. **Tier 3** (approved/rejected notes, asset inventories, old handoffs, ledgers) is evidence, never authority. Every UI task states its mode. Exploration Mode is entered when Joe asks to redesign, rethink, reimagine, modernize, explore, propose concepts, make it materially better or make it feel different; it requires materially distinct concepts before convergence, keeps Tier 0/1 intact, flags any challenge to a Joe-decided item, and hands integration back to the Product Preservation Law once Joe picks.

## Account Lifecycle Status — internal only

`docs/ACCOUNT-LIFECYCLE-STATUS.md` (mirror; authority is Hub `.agents/memory/account-lifecycle-status-source-of-truth.md`) defines the 13 canonical account lifecycle values. The field is **governed everywhere and displayed nowhere client-facing**: never on the public website or in client-visible portal UI, client-delivered artifacts, or client-scoped API responses — but still fully enforced server-side for authorization, entitlement, gating, automation, and internal/admin UI. Omit it at the serialization boundary; hiding it in the UI is not compliance. Always-applied rule: `.cursor/rules/account-lifecycle.mdc`. Note the naming collision: `/portal/admin/lifecycle` is the **JumpCloud employee identity** lifecycle, a different domain.

Design OS (Tier 2 execution layer, does not replace `.cursorrules`): in Maintenance Mode start with **`design/UI-STYLE-RULES.md`** (current theme/surface/archetype/layout reference), then `.cursor/rules/ui-ux.mdc`, `brand.mdc`, `frontend.mdc`, `visual-system-v2.mdc` + `design/DESIGN_SYSTEM.md` + `design/VISUAL_SYSTEM_V2.md`. In Exploration Mode read the same files as evidence of what exists, not as the boundary. Never judge UI from source code alone. Blog/Journal and Store colors are a Joe-decided Tier 2 direction: `.cursor/rules/blog-store-color-lock.mdc` (Maintenance: keep; Exploration: may propose, Joe ships).

Task ledger: `docs/SITE-VISUAL-TASKS.md` (Tier 3 for design decisions; its ownership rows still coordinate work). Do not start a visual task marked IN PROGRESS by another owner. In Maintenance Mode do not invent HUD/evidence primitives ad hoc.

## Repository authority — check this before starting work

- This repository, `digeratiexperts/digeratiexperts-site`, is the **canonical public website repository**.
- Website work branches from and opens PRs back to this repository's current `main`.
- `Replit-Site` references are historical and must not redirect new website work.
- `digeratiexperts/Intelligence-Hub` is the canonical internal Intelligence Hub / Tech Sales application repository.
- `digeratiexperts/TechSales` is legacy/reference-only by default; do not start new work there or archive/delete it without an explicit migration decision.
- Full authority matrix: `docs/REPOSITORY-AUTHORITY.md`.
- Website source-of-truth details: `docs/SOURCE-OF-TRUTH.md`.
- Ecosystem rule (always apply): `.cursor/rules/de-ecosystem.mdc`. This website is a GitHub-owned **content/application projection**. Intelligence Hub is the **operational control plane**.
- Canonical identity/location/network rule: Intelligence Hub `docs/de-canonical/08_DE_IDENTITY_LOCATION_NETWORK_STANDARD.md` is authoritative. This repo projects it through `shared/canonicalIdentityLocationNetwork.ts`; DE Tech Tool projects it through `windows/CANONICAL-IDENTITY-LOCATION-NETWORK.md` + `DE.Naming` in the private repo `digeratiexperts/de-tech-tool`. Do not invent a different username suffix, privilege-account class, hostname/location code, VLAN convention, or client CIDR rule in website/Store/Portal/Tech Tool code.
- Ecosystem **scoreboard** is Hub Issue [#122](https://github.com/digeratiexperts/Intelligence-Hub/issues/122) (charter `docs/DE-ECOSYSTEM-CHARTER.md`, ratified PR #123 / `5354a8b`). Do **not** copy ECO-001–030 into this repo. Do **not** call the ecosystem finished until #122’s completion gate passes.

If an old Cursor task, chat, PR description, screenshot, or migration note conflicts with current GitHub state and the authority files above, treat the old instruction as stale and re-check before acting.

## Who owns what right now (check before editing)

Other agent sessions work this repo at the same time. Before editing, check:

1. **All open PRs** (drafts included) and their changed files — the authoritative lock (`docs/ACTIVE-WORK-COORDINATION.md`). An open PR owns its files until it merges or closes.
2. **Intelligence Hub [`docs/OPEN-ITEMS-FOR-DE.md`](https://github.com/digeratiexperts/Intelligence-Hub/blob/master/docs/OPEN-ITEMS-FOR-DE.md)** — every pending DE decision, secret and manual step, the thread/PR each blocks, and the "Not for agents to touch" PR list. Read it before asking Joe anything. (Added by Hub PR #397; until that merges, read it on that PR.)
3. Open `[ACTIVE]` GitHub issues (owners of local-only work; see "Open PRs and owners" in `docs/ACTIVE-WORK-COORDINATION.md`), then `.ai/ACTIVE_WORK.yaml` as a mirror.

Never push to, rebase, close, merge or approve another session's branch or PR. **Exception (Joe, 2026-10-15):** the lead integrator (`docs/AI-ENGINEERING-GOVERNANCE.md`) may update, fix and merge another session's PR when acting on Joe's instruction. It updates branches with merge commits only (never a rebase or force-push), reviews the change itself before merging, and quotes Joe's instruction in the merge commit. It merges only after CI, the security checks and the concurrency audit (`docs/PR-CONCURRENCY-AUDIT.md`) pass, and only within approvals Joe has already given. Every other agent keeps the no-merge rule. This exception covers the website only. Intelligence Hub merges do not need per-merge approval: bots merge a Hub PR when CI is green and the PR is MERGEABLE, with no admin bypass, a `pg_dump` backup first, and a squash with `--match-head-commit` (Hub `AGENTS.md` and `docs/RELEASE-GOVERNANCE.md`). A merge never counts as a production deploy or as LIVE.

DE backlog round 2026-10-10 (Claude Code cloud sessions tagged `de-backlog-20261010`): **T1, T2, T7** work in this repo; **T3, T4, T5, T6, T9** in Intelligence-Hub (T5 owns Hub `docs/CURRENT-STATE.md`); **T8** in `de-platform`; **T10** owns the agent docs (`AGENTS.md`, `docs/ACTIVE-WORK-COORDINATION.md`, PR template) in all three. Listed as other sessions' PRs, do not touch: Intelligence-Hub #346, #347, #351, #359, #361 and this repo's #505 (all six were already merged or closed on 2026-10-10).

**Cursor runs locally only** (Joseph, 2026-12-08). Local Cursor on DEZorin is in use; never use Cursor cloud or background agents. `.cursorrules` and `.cursor/rules/*` remain the design/policy text every agent reads.

## Zoho APIs (cross-project rule)

The website's own Zoho rules are in "Zoho tokens: rules for every agent" in this file and in `docs/ZOHO-OAUTH-INVENTORY.md`. The DE-wide standard behind them, shared with the Intelligence Hub and de-platform, is Intelligence Hub [`docs/ZOHO-OAUTH-STANDARD.md`](https://github.com/digeratiexperts/Intelligence-Hub/blob/master/docs/ZOHO-OAUTH-STANDARD.md). Each project keeps its own Connect client and grant, and never shares or reuses another project's clients.

## Company naming

Customer-facing company naming is **Digerati Experts** or **DE**, never standalone **Digerati** as the company label. See `.cursor/rules/digerati-naming.mdc`.

## DE SITE-WIDE VISUAL COMPLETION DIRECTIVE

You are working in a multi-agent repository. Other agents may be modifying the site concurrently.

**Before working:**

1. Fetch the latest `origin/main`.
2. Read `docs/AI-ENGINEERING-GOVERNANCE.md` and `docs/ACTIVE-WORK-COORDINATION.md`; inspect open ACTIVE/P0/IN PROGRESS GitHub issues, all current open PRs, and relevant remote branches; then inspect `.ai/ACTIVE_WORK.yaml` as a mirror.
3. Read `design/DESIGN-AUTHORITY.md` and state the task mode (Maintenance or Exploration). Then read `design/BRAND.md`, `DESIGN_SYSTEM.md`, `UX_PRINCIPLES.md`, `IMAGERY.md`, and the Visual System v2 documents — as the mandatory system in Maintenance Mode, as evidence of the current system in Exploration Mode.
4. Read `docs/SITE-VISUAL-TASKS.md`.
5. Confirm your task has one assigned owner and is not already IN PROGRESS elsewhere.
6. Work on an isolated branch/worktree.

**Current foundation (Tier 2):** graphite `#050312`, warm paper `#F7F5F2`, magenta `#D3126A`, restrained violet illumination, Space Grotesk / Inter / Oxanium, Store electric blue remains Store-specific (Joe-decided). In Maintenance Mode use it as-is. In Exploration Mode a concept may propose a different implementation of the Tier 1 identity and must say what it changed and why; the identity itself (premium, cybersecurity-first, precise, trustworthy; never cyberpunk, hacker, generic SaaS) does not move.

**Visual philosophy (Tier 0 truth rules, Tier 2 evidence order):** Prefer real artifact → real data → real person → diagram → sanitized UI → illustrative scenario → editorial photography → environment plate → icon. Use technical HUD chrome only to communicate precision, metadata, state, or structure. Do not turn DE into a cyberpunk terminal. Classify operational visuals as LIVE / SANITIZED REAL / EXAMPLE / ILLUSTRATIVE. Never fabricate clients, testimonials, metrics, incident-response times, security events, telemetry, compliance claims, partnerships, or product behavior. Build reusable primitives before duplicating patterns across pages.

**During implementation:** inspect → architect → implement → render → screenshot → critique → refine. Verify at 390 / 768 / 1440.

**Before PR:** Fetch origin/main again. Identify every commit that landed on main since your branch began. Compare overlapping files and active-agent claims. Preserve newer unrelated work. Never resolve conflicts by blindly taking a whole-file "ours" or "theirs." Run typecheck/tests/build. Include the concurrency report and visual evidence in the PR. **Do not merge your own PR unless Joe has explicitly authorized an exception under the governance law.**

A task is not finished until reviewed, merged, production-verified, and marked LIVE in the shared task ledger/coordination state.

## Closed loop (UI work)

0. **Visual audit first** — read `.cursor/skills/visual-audit/SKILL.md` (and premium-saas-ui / responsive-review / image-art-direction as needed) before changing UI.
1. **Inspect** — existing components, tokens, routes, content (preserve → elevate → consolidate).
2. **Implement** — Maintenance: reuse before inventing. Exploration: diverge into materially distinct concepts first, built as reusable primitives, isolated from production paths until Joe picks. In both: no content or functionality destruction without DE approval.
3. **Browser verify** — Playwright/browser tooling; desktop + tablet + mobile as required (390 / 768 / 1440 minimum).
4. **Critique** — separate UI/UX pass against `.cursorrules` Tier 0/1, the mode's Tier 2 expectations, and `design/approved|rejected` as evidence.
5. **Repair** — fix issues found; re-verify.
6. **Report done** — only after verification + critique + fixes (completion report per sections 40-41).

## Role separation (same agent, distinct passes)

| Pass | Focus |
|------|--------|
| UI director | Hierarchy, brand, conversion, anti-patterns |
| FE engineer | Correct reuse, tokens, a11y, performance |
| QA critic | Rendered result vs rules; routes; regressions |
| Repair | Fix critique findings; re-verify |

## Hosts

- Site: `https://digeratiexperts.com`
- Portal login: `https://portal.digeratiexperts.com/portal/login` (never `//login`)

## Zoho tokens: rules for every agent (mandatory)

The website's Zoho CRM, Desk, Books and Payments run on **one Zoho Connect grant** (`ZOHO_CONNECT_CLIENT_ID`, a Server-based client), approved by Joe on 2026-10-10. Read **`docs/ZOHO-OAUTH-INVENTORY.md` → "Rules for every agent and person"** before any Zoho work. The short version:

- **Never generate grant codes** on the Connect client or on the legacy Self Clients, and never reuse the website's clients in the Hub, scripts or MCP servers. Zoho keeps 20 refresh tokens per client, and the 21st revokes a live one.
- **All Zoho calls go through `server/zoho/oauth`.** No direct `/oauth/v2/token` calls, no per-request tokens, no hardcoded Zoho hosts, and health checks never request a token.
- **`degraded` means do nothing**: it is throttling or an outage and recovers by itself. **`needs_reconnect` means Joe clicks `https://digeratiexperts.com/api/zoho/connect`.** Agents never ask for or paste grant codes, tokens or secrets; env var names only.

## Next steps (out of scope here)

- Figma MCP + Code Connect
- Storybook / Chromatic if needed later

## Project skills (all agents)

Reusable skill packs live in `.claude/skills/<name>/SKILL.md` (Claude Code discovers them there) and are mirrored by relative symlinks under `.agents/skills/<name>/` for tools that follow the agentskills convention (Codex / ChatGPT, Cursor, Gemini). Read the skill's `SKILL.md` before doing that kind of task; each carries an `UPSTREAM.md` with provenance, local deviations and its external-service boundary. Do not fork a second copy of a skill into another directory; edit the one under `.claude/skills/` and the mirror follows.

| Skill | Use for | Spends money? |
|---|---|---|
| `scrollcraft` | Scroll-driven experience builds under `scrollcraft/builds/<name>/` | Only if `scripts/kie.mjs` is run |
| `nano-banana-images` | Nano Banana 2 images via kie.ai from a JSON prompt file (Python) | Yes, per image |
| `recraft-icons` | On-brand SVG icons via Recraft, cleaned to `currentColor` glyphs for IconWell, for concepts Lucide lacks (Node) | Yes, per image (`--dry-run` and `clean` are free) |
| `excalidraw-visuals` | Hand-drawn-style PNG diagrams via kie.ai (Node) | Yes, per image |
| `excalidraw-diagram` | Editable `.excalidraw` files, no API | No |
| `frontend-design` | Distinctive frontend code. Maintenance Mode: Tier 2 current system applies on `client/`. Exploration Mode: only Tier 0/1 apply, on `client/` too (`design/DESIGN-AUTHORITY.md`) | No |
| `premium-web-design` | Joe's premium/Apple-discipline masterclass rules for concept passes (bento, poster hero, one dark stage, objects-in-cards, 3 motion speeds) + the capture/axe/evidence pipeline and quality gate | Only via kie.ai workflows it references |
| `video-to-website` | FFmpeg frames + GSAP/Lenis scroll page from a video | No |
| `web-design-rules` | Standalone page / reference-match builds with `scripts/serve.mjs` + `scripts/screenshot.mjs`; same mode rule as `frontend-design` | No |
| `skill-builder` | Create or audit a skill | No |
| `wat-framework` | Workflows / Agents / Tools pattern for automation projects | Depends on tools built |
| `trigger-dev`, `trigger-ref` | Trigger.dev automations (in a dedicated Trigger.dev project, never deployed via this repo's CI) | Trigger.dev usage |
| `msp-ai-kit` | MSP/MSSP operating prompts and instruction packs from `kit.config.json` (ChatGPT, Custom GPT, Claude, Cursor, Copilot); optional clone of external MSP kits into `artifacts/msp-ai-kit/vendor/`. The DE Tech Tool that used to sit under its `windows/` is now the private repo `digeratiexperts/de-tech-tool` | No |

Key handling: `KIE_AI_API_KEY` (`KIE_API_KEY` is accepted as an alias) and `RECRAFT_API_KEY` (paid plan only) come from the environment or the gitignored `.env`; `.env.example` is the template. Never commit, print or paste a key. Generated images are ILLUSTRATIVE candidates under `artifacts/kie-ai/` until they pass `design/IMAGERY.md` review.

## Content and webmaster tooling (all agents)

**`docs/CONTENT-TOOLING-PLAN.md`** is Joe's adopted decision (2026-10-04) on which outside tools DE uses for work general assistants can't do well on their own (vector icons, video, voice, live SEO data) and for webmaster-grade finishing (Lighthouse, axe, image optimization, JSON-LD), across the Website, Store, Client Portal and Intelligence Hub. Read it before reaching for an outside generator, builder or SEO tool; do not adopt a tool from its "Not using" list without Joe. Wired in this repo: Chrome DevTools MCP (`.mcp.json`, `.cursor/mcp.json`; Codex and Gemini setup in the plan), `npm run smoke:a11y` in CI, and `vite-imagetools` in `vite.config.ts`.

<!-- >>> DE token-discipline (managed; edit in DE\Governance\repo-kit) >>> -->
## Storage provisioning: manual and automatic are separate policies (DE standard, 2026-11-04)

Moving files to OneDrive, SharePoint, Google Drive, Zoho WorkDrive or any other store has two policies, and they stay separate, always. A person's manual move is that person's action. An automatic provision or backup is DE's action, so DE owns it if controlled data (ITAR / export-controlled, CUI, PHI, credentials) lands where it is not allowed or not safe. Automatic paths are deny-by-default, classify before copy, fail closed, and are audited apart from manual moves. Never share one flag, list or helper between the two. The full policy lives in the Intelligence Hub repo: `docs/STORAGE-PROVISIONING-POLICY.md`. Say in your PR whether a path is manual or automatic.

## Token discipline (DE operating standard)

Execution rules for every agent in this repo (Claude / Claude Code, Cursor, ChatGPT / Codex). Company-wide AI spend and routing policy is NOT here; it lived in `C:\Users\Joe\DE\Governance\AI-STACK.md` on the retired Windows desktop, which is no longer on the machine. These rules never override this repo's own instructions above, Completion Program lane ownership, or stop gates.

**Session**
- One slice = one fresh agent session. Don't let unrelated slices pile into one long conversation.
- Start from the latest handoff (the DE handoff format, formerly `C:\Users\Joe\DE\Governance\AI-HANDOFF-STANDARD.md` on the retired Windows desktop), not from old chat history.

**Declare the slice before significant coding** (a few lines): objective · files likely involved · acceptance criteria · verification/test commands · known boundaries.

**Reading**
- Search first (symbols, routes, functions, tests, docs, references). Open only files the slice needs; read ranges of large files.
- No recursive reading of the whole repo without a specific reason.
- Don't reopen unchanged files unless verifying a later modification.
- Don't open generated output, `node_modules`, media, or evidence/screenshot folders unless the slice is about them. Lockfiles, migrations, schemas and config ARE readable when the slice needs them.

**Two-failure stop rule**
After two materially failed attempts at the same issue: STOP. No speculative patch cycling. Write a checkpoint with: observed behavior · each attempt and why it failed · evidence (logs/errors) · suspected root cause · exact next investigation. Escalate per lane.

**Model economics**
- Economy/fast models: inventory, repetitive edits, routine refactors, doc formatting, simple test updates, lint cleanup, search/classification.
- Premium/deep models: architecture, security-sensitive changes, identity/auth, billing/payment, data migrations, hard debugging, cross-repo contracts, final review of high-risk work.
- Don't use expensive reasoning just because it's available.

**Verification**
Run targeted tests while iterating; run the full suite once before the checkpoint. Trim tool output to what matters (failures, tails).

**Handoff**
End every session with the DE handoff block. Record limit hits, model used, and any manual rescue under USAGE SIGNALS so the monthly scorecard stays accurate.
<!-- <<< DE token-discipline (managed) <<< -->

## DE To-Do list (all agents, all threads)

Joe keeps one to-do list for everything he has to do himself, across every project and every AI: **DE To-Do**, https://claude.ai/artifact/M6oQTxMoZZzCeMX795ti8B (private to Joe).

When Joe says "add to to-do list", "put it on my to-do", "add that to my list" or the like, he means this list, never a file in a repo, a code TODO or a task tool inside the session.

- **Claude (Claude Code, claude.ai, Cowork):** write it yourself with the `ArtifactData` tool: `action: "set"`, `url` as above, `collection: "tasks"`, a new short kebab-case `doc_id`, and this document:
  `{title, group, area, notes, from, done: false, createdAt: <epoch ms>, order: <epoch ms>, doneAt: null}`
  - `title`: the action, in Joe's words where possible (one line, starts with a verb).
  - `group`: one of `DE Deploy`, `Intelligence Hub`, `Website`, `Business & sales`, `Other`.
  - `area`: optional short tag (for example `Admin PC`, `Hardware tests`).
  - `notes`: optional detail: paths, PR numbers, links. Never secrets, keys or client credentials.
  - `from`: where it came from, for example `Claude Code · Intelligence-Hub` or `claude.ai`.
  - `steps`: what Joe clicks to get it done, shown as a tickable checklist when he opens the task: `[{text, done: false}]`, 3–8 plain imperative steps taken from the repo docs or issue (exact commands, env var names, paths; never secret values).
  - `links`: `[{label, url, kind}]`, `kind` one of `github`, `doc`, `console`, `vendor`, `site`. Only URLs you have checked: issues/PRs you read, repo files that exist, the live page, the vendor console.
  - `statusHint`: optional one line when the task may already be done or is blocked, for example "#592 merged; only the tech levels are left".
  Every new task gets `steps` and `links`; a task Joe cannot act on from the card alone is not finished.
  List the collection first (`action: "list"`) and skip anything already on it. To tick something off, `update` it with `done: true, doneAt: <epoch ms>` and the `if_version` you read. Then tell Joe in one line what you added.
- **Codex / ChatGPT / Cursor / any agent that can't reach claude.ai artifacts:** you can't write to the list. Say so, and end your reply with a block Joe can paste into a Claude session, headed `Add to to-do list:`, one line per task as `group | title | notes`.
- Only add what Joe asked for, or jobs your own handoff says only Joe can do. Don't add your own follow-up work.
