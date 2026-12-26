# Store: compare table, what happens next, and questions

- Date: 2026-12-26
- Repo: digeratiexperts-site
- Branch: claude/store-answers
- Scope: `/store` step 03 gets "How a ProActive plan compares" (DE ProActive vs pay-per-call IT, 4 structural rows). Step 05 gets "What happens after you send it" (4 steps) and a "Questions" list of 5 open-and-close cards with a link to the MSA. Copy lives in `client/src/lib/storeAnswers.ts`; every line restates the plan highlights, the rail's estimates-only note or MSA v2026-10 sections 5.4, 6.2, 6.5 and 6.10.
- Why: Joe asked (2026-12-26) to apply the clean layout of a reference store he sent to DE's store, with true facts only.
- Overlap: open draft #1109 also edits `StoreApp.tsx` (other hunks).
- Validation: copy tests (no banned Store words, no response-time promises); typecheck and store tests pass locally. No screenshots (no browser in the cloud workspace).
- Status: draft PR, waiting on Joe's review. No deploy.
