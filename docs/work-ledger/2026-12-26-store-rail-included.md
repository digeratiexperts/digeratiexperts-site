# Store rail: what's included bar and one big price

- Date: 2026-12-26
- Repo: digeratiexperts-site
- Branch: claude/store-rail-included
- Scope: `/store` rail. New "What's included" card: the selected plan's protections with Included tags, an "N of M DE protections" bar, and the items higher plans add (built only from the plan highlights in `storeAppModel`). Monthly total shown larger, with "About $X per user / mo est." under it.
- Why: Joe asked (2026-12-26) to apply the clean layout of a reference store he sent to DE's store, in DE's own brand and with true facts only.
- Overlap: open draft #1109 also edits `StoreApp.tsx` (other hunks).
- Validation: unit tests for the included list and per-user price; typecheck and store tests pass locally. No browser in the cloud workspace, so no screenshots.
- Status: draft PR, waiting on Joe's review. No deploy.
