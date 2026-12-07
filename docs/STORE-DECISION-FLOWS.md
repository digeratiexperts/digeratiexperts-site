# Store decision flows

How the store guide (`/store/guide`, [PR #1078](https://github.com/digeratiexperts/digeratiexperts-site/pull/1078)) and checkout (`/store/pay`, [PR #1076](https://github.com/digeratiexperts/digeratiexperts-site/pull/1076)) handle the buyer-facing tax, fee, hardware, and GCC High decisions. Prices, tax rates and tax codes are never invented in the site; they come from the Hub catalog or a quoted service, or the line is sold by quote.

Both store flags stay off until they are turned on. This document does not change legal pages or live environment settings.

> **Warning — CA/NY/MA/HI blocklist is empty and off.** Store Terms of Sale §1.6 excludes California, New York, Massachusetts, and Hawaii (decided 2026-11-14). On the site, `DE_STORE_STATE_BLOCKLIST_ENABLED` is off and `DE_STORE_STATE_BLOCKLIST` is empty. The Hub list is in the same state. Checkout **cannot be enabled** (`STORE_STRIPE_CHECKOUT` has no effect) until that flag is on and those four states are listed. This is a flag-gated guard only; this change does not turn the list on or change any live environment. See `shared/storeStateBlocklist.ts` and `docs/STORE-STRIPE-CHECKOUT.md`.
>
> Buyer-facing refusal copy, verbatim: "We don't sell or ship to California, New York, Massachusetts, or Hawaii."

## 1. Sales tax

Default: Stripe Tax (`STORE_TAX_SOURCE` unset or `stripe`). Optional: the Hub tax quote (`STORE_TAX_SOURCE=hub`), which is the planned free path using the Hub's SST taxability matrix and state DOR guidance.

Tax codes used on either path are **proposed/pending, not final**. Legal's December 7, 2026 map has 408 state × item cells; 291 of those are unverified (secondary or general-knowledge basis). Do not treat a code or a taxability status as approved until Legal and the tax adviser sign off.

```mermaid
flowchart TD
  A[Buyer enters billing or delivery address] --> B{STORE_TAX_SOURCE}
  B -->|stripe, the default| C[Quote tax with Stripe Tax and the published tax codes]
  B -->|hub| D[POST goods and services only to the Hub tax quote]
  C --> E{Quote usable?}
  D --> E
  E -->|yes| F[Show sales tax and total, with the explanation below]
  E -->|no| G[Do not take payment. Offer a quote request]
```

How lines are sent for tax (the site does not invent a split or a bundle price):

- The site never sends `shipping`, `delivery_fee`, `ewaste_fee`, `covered_electronic_device_fee` or `battery_fee` lines to the Hub tax quote. The Hub adds those and the site shows the lines it returns.
- Labor lines use `labor_remote` or `labor_onsite` when the location is known. The site does not send the older undifferentiated `labor` category when it knows the location.
- Hardware lines send `deviceClass`, `screenInches` for display devices, and `batteryDesign` for a UPS (and other devices that need it) only when the Hub catalog or the site map has that fact. The site never guesses a battery design or a screen size.
- A 409 `tax_quote_on_hold` (with a `holds` list) means the order goes to review. The buyer sees: "This order needs a review before payment can be taken. Nothing was charged. Request a quote and Digerati Experts will follow up." No payment and no Stripe session is created.
- A 409 `state_not_served` for California, New York, Massachusetts or Hawaii uses the approved notice: "We don't sell or ship to California, New York, Massachusetts, or Hawaii." Checkout is refused.
- California statutory fees are charged only when DE is registered there (`STORE_FEE_REGISTERED_STATES` includes CA, or `STORE_CA_USE_TAX_REGISTERED` on the Hub). The site never computes a CA fee.

- **Managed plans** have no single Stripe tax code. They must be quoted as two lines: the platform/tool part (proposed `txcd_10103001`) and support labor (proposed `txcd_20060017`). The split ratio has to be reasonable, written down, and signed off. Recurring plans stay quote-only on this Stripe checkout path until the Hub publishes those two lines. Any rented hardware included in a plan is its own line.
- **Preconfigured kits** are never taxed or charged as one line. The Hub itemizes each component at its real standalone price (`unbundle.ts`). The site prices each cart line from the Hub. A discounted kit price, if one is offered, should be spread pro rata by standalone price — that allocation still needs sign-off.
- **Shipping** is its own line at actual carrier cost (proposed Stripe code `txcd_92010001`, pending approval). Do not fold handling into shipping.
- **State fees** (Colorado and Minnesota retail delivery fees; California battery or video-display fees when those states are served) are separate lines, quoted by the Hub, and are not computed on the site.

Buyer-facing copy on cart and checkout:

- "Sales tax is calculated from the address on this order and from what is in the cart. The rate is not set on this page."
- When something ships: "Shipping, state fees and sales tax are calculated from the delivery address. Sales tax follows the rules that apply there. The rate is not set on this page."

Still needed:

- Joseph confirms Stripe vs the Hub tax quote before `STORE_TAX_SOURCE` is set to `hub`.
- The Hub tax-quote service must be on before that flag is flipped.
- Legal and the tax adviser approve catalog, shipping and fee tax codes. Those values stay proposed/pending until then. 291 of 408 cells in the tax-code map are unverified.
- The managed-plan tool/labor split ratio, and any kit discount allocation, need sign-off.
- Stripe Tax registrations (AZ TPT at minimum; the TPT license was still pending as of 2026-11-12) if the default path stays on.
- Joseph approves the MSA and the store document texts before any agreement version is set. The four versions in `shared/storeOrderAgreements.ts` stay `null`. The label proposed after that approval is `2026.10-store`.

## 2. Hardware: pay online or request a quote

The Hub catalog marks each item `payableOnline` (or not). Recurring plans, unmapped items, and hardware the Hub has not marked payable stay quote-only. Checkout checks this again before any charge.

```mermaid
flowchart TD
  A[Item in the guide, cart or checkout] --> B{Hub catalog marks it payable online, with a price and tax code?}
  B -->|yes| C[Offer pay online / buy now]
  B -->|no| D[Offer request a quote only]
  C --> E[Checkout prices it from the Hub, then quotes tax, shipping and fees]
  D --> F[Quote request: Digerati Experts confirms price, tax and shipping before anything is charged]
```

Buyer-facing copy:

- Payable: "This item can be paid for online now. Sales tax, and any shipping or state fees, are calculated before you pay."
- Quote-only: "This item is sold by quote. Request a quote and Digerati Experts will confirm the price, tax and any shipping before anything is charged."
- In the guide, when the cart cannot be paid online: "This recommendation is sold by quote, or it includes a plan we confirm before billing. Request a quote and Digerati Experts will confirm the price, tax and any shipping before anything is charged."
- Payable one-time guide carts: "These items can be paid for online now. Prices shown are before tax. Sales tax is calculated at checkout from your address, before you pay."

Still needed:

- Joseph chooses which hardware SKUs the Hub should mark payable.
- The Hub publishes those payable hardware items (today the resale categories stay quote-only).
- Prospects paying online is a separate decision; checkout is still limited to client accounts.

## 3. California battery and electronic-waste fees

These fees are moot for live sales while California stays on the blocklist (see the warning at the top). The copy and display below apply only if a California order were ever allowed to reach a quote.

The Hub shipping quote returns each state fee as its own line (CO and MN retail delivery fees, and the two California fees). The site shows a fee when the Hub returns it, and never computes one. The site does not classify the product itself.

Legal's December 7, 2026 research (not tax advice; pending any further sign-off):

- A UPS is **not** subject to the California video-display (e-waste / VDD) fee.
- The California covered battery-embedded (CBE) fee applies to a UPS **only if the battery is sealed** and not designed for user removal. Most rack and tower UPS units with a user-replaceable battery are not CBE products. The manufacturer decides; when unsure, the fee is charged. An executive phone with a sealed battery is a CBE product in the usual case, and is not a VDD device.
- The two California fees are different lines and must not be lumped together.

```mermaid
flowchart TD
  A[Hardware order with a delivery address] --> B{Address in CA, NY, MA or HI?}
  B -->|yes, and the blocklist is on| X[Refuse the order. Do not quote a fee]
  B -->|no, or a fee line is present on a quote| C[Hub shipping quote]
  C --> D{Quote includes a California battery fee line?}
  D -->|yes| E[Show the battery fee and its explanation]
  D -->|no| F[Do not show a California battery fee]
  C --> G{Quote includes a California video-display e-waste fee line?}
  G -->|yes| H[Show the e-waste fee and its explanation]
  G -->|no| I[Do not show a California e-waste fee]
  C --> J{Quote payable?}
  J -->|no| K[Charge nothing. Offer a quote request]
```

Buyer-facing copy, only when that fee line is present:

- Battery (CBE) fee: "California adds a battery recycling fee on some products with a sealed battery. The amount shown is the fee quoted for this order. Digerati Experts collects it and remits it as required."
- Video-display (e-waste) fee: "California adds an electronic-waste recycling fee on some video display devices. The amount shown is the fee quoted for this order. Digerati Experts collects it and remits it as required."

Still needed:

- The CA/NY/MA/HI blocklist must be on and populated before any sale, including any California fee collection. This change does not turn it on.
- If California is ever unblocked, the Hub's `california-fees.ts` needs to be corrected (it currently charges the VDD e-waste fee on non-display hardware such as UPS units). That is Hub work, not this site change.
- For each UPS SKU, keep the manufacturer's CBE notice or a battery-replacement page. Legal's default is to charge the battery fee when unsure.
- Legal and the tax adviser approve the fee tax code used on the Stripe Tax path (proposed/pending, not final). Stripe support for these fee lines is unverified.

## 4. Microsoft GCC High (government SKUs)

In the store guide, GCC High plans stay hidden until the buyer says they need government SKUs. The question is: "Do you need Microsoft government (GCC High) licensing?" If they say yes, the recommended plan switches to the GCC High equivalent (for example ProActive Business to ProActive Business GCCH). Prices come from the Hub catalog only; if the Hub has not published a GCC High price, the plan is quoted after review. 24/7 MDR is included only in ProActive Enterprise and ProActive Enterprise GCCH; on every other plan it is a paid add-on.

```mermaid
flowchart TD
  A[Managed or not-sure path in the guide] --> B[Do you need Microsoft government GCC High licensing?]
  B -->|no or not yet answered| C[Show only commercial ProActive plans]
  B -->|yes| D[Show commercial and GCC High plans]
  D --> E[Recommend the GCC High equivalent of the commercial match]
  E --> F{Hub published a GCC High price?}
  F -->|yes| G[Show that Hub price]
  F -->|no| H[Quoted after review]
```

Still needed:

- Confirm which GCC High prices the Hub will publish. Any tier without a Hub price stays quote-only.
