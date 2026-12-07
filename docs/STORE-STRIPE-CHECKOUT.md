# Store checkout through Stripe (test mode)

Status: built behind flags, off by default. No live keys. No change to the Stripe account is made by this code beyond test-mode customers and checkout sessions when test keys are set.

The Intelligence Hub is the single source for what can be sold online, at what price, under which tax code, and what shipping and state fees apply. The site prices nothing on its own for this flow.

> **Warning — CA/NY/MA/HI blocklist is empty and off.** Store Terms of Sale §1.6 excludes California, New York, Massachusetts, and Hawaii. `DE_STORE_STATE_BLOCKLIST_ENABLED` is off and `DE_STORE_STATE_BLOCKLIST` is empty (the Hub list is in the same state). **Checkout cannot be enabled while that list is empty or off** — even if `STORE_STRIPE_CHECKOUT` is turned on, the API stays closed (`STORE_STATE_BLOCKLIST_REQUIRED`). Filling the list and turning the flag on is a reviewed change; this document does not do it, and no live environment is changed here.

## Flow

1. The buyer's cart (product id, SKU, quantity; never prices) is saved by the store or the guide in `de.store.cart.v1` (`client/src/lib/storeCart.ts`).
2. `/store/pay` asks for the billing address (and a delivery address when the cart has hardware) and calls `POST /api/store/checkout/stripe/quote`. The server:
   - reads the Hub public catalog (v2) fresh, or a saved copy no older than `STORE_CATALOG_MAX_AGE_MINUTES`; with neither, online payment is paused (`CATALOG_UNAVAILABLE`) and the buyer is sent to a quote;
   - maps each site SKU to its Hub `code` (see below) and charges online only when the Hub marks that item `payableOnline`; anything else goes to a quote (`NOT_PAYABLE_ONLINE`);
   - uses the Hub unit price, unless the client has a negotiated price on file, which stands;
   - for hardware, asks the Hub for a shipping quote (see below) before anything is charged;
   - asks Stripe Tax for the tax, passing each item's Hub `taxCode`.
3. The buyer picks bank (ACH) or card. Bank is recommended from `STORE_ACH_RECOMMENDED_FROM_CENTS` up. The buyer opens and accepts each store document (unchecked boxes) and presses **I agree and place order**.
4. `POST /api/store/checkout/stripe` re-quotes on the server, checks the acceptances against the current approved versions, creates the order (`store_orders`, `awaiting_payment`, payment method `stripe`), records the acceptances server-side (time, IP, user agent from the request), creates a test-mode customer and a hosted Checkout Session with automatic tax, and returns the Stripe URL. Stripe idempotency keys are derived from the order id.
5. Only a signed webhook (`POST /api/webhooks/stripe`, `Stripe-Signature`, 5-minute tolerance) marks the order paid, and only if the session id, currency, subtotal, shipping, total and a `pi_` PaymentIntent id all match the order. A bank payment stays unpaid until `checkout.session.async_payment_succeeded`. Event ids are stored so a redelivery does nothing twice. Live-mode events are ignored.
6. Paid orders go through the paid-order outbox to the Hub (`de.site.paid-order/v1`, `POST /api/integrations/site/orders/paid`) with:
   - processor `stripe` and the PaymentIntent id (`pi_...`) as the payment reference, never the Checkout Session id;
   - one acknowledgement, scope `order`, for every store document the buyer accepted: terms of sale and returns on every order, plus the limited warranty and the preinstalled-software notice when the order has hardware;
   - for hardware, the delivery address as `shipTo`, and every line, including shipping and each fee line, as `fulfillment: "ship"`;
   - the guide selection.

   A Stripe order is never sent, and is marked failed with an alert, when the reference is not a `pi_` id, there are no order-scope acknowledgements, a required document is missing, or something ships with no delivery address. The Hub flags such orders for review rather than rejecting them, so the site stops them first.
7. `/store/pay/complete` reads the order with the confirmation token and keeps checking while payment settles.

