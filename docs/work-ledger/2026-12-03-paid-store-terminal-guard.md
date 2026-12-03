# Paid Store terminal-order guard

- **Date (UTC):** 2026-12-03
- **Who:** Codex for Joe
- **Repo:** digeratiexperts-site
- **Owns:** `codex/688-paid-terminal-guard-20261203`, based on `d4c2dc25c8e12941ffa8f8c67adc212157ba1a24`. Payment decision, conditional paid-state write predicate, and focused tests. [Relay claim](https://github.com/digeratiexperts/Intelligence-Hub/issues/886#issuecomment-7395152983).
- **Did / state:** A cancelled or refunded order is rejected by the payment decision and excluded from the conditional update, including a concurrent state change after the initial read. Already-paid replay and legacy null-status behavior are preserved. The existing webhook acknowledgment and review logging stay in place. [Baseline finding](https://github.com/digeratiexperts/Intelligence-Hub/issues/1882#issuecomment-7391776239).
- **Status:** Draft branch. Existing [site #688](https://github.com/digeratiexperts/digeratiexperts-site/issues/688) retains the webhook/outbox and fulfillment-recovery work. The paid pilot still needs the durable handoff, reconciliation for late payments against closed orders, and one-task recovery after downstream failure. Use the existing reviewer assignment and record its dispatcher job ID plus exact candidate SHA before validation on `DESKTOP-O52DFPD`. No live payment, migration, deployment, or acceptance run.

Focused checks passed against the pinned source and lockfile versions: ten Vitest unit cases and one disposable SQL fixture covering a cancellation/refund after the initial read. The fixture also verified that an awaiting-payment or legacy null-status order still transitions and that a paid order remains unchanged. Independent source review confirmed the existing webhook exits before queueing or fulfillment when the decision rejects or the conditional update changes no row.
