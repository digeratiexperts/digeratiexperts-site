# Store step 01: industry Change link, add-on notes, GCC High wording, fewer repeated labels

- Date: 2026-12-24
- Repo: digeratiexperts-site
- Branch: claude/store-step-one-polish
- Scope: `/store` Guided Build step 01 and the rail. Industry shown with a Change link on step 01 and in the rail; New Hire Kit marked "Suggested" when the onboarding goal is picked (never added by itself); MDR add-on says it is monthly and priced after review when on; "Microsoft GCC High" reads "GCC High" in public copy; the stage's repeated "0X / 05" badge and the rail's second "Estimate" pill removed; step 01 headline follows the first chosen goal.
- Why: outside review of `/store` pasted by Joe on 2026-12-24.
- Overlap: open draft #1109 also edits `StoreApp.tsx`; its hunks do not touch these lines. Draft #1110 (rail estimate lines) touches different lines of the rail.
- Validation: unit test for the headline; typecheck, tests and build in CI.
- Status: draft PR, waiting on Joe's review. No deploy.