## Catalog: Hub `code`, not SKU

`shared/storeHubCatalog.ts` holds the one map, `SITE_TO_HUB_ITEMS`, from the site's `DE-SVC-*`, `DE-HW-*` and `DE-DIG-*` keys to Hub item `code`s. The site never matches by SKU. Rules:

- Only one-time items are mapped. Recurring plans, and anything whose Hub code is ambiguous, are left out and stay quote-only.
- Hardware maps to the Hub's resale categories (`RES-*`), which the Hub never marks payable, so hardware is quote-only until the Hub publishes payable hardware items. The map still carries what the Hub needs for a shipping quote: a device class and, for screens, `screenInches`.
- Tiers are matched by Hub tier `id` or any of its `aliases` (case and punctuation ignored), never by the display label. The Hub's GCCH tiers have no site tier and match nothing.
- `payableOnline` is checked again on the site: one-time, a price above zero, and a valid `txcd_` tax code.
- Hub `taxCode` values come from the Hub's `STORE_CATALOG_TAX_CODES_JSON`, which DE's tax adviser approves on the Hub side. Until it is set, nothing is payable online.

## Shipping and fees (hardware)

Before payment the server calls the Hub shipping quote (`POST /api/integrations/v1/website/shipping-quote`, signed with `WEBSITE_TO_HUB_SECRET`) with the delivery address and each hardware goods line (`sku`, `quantity`, `unitAmountCents`, `taxCategory`, `deviceClass`, `screenInches` for display devices, and `batteryDesign` when the catalog has it). The site never sends `shipping`, `delivery_fee`, `ewaste_fee`, `covered_electronic_device_fee` or `battery_fee` lines; the Hub adds those.

