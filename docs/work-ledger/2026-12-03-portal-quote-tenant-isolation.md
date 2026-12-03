# Portal quote tenant isolation

Codex owns this slice of [Intelligence-Hub #1882](https://github.com/digeratiexperts/Intelligence-Hub/issues/1882#issuecomment-7389426798). Site base is `d4c2dc25c8e12941ffa8f8c67adc212157ba1a24`.

The signed-in Store quote detail and PDF allow the requester, members of the recorded company, and admins. Portal orders lists quotes for the requester or recorded company. Contact email is correspondence data on both paths. The owner columns can both become null when their referenced records are deleted, so a quote without either ID requires admin recovery instead of email-based authorization. Public quote submissions and the paid Store handoff are outside this change.

## Focused checks

- Nine Vitest cases passed with the lockfile's Vitest version. Coverage includes the requester, same-company users, admins, and denial of contact-only access for quotes with either ownership ID, both IDs, or neither.
- Six synthetic account cases passed using the Portal list's Drizzle conditions against disposable SQL data. TypeScript transpilation and the work-register check passed.

## Acceptance gate

Use the existing Portal reviewer assignment through the desktop queue and confirm its job ID and candidate SHA. On an authorized staging revision, verify orders-list visibility and detail/PDF access for both synthetic companies, including reload and supported same-browser account switching. Confirm a quote without ownership IDs remains available for admin recovery and no quote is written or reassigned by a denied read. Full CI requires `DESKTOP-O52DFPD` and a receipt linking the runner to the exact tested SHA. Staging acceptance and deployment are open.
