# Store rail: every estimate line, then a monthly total

- Date: 2026-12-24
- Repo: digeratiexperts-site
- Branch: claude/store-estimate-breakdown
- Scope: `/store` live-estimate rail. `buildEstimateBreakdown` and `minimumCoversUsers` in `client/src/lib/storeAppModel.ts` list seats, the monthly minimum (with how many users it covers), each add-on and kit as Included or priced after review; the rail shows them and an "Estimated monthly total" row with a count of items priced after review.
- Why: an outside review of `/store` (pasted by Joe, 2026-12-24) found that at 10 users the estimate jumped from $2,450 to $5,400 with no reason, that the user stepper changed nothing below 23 users, and that a turned-on MDR add-on or kit showed no line or price.
- Prices: unchanged. $245/user and the $5,400 minimum come from `client/src/data/pricing.ts` as before.
- Overlap: open draft #1109 also edits `StoreApp.tsx` (interview first view); its hunks do not touch the rail.
- Validation: unit tests added in `storeAppModel.test.ts`; typecheck, tests and build run in CI on the PR.
- Status: draft PR, waiting on Joe's review. No deploy.
