# Store checkout through Stripe (test mode)

Status: built behind flags, off by default. No live keys. No change to the Stripe account is made by this code beyond test-mode customers and checkout sessions when test keys are set.

## Flow

1. The buyer's cart (product id, SKU, quantity; never prices) is saved by the store or the guide in `de.store.cart.v1` (`client/src/lib/storeCart.ts`).
2. `/store/pay` asks for the billing address and calls `POST /api/store/checkout/stripe/quote`. The server prices the cart from the catalog (client pricing applies), refuses recurring, auto-renew and hardware lines (they go to a quote), resolves each line's Stripe product tax code, and asks Stripe Tax for the tax on that address.
3. The buyer picks bank (ACH) or card. Bank is recommended from `STORE_ACH_RECOMMENDED_FROM_CENTS` up. The buyer opens and accepts each store document (unchecked boxes) and presses **I agree and place order**.
4. `POST /api/store/checkout/stripe` checks the acceptances against the current approved versions, creates the order (`store_orders`, `awaiting_payment`, payment method `stripe`), records the acceptances server-side (time, IP, user agent from the request), creates a test-mode customer and a hosted Checkout Session with automatic tax, and returns the Stripe URL. Stripe idempotency keys are derived from the order id.
5. Only a signed webhook (`POST /api/webhooks/stripe`, `Stripe-Signature`, 5-minute tolerance) marks the order paid, and only if the session id, currency, subtotal and total match the order. A bank payment stays unpaid until `checkout.session.async_payment_succeeded`. Event ids are stored so a redelivery does nothing twice. Live-mode events are ignored.
6. Paid orders go through the existing paid-order outbox to the Hub (`de.site.paid-order/v1`) with the processor `stripe`, the PaymentIntent id as the reference, the buyer's order-scope acknowledgements and the guide selection. A Stripe order with no recorded acceptances is never sent; it is marked failed with an alert.
7. `/store/pay/complete` reads the order with the confirmation token and keeps checking while payment settles.

## Tax

Stripe Tax computes state, county, city and special-district tax from the address and the product tax code. Nothing in the repository holds a rate. Rules:

- A line needs a tax code from the Hub catalog (per SKU) or `STRIPE_TAX_CODES_JSON` (per store category). No code means quote only.
- If the Stripe account has no active US registration, the quote is refused rather than returning zero everywhere.
- Hosted voice / UCaaS seats are never sold through Stripe Tax: they carry communications taxes and regulatory fees (911, universal service and similar) that Stripe Tax does not calculate.
- Any error, a total that does not add up, or a combined rate above 20% refuses payment.

### Proposed tax codes (for DE's tax adviser to confirm before use)

Codes are from Stripe's published product tax code list. They are not active until set in `STRIPE_TAX_CODES_JSON` or carried by the Hub catalog.

| Store category | Proposed Stripe code | Stripe name |
|---|---|---|
| `contract_services`, `networking_projects`, `hardware_provisioning`, `ucaas_setup` | `txcd_20060017` | Technical Support Services (labor only) |
| `professional_services` | `txcd_20060048` | Consulting Services |
| `comanaged_onboarding` | `txcd_20060017` | Technical Support Services (labor only) |
| `digital_assessments` | `txcd_10701300` | Website Data Processing |
| `digital_templates` | `txcd_10503000` | Digital other news or documents, downloadable, permanent rights |
| `digital_training` | `txcd_20060058` | Training Services, self-study web-based |
| `comanaged_subscriptions`, `networking_managed` (when subscriptions open) | `txcd_10103001` | SaaS, business use |
| `hardware_physical` (when hardware opens) | `txcd_99999999` | General, tangible goods |
| `ucaas_subscriptions` | none | Not sold through Stripe Tax |

Registrations (which states DE collects in) are set in the Stripe dashboard by the owner.

## Settings

| Name | Default | Meaning |
|---|---|---|
| `STORE_STRIPE_CHECKOUT` | off | Opens the API routes. |
| `VITE_STORE_PAY` | off | Shows `/store/pay` (build time). |
| `STRIPE_SECRET_KEY` | unset | `sk_test_`/`rk_test_` only. A live key is refused. |
| `STRIPE_WEBHOOK_SECRET` | unset | `whsec_` signing secret for the webhook endpoint. |
| `STRIPE_TAX_CODES_JSON` | unset | Category to tax code, after adviser review. |
| `STORE_ACH_RECOMMENDED_FROM_CENTS` | 100000 | Bank payment recommended from this total. |
| `STORE_RECEIPT_EMAIL` | site | `hub` once the Hub sends receipts through its mail transport. |

## Not in this change

- Live mode. Turning it on is a separate reviewed change after the processor decision.
- Hardware and kits: shipping, the CO and MN delivery fees and the CA CEW fee must come from the Hub as separate lines first.
- Recurring services (subscriptions).
- Store documents: their versions stay `null` in `shared/storeOrderAgreements.ts` until Legal approves the published text, so payment stays closed.
