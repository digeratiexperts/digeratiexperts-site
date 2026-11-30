# Public store country eligibility

| Field | Record |
| --- | --- |
| Date and owner | 2026-11-30, ChatGPT/Codex |
| Scope | New quotes and orders through the public Store v1 endpoints in site PR #1020 |
| Base | `feat/de-store` at `8e8931bfb1c5364c3397cee5f886c25a8c23e204` |
| Review branch | `relay/1020-us-checkout-territory`, stacked on #1020 |
| Authority | [Territory decision](https://github.com/digeratiexperts/Intelligence-Hub/pull/1696) and [site coordination](https://github.com/digeratiexperts/digeratiexperts-site/pull/1020#issuecomment-7277874868) |

The quote and checkout handlers require an explicit US country on billing, shipping and each supplied service address. A missing or malformed destination returns 400. A foreign destination returns 409 before the Hub tax request or payment capture. An omitted service address still uses billing. The state list continues to use the existing administrator settings.

The focused checkout, route, state-list and catalog suites passed all 31 tests. The HTTP cases covered every destination, a US order, and a signed refund for a historical foreign order. The repository TypeScript check passed. The tests used local fixtures. The store remains off by default and this follow-up awaits the owner of #1020 for integration.
