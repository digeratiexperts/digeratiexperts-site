# Hub availability, cost and fulfillment (site contract)

The store reads a normalized feed from the Intelligence Hub. The site never
calls a distributor. The public store never names Pax8, Ingram Micro, TD SYNNEX,
D&H, Sherweb, Griffin IT or ClimbCS. The Hub chooses which of those sources
fills an item (stock at the best cost, with fallback). This document is the
contract the site implements and is waiting on the Hub to publish.

Everything here is behind `STORE_HUB_AVAILABILITY` (server) and
`VITE_STORE_HUB_AVAILABILITY` (browser build). Both default off. While they are
off, the new routes answer 404 and the new UI is not rendered.

The site does not invent stock, a lead time, a cost or a shipment. If the Hub
is unreachable, the buyer sees no availability claim and the order page shows
no extra fulfillment block.

## Flags

| Name | Default | Effect |
|---|---|---|
| `STORE_HUB_AVAILABILITY` | off | Opens the site API routes and allows the server to call the Hub. Set to `on`, `true`, `yes` or `1`. |
| `VITE_STORE_HUB_AVAILABILITY` | off | Shows the buyer availability line, the order-status fulfillment block, and the staff warehouse panel. Build-time. |

Turn the server flag on in staging before the browser flag, so the routes exist
before the UI calls them.

## Assumed Hub endpoints

These paths are what the site calls today, signed the same way as
`GET /api/integrations/v1/public-catalog` (website-to-Hub, `WEBSITE_TO_HUB_SECRET`).
If the Hub publishes the same bodies under different paths, the site adapters
in `server/integrations/techSalesClient.ts` are the one place to retarget.

| Method and path | Who | Body |
|---|---|---|
| `GET /api/integrations/v1/public-availability` | Public catalog / buyer pages | Version 1 public feed (no cost, quantity or supplier). |
| `GET /api/integrations/v1/staff-availability` | Staff Digital Warehouse | Version 1 staff feed (may include unit cost and on-hand quantity). |
| `GET /api/integrations/v1/orders/:orderId/fulfillment` | Order status page and staff lookup | Version 1 fulfillment record. `:orderId` is the site store order id, the same id the paid-order handoff sends. |

## Public availability body

```json
{
  "version": 1,
  "publishedAt": "2026-12-07T16:00:00.000Z",
  "items": [
    {
      "code": "HUB-ITEM-CODE",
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
- `buyerState` is one of `in_stock`, `ships_in_days`, `quote_only`.
- `shipsInDays` is required when `buyerState` is `ships_in_days`: a whole number
  from 1 to 365. A missing or impossible value drops that item, rather than
  inventing a number.
- `payableOnline` is true only when the field is exactly boolean `true`.
- Cost, quantity and any supplier or distributor field are ignored on this
  endpoint. Do not send them here.

Buyer-facing copy the site will show, and only these phrases:

- `in_stock` → "In stock"
- `ships_in_days` + 1 → "Ships in 1 day"
- `ships_in_days` + N → "Ships in N days"
- `quote_only` → "Available by quote"
- no row, or a feed the site cannot trust → nothing is shown

The public site route `GET /api/store/availability` returns those items plus a
`buyerLabel` computed from the rules above. It never includes unit cost,
on-hand quantity or a supplier name.

## Staff availability body

Same as the public body, with two optional fields on each item:

| Field | Meaning |
|---|---|
| `unitCostCents` | Whole non-negative integer. The Hub's unit cost in cents after it has chosen a source. Staff warehouse only. |
| `quantityOnHand` | Whole non-negative integer. Optional. Never shown to buyers. |

Do not include a supplier or distributor name. Staff can see payable status,
the same buyer label, Hub cost and on-hand quantity.

## Fulfillment body

```json
{
  "version": 1,
  "orderId": "site-or-hub-order-id",
  "state": "shipped",
  "updatedAt": "2026-12-07T18:00:00.000Z",
  "buyerMessage": "Your order is on the way.",
  "estimatedDeliveryDate": "2026-12-12",
  "shipments": [
    { "carrier": "UPS", "trackingNumber": "1Z…", "shippedAt": "2026-12-07T18:00:00.000Z" }
  ]
}
```

`state` must be one of: `awaiting_payment`, `accepted`, `sourcing`,
`processing`, `shipped`, `delayed`, `fulfilled`, `cancelled`.

Site labels for those states: "Waiting for payment", "Order accepted", "We're
getting this ready", "Processing", "Shipped", "There's a delay", "Delivered",
"Cancelled".

`buyerMessage` is optional plain language, already safe to show a buyer. The
site will not append a supplier name. A shipment without both `carrier` and
`trackingNumber` is dropped. Supplier, cost and routing fields are ignored.

The Hub may echo its own order id in `orderId`. The site still accepts the
record when it looked the order up by the store order id.

## Site routes (all 404 while the server flag is off)

| Route | Access |
|---|---|
| `GET /api/store/availability` | Public, no-store. Buyer-safe items only. |
| `GET /api/store/availability/:siteSku` | Public, one item or `item: null`. |
| `GET /api/store/orders/:id/fulfillment` | Same proof as `GET /api/store/orders/:id` (confirmation token, owning account, or admin). |
| `GET /api/internal/warehouse/availability` | Warehouse staff. Includes cost and on-hand quantity when the Hub sent them. Anonymous callers get a generic 404. |
| `GET /api/internal/warehouse/orders/:id/fulfillment` | Warehouse staff. |

## Caching

The site caches a successful availability read for one minute in process
memory. It does not fall back to a saved snapshot. A missed or failed Hub read
means no stock or lead-time claim, not yesterday's "in stock".

Fulfillment is not cached on the site.

## What still has to land on the Hub

- The three endpoints above, behind the Hub's own flags until they are ready.
- Connectors and routing across the seven sources, so each published item
  already reflects the chosen source's stock, lead time and cost.
- `payableOnline` kept in sync with the catalog payable flag.
- `siteSkus` (or, once the catalog map is merged, stable Hub `code` values the
  site already maps).

If a path or field name has to change, tell the site before flipping the flags.
