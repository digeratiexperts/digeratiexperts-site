# Paid store order hand-off to the Hub

Status: site client built, **off by default** (`HUB_PAID_ORDER_HANDOFF`). The Hub endpoint is proposed here and does not exist yet. Nothing is sent until the Hub endpoint is deployed and the money path is approved.

Contract name: `de.site.paid-order/v1`. Machine-readable files: [`hub-paid-order/paid-order.schema.json`](hub-paid-order/paid-order.schema.json) (generated from `server/integrations/hubPaidOrderContract.ts`; a test fails if they drift) and [`hub-paid-order/paid-order.example.json`](hub-paid-order/paid-order.example.json) (fake data).

## 1. What this replaces

When a store payment is confirmed, `server/services/orderFulfillment.ts` used to open a Zoho Desk ticket and record a Zoho Books invoice and payment. Zoho One is cancelled, so both are gone. The paid-order path now does one thing: write the order to a durable outbox (`paid_order_hub_outbox`) and send it, signed, to the Hub. The Hub owns fulfillment from there (ticket, stack request, kit, entitlements, books).

### Zoho touchpoints in the paid-order path

Removed by this change (after payment):

| Where | What it did |
| --- | --- |
| `server/services/orderFulfillment.ts` `createFulfillmentDeskTicket` | Looked up the buyer in Zoho Desk (`zohoDeskService.getContactByEmail`) and created a ticket (`zohoDeskService.createTicket`), gated on `zohoClient.isDeskConfigured()`. |
| `server/services/orderFulfillment.ts` `recordInBooks` -> `server/services/zohoBooksInvoice.ts` | Created a Books customer and invoice and recorded the payment. On whenever Books was connected; `ZOHO_BOOKS_RECORD_PAID_ORDERS=false` turned it off. Also read `ZOHO_BOOKS_DEPOSIT_ACCOUNT_ID`. |

Still Zoho, deliberately left alone (not part of this change):

| Where | What it does | Why left |
| --- | --- | --- |
| `server/secureStoreCheckout.ts` (`POST /api/store/checkout/zoho`), `server/zohoPayments.ts`, `ZOHO_PAYMENTS_*`, `ZOHO_CHECKOUT_KEY` | Creates the hosted Zoho Payments session. | Checkout payment is out of scope. The processor is a separate decision. |
| `server/index.ts` `POST /api/webhooks/zoho-payments`, `server/zohoPaymentWebhook.ts` | Verifies the processor webhook and moves the order to `paid`. Columns `zoho_payment_id`, `zoho_payment_session_id`; payment method `zoho`. | Same. The hand-off reads the payment id as the opaque `payment.reference`. |
| `server/services/salesTax.ts` -> `server/services/zohoBooksTax.ts` (`ZOHO_BOOKS_ORGANIZATION_ID`, `_TAX_CONTACT_ID`, `_SERVICE_ITEM_ID`, `_TAX_ITEMS`) | Drafts and deletes a Books estimate to read the sales tax before payment. | Happens at checkout, before payment. Moves to the Hub tax engine with the checkout change. |
| `server/services/notificationService.ts` `sendOrderConfirmation` (`ZEPTOMAIL_API_TOKEN`) | Buyer confirmation email. | Email transport moves to the SES path separately. It does not block the order. |
| `server/pdf/storeOrderPdf.ts` | Prints the label "Zoho Payments" on the order document. | Wording follows the processor decision. |
| `server/zoho/oauth/scopes.ts` | Books scopes for invoices and payments stay in the grant list. | Retired with the grant. No code uses them now. |

Not Zoho, unchanged: `server/integrations/enqueueStoreOrder.ts` still queues `store.order_created` for the Hub through the DE-Sync outbox, once when the order is created and once when it is paid. That is an upsert on order number, best effort, and is not the fulfillment record. The paid-order request below is.

## 2. Request

```
POST {TECHSALES_HUB_URL origin}/api/integrations/site/orders/paid
Content-Type: application/json
Idempotency-Key: <order.id>
X-DE-Timestamp: <ISO 8601 UTC, e.g. 2026-01-15T17:05:12.345Z>
X-DE-Signature: <lowercase hex HMAC-SHA256>
```

