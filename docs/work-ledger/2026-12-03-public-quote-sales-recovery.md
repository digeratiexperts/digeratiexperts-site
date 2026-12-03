# Public quote Sales handoff recovery

- Parent: digeratiexperts/Intelligence-Hub#1882
- Site queue: #1066
- Owner: Codex / ChatGPT
- Branch: `codex/1066-public-quote-sales-recovery-20261203`
- Base: `d4c2dc25c8e12941ffa8f8c67adc212157ba1a24`
- Stage: draft source candidate; desktop validation pending

## Scope

A submitted public solution request now records an explicit durable Sales-handoff intent. The Hub outbox uses the request UUID as its stable event identity and ignores duplicate inserts. The normal request path tries the handoff immediately. The existing minute/boot recovery worker scans only marked submitted rows whose handoff is still pending and queues the internal outbox directly.

Recovery does not re-emit `LEAD_CREATED` and does not call acknowledgement, fallback or admin notification mail. Legacy submitted rows without the new intent marker are not backfilled.

## Focused verification

- Four dependency-injected recovery tests pass in the low-cost local harness.
- A repository integration test covers five concurrent attempts against one stable event ID.
- Independent design and test-plan reviews completed before publication.
- Full repository CI, authorized Sales destination receipt and signed-in acceptance remain pending on `DESKTOP-O52DFPD` at the exact published SHA.

## Boundaries

No customer mail, live payment, Hub dispatch, production flag, migration, merge or deployment. Existing paid Store #688, Portal quote authorization and preserved recovery branches remain untouched.
