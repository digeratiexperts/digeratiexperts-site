# Paid store order hand-off to the Hub

Status: site client built in this change, **off by default** (`HUB_PAID_ORDER_HANDOFF`). The Hub receiver is already merged (Intelligence Hub #1907), also **off by default** (`SITE_PAID_ORDER_INTAKE_ENABLED`). While Hub intake is off the Hub answers 503 with `Retry-After: 900`, and the site keeps the order queued. Nothing is sent until both flags are on, in the order below, and the money path is approved.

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
- **Upsert key:** the Hub upserts on `order.number` plus `order.status` (the site sends `paid`). An identical body for the same number, status and `order.id` is answered 200 with no change. A changed body for that same key updates the order, bumps its revision, flags it for review (`reviewRequired: true`) and is also answered 200. A different `order.id` for an existing number is 409 `order_number_conflict`. The same `order.id` under a different number is 409 `order_id_conflict`. The site freezes the body at queue time, so a changed body is not expected from a retry.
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

These match the Hub receiver (Intelligence Hub PR 1907, `docs/architecture/SITE-PAID-ORDER-INTAKE.md`).

| Status | Body | Meaning | Site action |
| --- | --- | --- | --- |
| `201` | `{ "ok": true, "duplicate": false, "hubOrderId": "ord_<id>", "status": "received" \| "needs_review", "reviewRequired": boolean }` | Order stored and its ticket opened. | Delivered. Store `hubOrderId` on the outbox row. If `reviewRequired` is true, log an internal alert. |
| `200` | same shape, `duplicate: true` | An identical body: no change. A changed body: the order was updated, its revision bumped, and it is flagged for review (`reviewRequired` is true). | Delivered, same as 201. |
| `400` | `{ "ok": false, "code": "invalid_body", "error": "...", "issues"?: [...] }` | Not JSON, or the shape is wrong (including a mix of unknown keys and other errors). `unknown_fields` is used only when every problem is an unknown key. | Failed, needs a person. Alert. |
| `400` | `{ "ok": false, "code": "idempotency_mismatch" }` | `Idempotency-Key` is missing or is not `order.id`. | Failed, needs a person. Alert. |
| `401` | `{ "ok": false, "code": "bad_signature" \| "stale_timestamp" \| "missing_headers" }` | Signature, timestamp or headers wrong. | Retry with backoff. Usually a secret or clock problem. |
| `403` | `{ "ok": false, "code": "forbidden" }` | Authenticated but not allowed. | Retry with backoff. |
| `404`, `405` | | Endpoint not deployed yet. | Retry with backoff. |
| `409` | `{ "ok": false, "code": "order_number_conflict" }` | Same order number with a different `order.id`. Nothing is written. | Failed, needs a person. Alert. |
| `409` | `{ "ok": false, "code": "order_id_conflict" }` | Same `order.id` already stored under a different number. Nothing is written. | Failed, needs a person. Alert. |
| `413` | | Body too large (Hub limit is 512 KiB). | Failed, needs a person. Alert. |
| `422` | `{ "ok": false, "code": "unknown_fields", "issues": [...] }` | Every problem is a key the contract does not have. Issue paths and codes only, never the values. | Failed, needs a person. Alert. |
| `422` | `{ "ok": false, "code": "ship_to_required" }` | A line is `ship` or `drop_ship` and `shipTo` is null. | Failed, needs a person. Alert. |
| `408`, `425`, `429` | optional `Retry-After` seconds | Slow down. | Retry, honoring `Retry-After` (up to 1 hour). |
| `500` | `{ "ok": false, "code": "store_failed" }` | Nothing was committed. | Retry with backoff. |
| `503` | `{ "ok": false, "code": "intake_disabled" \| "integration_not_configured" }` | Hub flag off, or no secret. `Retry-After: 900`. | Retry, honoring `Retry-After` (15 minutes when the header is 900). |

A 2xx is only sent after the order, its lines, its acknowledgements and the ticket are committed in one transaction, so a lost response can be retried safely. Arithmetic mismatches and an unmatched account are stored and flagged (`reviewRequired: true`); they are not rejected.

## 4. Site behavior

- **Outbox:** table `paid_order_hub_outbox` (migrations `0028`, `0029`), one row per order keyed by `order_id`. The row is written in the fulfillment step that takes the order out of `paid`. If the write fails, the claim is released and the reconciler tries again; a paid order is never dropped. A successful delivery stores `hubOrderId` (`ord_<id>`) on the row.
- **Statuses:** `held` (hand-off off), `pending`, `delivering`, `delivered`, `failed`.
- **Retry:** a worker runs every 15 seconds. After each failure the next attempt waits 30 s, 2 min, 5 min, 15 min, 1 h, 4 h, then 12 h (plus up to 10% jitter), for at most 20 attempts, unless the Hub sent `Retry-After` (honored up to 1 hour; 503 while intake is off sends 900 seconds). A stale `delivering` lease (10 minutes) goes back to `pending`.
- **Flag off (default):** the order is written as `held` and an internal alert is logged (`paid_order_handoff.alert`, kind `handoff_held`); a reminder repeats hourly while orders are held or failed. Nothing is sent, and nothing goes to Zoho. Turning `HUB_PAID_ORDER_HANDOFF` on releases held orders to the Hub.
- **Order status:** after the hand-off is recorded the order moves to `processing` with a note `hubHandoff:<held|pending|delivering|delivered|failed>`. The hand-off never marks an order `completed`: the Hub owns fulfillment. If a fulfillment step throws, the order returns to `paid` for the reconciler and an alert (`fulfillment_error`) is logged.
- **Alerts:** `held`, `payload_invalid` (the order cannot satisfy the contract, for example no buyer email; recorded as `failed`), `stuck` (3 failed attempts), `failed` (permanent error or attempts used up), and `review_required` when a 2xx body has `reviewRequired: true`. They go to the server log with the event name `paid_order_handoff.alert`. Staff also see the counts under `services.paidOrderHandoff` on `/api/health`.
- **Staging review:** a review instance (`DE_STAGING_REVIEW=1`) never sends; orders stay queued.

## 5. Hub receiver (Intelligence Hub #1907, merged, flag off)

The endpoint, signature check, storage, upsert and ticket are already on the Hub master (Intelligence Hub #1907), behind `SITE_PAID_ORDER_INTAKE_ENABLED` (off unless set to `1`). The secret is `WEBSITE_TO_HUB_SECRET`; no new secret. A stack-provision request is not opened yet, and acknowledgement ids are stored with the order but not yet written into the Hub agreement ledger.

## 6. Flag order

Both flags stay off until this site change is merged and the owner approves the money path. Then turn them on in this order, not the reverse:

1. Merge and deploy this site change with `HUB_PAID_ORDER_HANDOFF` left off. Paid orders are written to the outbox as `held` and are not sent. Hub #1907 is already on the Hub master with intake off.
2. On the Hub, set `SITE_PAID_ORDER_INTAKE_ENABLED=1`. The signed endpoint then accepts orders. If this step is skipped, a later site send gets 503 and retries every 15 minutes.
3. On the site, set `HUB_PAID_ORDER_HANDOFF=on`. Held orders are released and new paid orders are sent.

Do not turn the site flag on before the Hub flag. A review instance (`DE_STAGING_REVIEW=1`) never sends, even when the site flag is on. Turning either flag on is a live environment change and needs the owner's yes.