- **Secret:** `WEBSITE_TO_HUB_SECRET`, the existing website-to-Hub secret. No legacy fallback.
- **Signature:** `hex(HMAC_SHA256(secret, X-DE-Timestamp + "." + rawBody))`, where `rawBody` is the exact bytes of the request body. Verify against the raw bytes, not a re-serialized object. Compare in constant time.
- **Replay window:** reject when `X-DE-Timestamp` is more than 5 minutes from the Hub's clock, in either direction. The site signs again with a fresh timestamp on every attempt; the body does not change between attempts.
- **Idempotency-Key:** equals `order.id` inside the body. The header is not covered by the signature, so the Hub must check that it equals `order.id` in the signed body and answer 400 if not.
- **Upsert key:** the Hub upserts on `order.number` plus `order.status` (the site sends `paid`). `order.number` is unique per site order. The same number and status again is an update of the same Hub order, never a second order. A different `order.id` for an existing number is a conflict (409).
- **Reference implementation:** `signPaidOrderRequest` and `verifyPaidOrderRequest` in `server/integrations/hubPaidOrderContract.ts`.

### Body

All keys are always present; absent values are `null`. Money is integer US cents. Nothing here is card data: `payment.reference` is the processor's opaque id, and a bare 13-19 digit value is refused by the schema.

| Field | Type | Notes |
| --- | --- | --- |
| `contract` | `"de.site.paid-order/v1"` | |
| `queuedAt` | ISO 8601 | When the site queued the request. Fixed, so retries are byte-identical. |
| `order.id` | string | Site order id. Equals `Idempotency-Key`. |
| `order.number` | string | Site order number, for example `ORD-XXXX-XXXX`. |
| `order.status` | `"paid"` | |
| `order.createdAt`, `order.paidAt` | ISO 8601 | |
| `order.currency` | `"USD"` | |
| `order.payment.processor` | string, `^[a-z0-9_]{2,40}$` | For example `zoho_payments` today. |
| `order.payment.reference` | string or null | Processor payment id. No card data. |
| `lineItems[]` | 1 to 200 | |
| `lineItems[].sku`, `.name` | string | The Hub's catalog is authoritative for the SKU. |
| `lineItems[].quantity` | integer, 1 to 100000 | |
| `lineItems[].unitPriceCents`, `.lineTotalCents` | integer | |
| `lineItems[].pricingType` | string | The store's own type: `one_time`, `monthly`, `yearly`, `per_user`, and so on. |
| `lineItems[].billing` | `"one_time"` or `"recurring"` | `recurring` for `monthly` and `yearly`. |
| `lineItems[].interval` | `"month"`, `"year"` or null | Set when `billing` is `recurring`. |
| `lineItems[].fulfillment` | `"none"`, `"ship"` or `"drop_ship"` | |
| `totals.subtotalCents`, `.taxCents`, `.totalCents` | integer | The Hub should check `subtotal + tax = total` and the line sum, and flag a mismatch for review instead of rejecting a paid order. |
| `company.name` | string or null | |
| `company.portalClientId` | string or null | The site's portal company id. |
| `company.hubAccountId` | digits string or null | The Hub account id when the site knows it. An unknown id should be flagged and matched by contact and company, not used to reject a paid order. |
| `contact.name` | string or null | |
| `contact.email` | email | Required. |
| `billTo` | address or null | |
| `shipTo` | address or null | Required when any line is `ship` or `drop_ship`. |
| `selection.path`, `selection.kit` | string or null | The guided-store path and kit the buyer chose, when there was one. |
| `acknowledgements[]` | 0 to 50 | Newest record per agreement and scope, signed on or before `order.paidAt`. |
| `acknowledgements[].id` | string | The site's agreement record id. |
| `acknowledgements[].agreementKey`, `.agreementVersion`, `.scope` | string | |
| `acknowledgements[].signedAt` | ISO 8601 | |
| `acknowledgements[].documentSha256` | 64 hex chars or null | Hash of the exact document shown. |

Address: `name`, `company`, `line1`, `line2`, `city`, `state` (2 capital letters), `postalCode` (`12345` or `12345-6789`), `country` (`"US"`), `phone`.

The store does not yet record a ship-to address, a selected path or a kit on the order, so the site sends `shipTo: null` and `selection` with null fields until the checkout change that captures them. Today's checkout also refuses physical and recurring lines, so real orders are one-time and `fulfillment: "none"`. The contract carries both so the Hub does not have to change when that opens up.

