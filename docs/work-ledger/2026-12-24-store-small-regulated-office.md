# Store: regulated teams under 15 people start on ProActive Office

- Date: 2026-12-24
- Repo: digeratiexperts-site
- Branch: claude/store-small-regulated-office
- Decision: Joe, 2026-12-24, "Yes to everything here" to the question whether regulated teams under 15 people should go to Office ($2,400 minimum) instead of Business.
- Scope: `recommendedPlanFor` in `client/src/lib/storeAppModel.ts` now picks Business from 15 users (Enterprise from 40 users or 3 sites, as before). Teams under 15 that are regulated or pick the compliance goal start on Office, and the rail says "Compliance reporting starts at ProActive Business." Prices unchanged.
- Open for Joe: the pricing page's coverage map (`ProActiveCoverageMap.tsx`) still says regulated (HIPAA, PCI-DSS, GLBA) needs Business at minimum.
- Validation: tsc clean; store model tests pass; related folders pass except the legal-copy 24/7 check, which fails on main with the same hits.
- Status: draft PR, waiting on Joe. No deploy.