- The Hub quotes shipping and the state fees (CO and MN retail delivery fees; California's sealed-battery fee and, separately, the video-display e-waste fee). The site sends none of them as cart lines and never computes a fee.
- A UPS is not an e-waste (video display) device. The California battery fee applies to a UPS only if the battery is sealed; the site does not classify the product itself and only shows a fee the Hub quoted. While California is blocked, those fee lines do not appear on a live order.
- The shipping charge and each fee are separate lines on the page, in Stripe (a shipping option and one line per charged fee), on the order, and in the Hub hand-off. A fee the Hub did not charge is shown as "Not charged".
- If the quote is not payable (`payable: false`, with hold reasons such as rates not set up), nothing is charged: the buyer sees the reasons and is sent to a quote. If the Hub offers several shipping methods and none is chosen, the page asks for one.
- A 409 `state_not_served` for California, New York, Massachusetts, or Hawaii uses this notice, verbatim, and charges nothing: "We don't sell or ship to California, New York, Massachusetts, or Hawaii." A narrower refusal (for example, unregistered hardware in a state that is otherwise served) keeps the Hub's wording. The site never adds a reason of its own.
- If the Hub cannot be reached, nothing is charged.
- Shipping and fees are taxed under `STRIPE_SHIPPING_TAX_CODE` and `STRIPE_FEE_TAX_CODE`. Both are required, and never guessed; with either unset, hardware stays quote-only.

## Tax

Tax is quoted in one of two ways, selected by `STORE_TAX_SOURCE` (default `stripe`, unchanged):

- **Stripe Tax** (default). Stripe Tax computes state, county, city and special-district tax from the address and the product tax code. Nothing in the repository holds a rate. Stripe shipping and fee tax codes stay required for hardware on this path.
- **Hub tax quote** (`STORE_TAX_SOURCE=hub`). The site POSTs goods and services only (no shipping or fee lines) to the Hub at `/api/integrations/v1/website/tax-quote` (website HMAC), with `taxCategory`, and with `deviceClass`, `screenInches` and `batteryDesign` when those facts are known. The Hub adds shipping and fee lines and returns the tax amount. The site never computes a rate or invents a tax code, battery design or screen size. A missing, malformed or implausible answer fails closed and payment is not taken. A 409 `tax_quote_on_hold` (with `holds`) sends the order to review, shows a clear message, and never creates a Stripe session. A 409 `state_not_served` for CA, NY, MA or HI uses the approved notice and refuses checkout. On a successful quote, Stripe Checkout is created with automatic tax off and the quoted tax as its own line, so the buyer is charged the Hub's total. Stripe shipping and fee tax codes are not required on this path. The Hub service must be on before this flag is flipped. California fees are quoted only after DE is registered in CA.

Catalog tax codes (`txcd_` values from the Hub, and `STRIPE_SHIPPING_TAX_CODE` / `STRIPE_FEE_TAX_CODE`) stay **proposed/pending, not final**, until Legal and the tax adviser approve them. Legal's December 7, 2026 map covers 408 state × item cells; 291 of those are unverified.

Invoice lines the Hub is expected to publish (the site does not invent these splits or prices):

- Managed plans are two lines: platform/tool (proposed `txcd_10103001`) and support labor (proposed `txcd_20060017`). The split ratio needs sign-off. Recurring plans stay quote-only on this path until those lines exist. Rented hardware in a plan is its own line.
- Preconfigured kits are itemized at each component's standalone price, never taxed as one bundled line.
- Shipping is its own line at actual carrier cost. The proposed Stripe shipping code is `txcd_92010001` (pending approval). Do not set it as a live default from this change.

Rules for Stripe Tax:



- A line needs a Hub `taxCode`. No code means quote only. `STRIPE_TAX_CODES_JSON` is retired.
- For hardware the tax address is the delivery address.
- If the Stripe account has no active US registration, the quote is refused rather than returning zero everywhere.
- Hosted voice / UCaaS seats are never sold through Stripe Tax: they carry communications taxes and regulatory fees (911, universal service and similar) that Stripe Tax does not calculate.
- Any error, a total that does not add up, or a combined rate above 20% refuses payment.

Registrations (which states DE collects in) are set in the Stripe dashboard by the owner.

### Reference for DE's tax adviser

Starting points from Stripe's published product tax code list, for the adviser to confirm and enter in the Hub's `STORE_CATALOG_TAX_CODES_JSON`. None is active from this repository.

| Kind of item | Stripe code to review | Stripe name |
|---|---|---|
| Labor and installation hours | `txcd_20060017` | Technical Support Services (labor only) |
| Consulting hours | `txcd_20060048` | Consulting Services |
| Assessments | `txcd_10701300` | Website Data Processing |
| Downloadable templates | `txcd_10503000` | Digital other news or documents, downloadable, permanent rights |
| Self-study training | `txcd_20060058` | Training Services, self-study web-based |
| Tangible goods | `txcd_99999999` | General, tangible goods |
| Shipping | `txcd_92010001` (proposed, pending) | Shipping |
| Managed plan, tool / platform part | `txcd_10103001` (proposed, pending) | SaaS – business use. Must be a separate line from labor. |
| Managed plan, support labor | `txcd_20060017` (proposed, pending) | Technical Support Services |
| State fee lines | adviser to choose (unverified) | `STRIPE_FEE_TAX_CODE` |

## Settings

| Name | Default | Meaning |
|---|---|---|
| `STORE_STRIPE_CHECKOUT` | off | Opens the API routes. Has no effect while the state blocklist is empty or off. |
| `VITE_STORE_PAY` | off | Shows `/store/pay` (build time). |
| `DE_STORE_STATE_BLOCKLIST_ENABLED` | off | Enforce the store state blocklist. Leave off until Joseph turns it on with the list below. |
| `DE_STORE_STATE_BLOCKLIST` | empty | Must include `CA,NY,MA,HI` before checkout can be enabled. Empty today. |
| `STRIPE_SECRET_KEY` | unset | `sk_test_`/`rk_test_` only. A live key is refused. |
| `STRIPE_WEBHOOK_SECRET` | unset | `whsec_` signing secret for the webhook endpoint. |
| `STRIPE_SHIPPING_TAX_CODE` | unset | Stripe tax code for the shipping charge. Proposed, pending: `txcd_92010001`. Unset keeps hardware quote-only when tax is quoted through Stripe Tax. Do not set this from this change. |
| `STRIPE_FEE_TAX_CODE` | unset | Stripe tax code for the state fee lines (proposed/pending, not final). Unset keeps hardware quote-only when tax is quoted through Stripe Tax. |
| `STORE_TAX_SOURCE` | stripe | `stripe` (default) or `hub`. `hub` uses the Hub tax quote; leave the default until that service is on. |
| `STORE_CATALOG_MAX_AGE_MINUTES` | 360 | How old a saved Hub catalog may be before online payment pauses. |
| `STORE_ACH_RECOMMENDED_FROM_CENTS` | 100000 | Bank payment recommended from this total. |
| `STORE_RECEIPT_EMAIL` | site | Set to `hub` when the Hub's order emails go on (see below). |
| `HUB_PAID_ORDER_HANDOFF` | off | Sends paid orders to the Hub. While on, the site's own paid `store.order_created` event is not sent, because the hand-off is the paid signal. |

### Turning on Hub emails

When the Hub's `SITE_ORDER_EMAILS_ENABLED` goes on, set `STORE_RECEIPT_EMAIL=hub` on the site in the same change, so the buyer gets one receipt, from the Hub, and the site sends none. Keep it `site` until then.

### Hub settings these depend on

| Hub setting | Needed for |
|---|---|
| `SITE_PAID_ORDER_INTAKE_ENABLED` | Accepting the paid-order hand-off. |
| `STORE_PUBLIC_CATALOG_ITEMS_ENABLED` and `STORE_CATALOG_TAX_CODES_JSON` | Catalog v2 with `payableOnline` and `taxCode`. |
| `STORE_SHIPPING_QUOTE_ENABLED`, `STORE_SHIPPING_RATES_JSON`, `STORE_DELIVERY_FEE_REGIONS`, `STORE_CA_USE_TAX_REGISTERED` | Shipping and fee quotes. |
| `SITE_ORDER_RELEASE_GATE_ENABLED` | The fulfilment release gate (N-0 and N-0b). |
| `SITE_ORDER_EMAILS_ENABLED` | Order emails; pairs with `STORE_RECEIPT_EMAIL=hub`. |

## Catalog gaps (never guessed)

The Hub public catalog (draft #1915) does not yet publish `deviceClass`, `screenInches`, `batteryDesign` or `taxCategory`. The site sends what it can from the SKU map in `shared/storeHubCatalog.ts`, and will use Hub catalog values when those fields appear. Until then, these are unset — not invented:

- `batteryDesign` for the UPS (`DE-HW-INFRA-UPS-1500-OT`) and for unclassified hardware (`other`), including the desktop PC and headset. A UPS quote to California holds without this field; California is also on the sales blocklist.
- `taxCategory` for the vCIO hour (`DE-SVC-CONSULT-VCIO-HR`) and for the Cybersecurity Risk Assessment. Location for the vCIO hour is not in the catalog, so the site does not send `labor_remote` or `labor_onsite`.
- `screenInches` for any display the site map does not already size. Only the base laptop is listed at 14 inches, from its product page.

## Not in this change


- Live mode. Turning it on is a separate reviewed change after the processor decision.
- Payable hardware: the Hub marks hardware not payable until it publishes items for it.
- Recurring services (subscriptions).
- Store documents: their versions stay `null` in `shared/storeOrderAgreements.ts` until Joseph approves the MSA and the published store texts (including fixing the text drift Legal found). The label proposed after that approval is `2026.10-store`. Do not set the versions or `approvedBy` ahead of that, so payment stays closed.

See also `docs/STORE-DECISION-FLOWS.md` for the buyer-facing tax, hardware payable, California fee and GCC High flows.