### Example

See [`hub-paid-order/paid-order.example.json`](hub-paid-order/paid-order.example.json): a one-time service, a recurring monthly line and a drop-ship device, with fake names, ids and addresses.

## 3. Responses

| Status | Body | Meaning | Site action |
| --- | --- | --- | --- |
| `201` | `{ "ok": true, "duplicate": false, "hubOrderId": "...", "status": "..." }` | Order created. | Delivered. |
| `200` | `{ "ok": true, "duplicate": true, "hubOrderId": "...", "status": "..." }` | Already applied (same number and status, same `order.id`). | Delivered. |
| `400` | `{ "ok": false, "code": "invalid_body" \| "idempotency_mismatch", "error": "..." }` | Not JSON, fails the schema, or `Idempotency-Key` differs from `order.id`. | Failed, needs a person. Alert. |
| `401` | `{ "ok": false, "code": "bad_signature" \| "stale_timestamp" \| "missing_headers" }` | Signature, timestamp or headers wrong. | Retry with backoff. Usually a secret or clock problem. |
| `403` | `{ "ok": false, "code": "forbidden" }` | Authenticated but not allowed. | Retry with backoff. |
| `404`, `405` | | Endpoint not deployed yet. | Retry with backoff. |
| `409` | `{ "ok": false, "code": "order_number_conflict" }` | Same order number with a different `order.id`. | Failed, needs a person. Alert. |
| `413`, `422` | `{ "ok": false, "code": "...", "error": "..." }` | Too large, or well-formed but breaks a business rule. | Failed, needs a person. Alert. |
| `408`, `425`, `429` | optional `Retry-After` seconds | Slow down. | Retry, honoring `Retry-After` (up to 1 hour). |
| `5xx` (including `503 Integration not configured`) | | Hub problem. | Retry with backoff. |

The Hub should make the whole upsert atomic and answer `200` for a repeat, so a lost response never leaves an order half-applied. Never answer `2xx` before the order and its ticket or provision request are stored.

## 4. Site behavior

- **Outbox:** table `paid_order_hub_outbox` (migration `0028`), one row per order keyed by `order_id`. The row is written in the fulfillment step that takes the order out of `paid`. If the write fails, the claim is released and the reconciler tries again; a paid order is never dropped.
- **Statuses:** `held` (hand-off off), `pending`, `delivering`, `delivered`, `failed`.
- **Retry:** a worker runs every 15 seconds. After each failure the next attempt waits 30 s, 2 min, 5 min, 15 min, 1 h, 4 h, then 12 h (plus up to 10% jitter), for at most 20 attempts. A stale `delivering` lease (10 minutes) goes back to `pending`.
- **Flag off (default):** the order is written as `held` and an internal alert is logged (`paid_order_handoff.alert`, kind `handoff_held`); a reminder repeats hourly while orders are held or failed. Nothing is sent, and nothing goes to Zoho. Turning `HUB_PAID_ORDER_HANDOFF` on releases held orders to the Hub.
- **Order status:** after the hand-off is recorded the order moves to `processing` with a note `hubHandoff:<held|pending|delivering|delivered|failed>`. The hand-off never marks an order `completed`: the Hub owns fulfillment. If a fulfillment step throws, the order returns to `paid` for the reconciler and an alert (`fulfillment_error`) is logged.
- **Alerts:** `held`, `payload_invalid` (the order cannot satisfy the contract, for example no buyer email; recorded as `failed`), `stuck` (3 failed attempts), `failed` (permanent error or attempts used up). They go to the server log with the event name `paid_order_handoff.alert`. Staff also see the counts under `services.paidOrderHandoff` on `/api/health`.
- **Staging review:** a review instance (`DE_STAGING_REVIEW=1`) never sends; orders stay queued.

## 5. What the Hub needs to build

1. `POST /api/integrations/site/orders/paid` with the verification above, kept off (503) until the money path is approved.
2. An upsert on `(order.number, order.status)` with the 201/200/4xx behavior above.
3. From the stored order: a native Hub ticket (`tickets`) and/or a stack-provision request for the account, using `company.hubAccountId` when it is set and matching by contact and company when it is not; record `acknowledgements[].id` against the agreement ledger.
4. Share the `WEBSITE_TO_HUB_SECRET` value the site already uses; no new secret.