# Hub availability, cost and fulfillment (site contract)

The store reads a normalized feed from the Intelligence Hub. The site never
calls a distributor. The public store never names Pax8, Ingram Micro, TD SYNNEX,
D&H, Sherweb, Griffin IT or ClimbCS. The Hub chooses which of those sources
fills an item (stock at the best cost, with fallback). This document matches
the built Hub contract in the Hub's `docs/architecture/DISTRIBUTOR-FEED.md`
(Hub draft PRs #1927 and #1928).

Everything here is behind `STORE_HUB_AVAILABILITY` (server) and
`VITE_STORE_HUB_AVAILABILITY` (browser build). Both default off. While they are
off, the new routes answer 404 and the new UI is not rendered.

The site does not invent stock, a lead time, a cost, a payable flag or a
shipment. If the Hub feed is off (HTTP 404) or cannot be reached, a product
page falls back to "Available by quote" with `payableOnline` false. That is not
an error page, and it is not a payable checkout. If the Hub has no fulfillment
record for an order, the order page simply omits the extra fulfillment block.

## Flags

| Name | Default | Effect |
|---|---|---|
| `STORE_HUB_AVAILABILITY` | off | Opens the site API routes and allows the server to call the Hub. Set to `on`, `true`, `yes` or `1`. |
| `VITE_STORE_HUB_AVAILABILITY` | off | Shows the buyer availability line, the order-status fulfillment block, and the staff warehouse panel. Build-time. |

The Hub's own gate is `DISTRIBUTOR_FEED_ENABLED=1`. Until that is exactly `1`,
all three Hub GETs answer 404, even before the signature is checked. Leave both
site flags off until the Hub feed is on in staging and Joseph approves turning
them on.

Turn the server flag on in staging before the browser flag, so the routes exist
before the UI calls them.

## Hub endpoints

All three are signed website-to-Hub GETs, the same HMAC scheme as
`GET /api/integrations/v1/public-catalog` (`WEBSITE_TO_HUB_SECRET`, headers
`X-DE-Event-ID`, `X-DE-Timestamp`, `X-DE-Source: website`, `X-DE-Signature`).
The staff feed and fulfillment refuse an unsigned bearer call (401), so the
site always sends the HMAC headers. It never uses a staff bearer token for
these three paths.

Responses carry `Cache-Control: no-store`. The site does not cache the feed in
process memory or in the browser query client.

A missing or bad signature is 401. A Hub without `WEBSITE_TO_HUB_SECRET`
answers 503. The site treats those as an unavailable feed (quote_only fallback
on product pages; no fulfillment block on an order), not as an error page.

| Method and path | Who | Body |
|---|---|---|
| `GET /api/integrations/v1/public-availability` | Public catalog / buyer pages | Version 1 public feed (no cost, quantity or supplier). |
| `GET /api/integrations/v1/staff-availability` | Staff Digital Warehouse | Version 1 staff feed (may include unit cost and on-hand quantity). |
| `GET /api/integrations/v1/orders/:orderId/fulfillment` | Order status page and staff lookup | Version 1 fulfillment record, or 404 when the Hub does not have the order. `:orderId` is the site store order id, the same id the paid-order handoff sends. |

## Public availability body

```json
{
  "version": 1,
  "publishedAt": "2026-12-07T16:00:00.000Z",
  "items": [
    {
      "code": "DE-LAP-001",
      "siteSkus": ["DE-HW-EXAMPLE"],
      "payableOnline": true,
      "buyerState": "in_stock",
      "shipsInDays": null
    }
  ]
}
```

Rules the site enforces when parsing:

- `version` must be `1`. Any other value is ignored and the feed is treated as missing.
- `code` is the Hub item code (the same `code` the catalog uses).
- `siteSkus` is optional. When present, it is how this branch matches workshop
  product keys before the catalog SKU map on the other store draft is merged.
- `buyerState` is one of `in_stock`, `ships_in_days`, `quote_only`. An unknown
  value falls back to `quote_only` so the item is kept without a stock or lead-time claim.
- `shipsInDays` is a whole number from 1 to 365 only when `buyerState` is
  `ships_in_days`. Otherwise it is `null`. A missing or impossible lead time
  also falls back to `quote_only`.
- `payableOnline` is taken only from the Hub, and only when the field is
  exactly boolean `true`. The site never flips that flag. The Hub sets it true
  only when the item is active, matched to a distributor, in stock, priced, and
  has a tax code.
- Cost, quantity and any supplier or distributor field are ignored on this
  endpoint. Do not send them here.

Buyer-facing copy the site will show, and only these phrases:

- `in_stock` → "In stock"
- `ships_in_days` + 1 → "Ships in 1 day"
- `ships_in_days` + N → "Ships in N days"
- `quote_only` → "Available by quote"
- feed unavailable (Hub 404 or unreachable) → "Available by quote", with
  `payableOnline` false
- a live feed that simply has no row for that SKU → nothing is shown

The public site route `GET /api/store/availability` returns those items plus a
`buyerLabel` computed from the rules above. It never includes unit cost,
on-hand quantity or a supplier name.

## Staff availability body

Same as the public body, with two optional fields on each item:

| Field | Meaning |
|---|---|
| `unitCostCents` | Whole non-negative integer. The best current cost in cents across sources with stock (what the router would pay first). Staff warehouse only. |
| `quantityOnHand` | Whole non-negative integer. Combined counted stock. The Hub leaves this out for subscriptions, which sources do not count. Never shown to buyers. |

Still no source id, source name or source count. Staff can see payable status,
the same buyer label, Hub cost and on-hand quantity when those were sent.

## Fulfillment body

```json
{
  "version": 1,
  "orderId": "site-store-order-id",
  "state": "processing",
  "updatedAt": "2026-12-07T18:00:00.000Z",
  "buyerMessage": "Part of your order is taking longer than expected. We'll be in touch with an update.",
  "shipments": [
    { "carrier": "UPS", "trackingNumber": "1Z…", "shippedAt": "2026-12-07T18:00:00.000Z" }
  ]
}
```

States the Hub sends today: `accepted`, `sourcing`, `processing`, `shipped`,
`delayed` (with the neutral `buyerMessage` above), `fulfilled`. The Hub does
not send `awaiting_payment` (it only sees paid orders) or `cancelled`
(cancellation is not modelled yet), and it does not send
`estimatedDeliveryDate`. The site still accepts those reserved fields if they
appear later. An unknown state falls back to `processing` so the record is
kept without claiming shipped, delivered or cancelled.

Site labels for those states: "Waiting for payment", "Order accepted", "We're
getting this ready", "Processing", "Shipped", "There's a delay", "Delivered",
"Cancelled".

`orderId` echoes the site store order id. `buyerMessage` is optional plain
language, already safe to show a buyer. The site will not append a supplier
name. `shipments` only lists lines with both a carrier and a tracking number.
`shippedAt` is an ISO timestamp when present. A shipment without both
`carrier` and `trackingNumber` is dropped. Supplier, cost and routing fields
are ignored.

A Hub 404 for an unknown order is not an error page: the site returns no
fulfillment block.

## Blocked states

CA, NY, MA and HI are not served. The site should refuse them before payment.
The Hub also refuses to queue a paid order that ships or bills there, and
returns `state_not_served`. The approved buyer notice, used in both places, is:

> We don't sell or ship to California, New York, Massachusetts, or Hawaii.

## Site routes (all 404 while the server flag is off)

| Route | Access |
|---|---|
| `GET /api/store/availability` | Public, `Cache-Control: no-store`. Buyer-safe items only. |
| `GET /api/store/availability/:siteSku` | Public, one item, or a quote_only fallback when the Hub feed is unavailable. |
| `GET /api/store/orders/:id/fulfillment` | Same proof as `GET /api/store/orders/:id` (confirmation token, owning account, or admin). |
| `GET /api/internal/warehouse/availability` | Warehouse staff. Includes cost and on-hand quantity when the Hub sent them. Anonymous callers get a generic 404. |
| `GET /api/internal/warehouse/orders/:id/fulfillment` | Warehouse staff. |

## Caching

None. The Hub and the site both send `Cache-Control: no-store`. A missed or
failed Hub read does not fall back to a saved snapshot.

## What still has to land before the flags go on

- The Hub feed and queue flags on in staging, after Joseph approves the Hub
  migration and pastes sandbox credentials for the chosen distributors.
- Joseph's separate yes to turn `STORE_HUB_AVAILABILITY` and
  `VITE_STORE_HUB_AVAILABILITY` on in staging, then live.
- `siteSkus` (or, once the catalog map is merged, stable Hub `code` values the
  site already maps).

