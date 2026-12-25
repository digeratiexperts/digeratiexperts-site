# Store rail: contrast fixes within the Joe-decided Store palette

- Date: 2026-12-24
- Repo: digeratiexperts-site
- Branch: claude/store-rail-contrast
- Scope: three color values on `/store`: the "Live Estimate" label and the mobile "Your Build" label (#9b7b2b and #8f6d1e to #806424), the light switch's off track (#d5cdc2 to #938a7e) and the dark switch's off track (0.22 to 0.4 white).
- Why: measured against WCAG AA after an outside review of `/store` (Joe, 2026-12-24). "Live Estimate" was 3.64:1 and the off switch 1.57:1 against its card.
- Authority: Store colors are Joe-decided (`.cursor/rules/blog-store-color-lock.mdc`). Kept in its own PR; ships only on Joe's yes.
- Status: draft PR. No deploy.
