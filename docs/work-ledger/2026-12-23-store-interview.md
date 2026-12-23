# Store: one-question-at-a-time interview as the first view of /store (2026-12-23)
Owner: Claude. Branch: claude/project-thread-2sevu3.
Scope: client/src/pages/store/StoreInterview.tsx, storeInterview.ts, storeInterview.css, storeInterview.test.ts (new); client/src/pages/store/StoreApp.tsx (opens the interview first); shared/storeStateBlocklist.ts (browser-safe default argument).
Authority: Joe's message of 2026-12-23 asking for a sleek, Typeform-style, one-question-at-a-time interview with helper animations. Mode: Exploration, converged directly on Joe's standing "decide all your questions".

Implemented: Dex asks 11 short questions (goals, industry, people, locations, GCC High, plan, MDR add-on when not included, name, company, email, phone), then a review screen that sends the same quote request as Step 05. Typing question, staggered answers, idle hints, OK pop, keyboard (Enter, letters, numbers, arrows), swipe on phones, live estimate pill, progress bar. The five-step builder stays reachable ("Fine-tune every detail"); Services and Kits & Gear stay reachable ("Just browse").
Fixed on the way: isBlockedStoreState read `process.env` as a default argument, which throws in the browser.
Checks: tsc clean; vitest for the store files passes; full vitest has 5 failing files that also fail on main (legalCopy 24/7 lines in existing store files, events, portal audits). Rendered at 390, 768, 1440 with Playwright; no console errors.
Not changed: pricing, plan rules, quote payload, Services, Kits & Gear, the five-step builder's content, the /store-v3 review copy.
Next: Joe reviews the draft PR; merge and deploy are his steps.
