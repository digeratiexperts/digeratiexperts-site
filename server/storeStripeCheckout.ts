import type { Express, NextFunction, Request, Response } from "express";
import express from "express";
import type { StoreOrder } from "@shared/schema";
import { storeProducts } from "../client/src/data/storeProducts";
import {
  agreementsForCart,
  checkAgreementAcceptances,
  STORE_ORDER_AGREEMENTS,
  type StoreOrderAgreement,
} from "@shared/storeOrderAgreements";
import { hardwareChargeTaxCodes, resolveStripeTaxCode } from "@shared/stripeTaxCodes";
import {
  isBlockedStoreState,
  storeStateBlocklistReady,
  buyerStateNotServedMessage,
  STORE_STATE_NOT_SERVED_MESSAGE,
} from "@shared/storeStateBlocklist";
import { hubItemForSiteSku, lineFactsForSiteSku, payableHubItem, type HubStoreCatalog } from "@shared/storeHubCatalog";
import type { HubShippingQuote, ShippingQuoteInput, ShippingQuoteResult } from "./integrations/hubShippingQuote";
import {
  autoRenewPayNowDecision,
  billingAddressValue,
  canonicalizeCheckoutLineItems,
  physicalFulfillmentSkus,
  recurringCheckoutSkus,
  type CanonicalCheckoutLineItem,
} from "./secureStoreCheckout";
import { createStripeClient, stripeConfig, StripeApiError, type StripeClient } from "./payments/stripeApi";
import { verifyStripeSignature } from "./payments/stripeSignature";
import { quoteStripeTax } from "./payments/stripeTax";
import type { StripeCheckoutRepo } from "./storeStripeRepo";
import {
  requestHubTaxQuote,
  storeTaxSource,
  TAX_QUOTE_ON_HOLD,
  type HubTaxQuoteInput,
  type StoreTaxSource,
  type TaxQuoteResult,
} from "./integrations/hubTaxQuote";

/**
 * Store checkout through Stripe (hosted Checkout), test mode only.
 *
 * Off unless STORE_STRIPE_CHECKOUT is on, the CA/NY/MA/HI state blocklist is
 * on and complete, and test keys are set. Checkout cannot be enabled while
 * that list is empty or off (Store Terms 1.6). The server prices the cart
 * from the catalog, quotes tax (Stripe Tax by default, or the Hub tax quote
 * when STORE_TAX_SOURCE=hub), records the buyer's acceptance of the store
 * documents, creates the order, and sends the buyer to Stripe. Only a signed
 * Stripe webhook marks an order paid; the paid order then goes to the Hub
 * through the paid-order outbox like any other.
 *
 * Bank payments (ACH) are offered for every order and recommended from
 * STORE_ACH_RECOMMENDED_FROM_CENTS up, because they cost far less than cards.
 */

type StoreRole = "public" | "prospect" | "managed" | "comanaged" | "admin";

type CheckoutRequest = Request & {
  userId?: string;
  user?: { id?: string; email?: string; storeRole?: StoreRole; clientId?: string | null };
};
type Middleware = (req: CheckoutRequest, res: Response, next: NextFunction) => unknown;

export type PaymentChoice = "ach" | "card";

export function isStripeCheckoutFlagOn(env: NodeJS.ProcessEnv = process.env): boolean {
  const raw = (env.STORE_STRIPE_CHECKOUT || "").trim().toLowerCase();
  return raw === "1" || raw === "true" || raw === "on";
}

/** Open only when the checkout flag is on and the CA/NY/MA/HI blocklist is on and complete. */
export function isStripeCheckoutEnabled(env: NodeJS.ProcessEnv = process.env): boolean {
  return isStripeCheckoutFlagOn(env) && storeStateBlocklistReady(env);
}

export function achRecommendedFromCents(env: NodeJS.ProcessEnv = process.env): number {
  const n = Number(env.STORE_ACH_RECOMMENDED_FROM_CENTS);
  return Number.isSafeInteger(n) && n >= 0 ? n : 100_000;
}

export function recommendedPaymentChoice(totalCents: number, env: NodeJS.ProcessEnv = process.env): PaymentChoice {
  return totalCents >= achRecommendedFromCents(env) ? "ach" : "card";
}

export interface StripeCheckoutDeps {
  repo: () => Promise<StripeCheckoutRepo | null>;
  stripe?: StripeClient;
  env?: NodeJS.ProcessEnv;
  now?: () => Date;
  baseUrl?: string;
  confirmationToken?: (orderId: string) => string | null;
  isValidConfirmationToken?: (orderId: string, token: unknown) => boolean;
  priceOverrides?: (clientId: string | null | undefined) => Promise<Record<string, number>>;
  /** The Hub's public catalog: prices, tax codes and what can be paid online. Null when it cannot be read. */
  hubCatalog?: () => Promise<HubStoreCatalog | null>;
  /** The Hub's shipping quote for orders with hardware. */
  shippingQuote?: (input: ShippingQuoteInput) => Promise<ShippingQuoteResult>;
  /** The Hub's sales tax quote, used only when STORE_TAX_SOURCE=hub. */
  taxQuote?: (input: HubTaxQuoteInput) => Promise<TaxQuoteResult>;
  agreements?: readonly StoreOrderAgreement[];
  /** Called once when an order becomes paid. Defaults to the paid-order fulfilment (Hub outbox). */
  onPaid?: (orderId: string) => Promise<unknown>;
}

const cents = (dollars: number) => Math.round(dollars * 100);
const money = (c: number) => (c / 100).toFixed(2);

function text(value: unknown, max: number): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

export interface BillingInput {
  name: string;
  email: string;
  company: string | null;
  address: { line1: string; line2: string | null; city: string; state: string; postalCode: string };
}

export function parseBilling(raw: unknown): BillingInput | { error: string; code: string } {
  const b = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const name = text(b.name, 150);
  const email = text(b.email, 254).toLowerCase();
  if (name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { code: "BILLING_CONTACT_REQUIRED", error: "Enter the billing name and a valid email." };
  }
  const address = billingAddressValue(b.address);
  const country = text((b.address as any)?.country, 2).toUpperCase() || "US";
  const line2 = text((b.address as any)?.line2, 200) || null;
  if (
    country !== "US" ||
    !address ||
    !address.line1 ||
    !address.city ||
    !/^[A-Z]{2}$/.test(address.state) ||
    !/^\d{5}(-\d{4})?$/.test(address.postalCode)
  ) {
    return { code: "BILLING_ADDRESS_REQUIRED", error: "Enter a complete US billing address. Sales tax is calculated from it." };
  }
  return {
    name,
    email,
    company: text(b.company, 200) || null,
    address: { line1: address.line1, line2, city: address.city, state: address.state, postalCode: address.postalCode },
  };
}

export interface ShipToInput {
  line1: string;
  line2: string | null;
  city: string;
  state: string;
  postalCode: string;
  phone: string | null;
}

/** The delivery address for hardware. US only; the Hub confirms the state is served. */
export function parseShipTo(raw: unknown): ShipToInput | { error: string; code: string } {
  const a = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const line1 = text(a.line1, 200);
  const city = text(a.city, 100);
  const state = text(a.state, 2).toUpperCase();
  const postalCode = text(a.postalCode, 10);
  const country = text(a.country, 2).toUpperCase() || "US";
  if (country !== "US" || !line1 || !city || !/^[A-Z]{2}$/.test(state) || !/^\d{5}(-\d{4})?$/.test(postalCode)) {
    return { code: "SHIP_TO_REQUIRED", error: "Enter a complete US delivery address. Shipping, fees and sales tax are worked out from it." };
  }
  return { line1, line2: text(a.line2, 200) || null, city, state, postalCode, phone: text(a.phone, 40) || null };
}

const HOLD_TEXT: Record<string, string> = {
  shipping_rates_unset: "Shipping rates are not set up yet.",
  shipping_rates_invalid: "Shipping rates cannot be read right now.",
  shipping_method_required: "Choose a shipping method.",
  fee_schedule_invalid: "State delivery fee rates cannot be confirmed right now.",
};

function describeHold(hold: string): string {
  if (HOLD_TEXT[hold]) return HOLD_TEXT[hold];
  if (hold.endsWith(":screen_size_missing")) return "A screen size is missing for one item, so a state fee cannot be confirmed.";
  if (hold.endsWith(":rate_unknown")) return "A state fee rate is not published for today's date.";
  return "Shipping and fees cannot be confirmed for this order.";
}

/** What the page shows for shipping: each fee line as the Hub returned it. */
export function shippingView(q: HubShippingQuote) {
  return {
    quoteId: q.quoteId,
    expiresAt: q.expiresAt,
    methods: q.methods,
    selected: q.selected,
    shippingCents: q.shippingCents,
    fees: q.fees.map((f) => ({ label: f.label, region: f.region, kind: f.kind, status: f.status, amountCents: f.amountCents })),
    feeCents: q.feeCents,
    totalCents: q.totalCents,
    payable: q.payable,
  };
}

type PreparedLine = CanonicalCheckoutLineItem & { taxCode: string; ships: boolean };

export type StoreCheckoutTax = {
  source: StoreTaxSource;
  calculationId: string;
  subtotalCents: number;
  taxCents: number;
  totalCents: number;
  breakdown: Array<{ jurisdiction: string; taxCents: number; reason: string | null }>;
};

type Prepared =
  | {
      ok: true;
      billing: BillingInput;
      lines: PreparedLine[];
      /** Goods only, in cents. */
      goodsCents: number;
      /** Goods, shipping and charged fees, before tax. */
      subtotalCents: number;
      hardware: boolean;
      shipTo: ShipToInput | null;
      shipping: HubShippingQuote | null;
      chargeCodes: { shipping: string; fee: string } | null;
      tax: StoreCheckoutTax;
      agreements: StoreOrderAgreement[];
    }
  | { ok: false; status: number; body: Record<string, unknown> };

function chargedFeeLines(p: Extract<Prepared, { ok: true }>) {
  return (p.shipping?.fees ?? []).filter((fee) => fee.status === "charged" && fee.amountCents > 0);
}

/**
 * The order's lines: the goods, then shipping, then each state fee as its own
 * line (the Hub's wording), so the receipt and the Hub's order show what was
 * charged. Lines that ship say so; the Hub uses that to pick the release
 * agreement and the documents the buyer must have accepted.
 */
export function orderLines(p: Extract<Prepared, { ok: true }>): Array<Record<string, unknown>> {
  const goods = p.lines.map(({ taxCode: _taxCode, ships, ...line }) => ({ ...line, ...(ships ? { fulfillment: "ship" } : {}) }));
  if (!p.shipping) return goods;
  const charge = (sku: string, name: string, amountCents: number, kind: string) => ({
    sku,
    name,
    quantity: 1,
    unitPrice: amountCents / 100,
    total: amountCents / 100,
    pricingType: "one_time",
    fulfillment: "ship",
    kind,
  });
  return [
    ...goods,
    ...(p.shipping.selected ? [charge("SHIPPING", `Shipping (${p.shipping.selected.label})`, p.shipping.shippingCents, "shipping")] : []),
    ...chargedFeeLines(p).map((fee) => charge(fee.lineId, fee.label, fee.amountCents, "fee")),
  ];
}

export function createStripeCheckoutService(deps: StripeCheckoutDeps) {
  const env = () => deps.env ?? process.env;
  const now = () => (deps.now ?? (() => new Date()))();
  const stripe = () => deps.stripe ?? createStripeClient({ env: env() });
  const agreementList = () => deps.agreements ?? STORE_ORDER_AGREEMENTS;

  async function quoteSalesTax(input: {
    lines: PreparedLine[];
    shipping: HubShippingQuote | null;
    chargeCodes: { shipping: string; fee: string } | null;
    billedFees: Array<{ lineId: string; amountCents: number }>;
    address: { line1: string; line2?: string | null; city: string; state: string; postalCode: string };
    addressSource: "billing" | "shipping";
    subtotalCents: number;
    catalog?: HubStoreCatalog | null;
  }): Promise<{ ok: true; tax: StoreCheckoutTax } | { ok: false; status: number; body: Record<string, unknown> }> {
    const fail = (error: string) => ({ ok: false as const, status: 503, body: { code: "TAX_RATE_UNAVAILABLE" as const, error } });
    const source = storeTaxSource(env());
    if (source === "hub") {
      const requestQuote = deps.taxQuote ?? ((payload: HubTaxQuoteInput) => requestHubTaxQuote(payload));
      const goodsCents = input.lines.reduce((sum, line) => sum + cents(line.total), 0);
      const result = await requestQuote({
        address: input.address,
        addressSource: input.addressSource,
        lines: input.lines.map((line) => {
          const facts = lineFactsForSiteSku(line.sku, hubItemForSiteSku(input.catalog, line.sku));
          return {
            lineId: line.sku,
            sku: line.sku,
            description: line.name,
            quantity: line.quantity,
            amountCents: cents(line.total),
            taxCode: line.taxCode,
            ...(facts.taxCategory ? { taxCategory: facts.taxCategory } : {}),
            ...(facts.deviceClass ? { deviceClass: facts.deviceClass } : {}),
            ...(facts.screenInches !== undefined ? { screenInches: facts.screenInches } : {}),
            ...(facts.batteryDesign ? { batteryDesign: facts.batteryDesign } : {}),
          };
        }),
      });
      if (!result.ok && result.code === TAX_QUOTE_ON_HOLD) {
        return {
          ok: false,
          status: 409,
          body: { code: result.code, error: result.message, quoteRequired: true, holds: result.holds },
        };
      }
      if (!result.ok && result.code === "STATE_NOT_SERVED") {
        return {
          ok: false,
          status: 409,
          body: { code: result.code, error: result.message, ...(result.blockedRegions ? { blockedRegions: result.blockedRegions } : {}) },
        };
      }
      if (!result.ok) return { ok: false, status: result.status, body: { code: result.code, error: result.message } };
      if (result.quote.subtotalCents < goodsCents) return fail("Sales tax could not be confirmed for this cart.");
      const goodsOnly = result.quote.subtotalCents === goodsCents;
      return {
        ok: true,
        tax: {
          source: "hub",
          calculationId: result.quote.quoteId,
          subtotalCents: goodsOnly ? input.subtotalCents : result.quote.subtotalCents,
          taxCents: result.quote.taxCents,
          totalCents: goodsOnly ? input.subtotalCents + result.quote.taxCents : result.quote.totalCents,
          breakdown: result.quote.breakdown,
        },
      };
    }
    const tax = await quoteStripeTax(stripe(), {
      lines: [
        ...input.lines.map((line) => ({ reference: line.sku, amountCents: cents(line.total), quantity: line.quantity, taxCode: line.taxCode })),
        ...input.billedFees.map((fee) => ({
          reference: fee.lineId.slice(0, 200),
          amountCents: fee.amountCents,
          quantity: 1,
          taxCode: (input.chargeCodes as { fee: string }).fee,
        })),
      ],
      shipping: input.shipping && input.chargeCodes ? { amountCents: input.shipping.shippingCents, taxCode: input.chargeCodes.shipping } : null,
      address: input.address,
      addressSource: input.addressSource,
    });
    if (!tax.ok) return { ok: false, status: 503, body: { code: tax.code, error: tax.error } };
    if (tax.subtotalCents !== input.subtotalCents) return fail("Sales tax could not be confirmed for this cart.");
    return {
      ok: true,
      tax: {
        source: "stripe",
        calculationId: tax.calculationId,
        subtotalCents: tax.subtotalCents,
        taxCents: tax.taxCents,
        totalCents: tax.totalCents,
        breakdown: tax.breakdown,
      },
    };
  }

  function availability(): { ok: true } | { ok: false; status: number; body: Record<string, unknown> } {
    if (!isStripeCheckoutFlagOn(env())) return { ok: false, status: 404, body: { code: "STRIPE_CHECKOUT_OFF", error: "Online payment is not open yet." } };
    if (!storeStateBlocklistReady(env())) {
      return {
        ok: false,
        status: 404,
        body: { code: "STORE_STATE_BLOCKLIST_REQUIRED", error: "Online payment is not open yet." },
      };
    }
    const config = stripeConfig(env());
    if (!config.ok) {
      return {
        ok: false,
        status: 503,
        body: { code: "PAYMENT_NOT_CONFIGURED", error: "Online payment is not available right now. Request a quote instead." },
      };
    }
    return { ok: true };
  }

  async function prepare(req: CheckoutRequest): Promise<Prepared> {
    const billing = parseBilling(req.body?.billing);
    if ("error" in billing) return { ok: false, status: 400, body: billing };

    const role = (req.user?.storeRole || "public") as StoreRole;
    const overrides = deps.priceOverrides ? await deps.priceOverrides(req.user?.clientId) : {};
    let items: CanonicalCheckoutLineItem[];
    try {
      items = canonicalizeCheckoutLineItems(req.body?.lineItems, role, overrides);
    } catch (error: any) {
      return { ok: false, status: 400, body: { code: "CART_INVALID", error: error?.message || "Invalid cart" } };
    }

    const autoRenew = autoRenewPayNowDecision(items);
    if (autoRenew.blocked) {
      return { ok: false, status: 409, body: { code: autoRenew.code, quoteRequired: true, skus: autoRenew.skus, error: autoRenew.error } };
    }
    const recurring = recurringCheckoutSkus(items);
    if (recurring.length > 0) {
      return {
        ok: false,
        status: 409,
        body: {
          code: "SUBSCRIPTION_BILLING_REQUIRED",
          quoteRequired: true,
          skus: recurring,
          error: "Recurring services are set up with a quote, not a one-time payment.",
        },
      };
    }
    const catalog = deps.hubCatalog ? await deps.hubCatalog().catch(() => null) : null;
    if (!catalog) {
      return {
        ok: false,
        status: 503,
        body: { code: "CATALOG_UNAVAILABLE", error: "Prices cannot be confirmed right now, so online payment is paused. Request a quote instead." },
      };
    }

    // Only items the Hub marks payable online, at the Hub's price and tax code.
    const shipSkus = new Set(physicalFulfillmentSkus(items));
    const lines: PreparedLine[] = [];
    const notPayable: string[] = [];
    for (const item of items) {
      const hub = payableHubItem(catalog, item.sku);
      const product = storeProducts.find((p) => p.id === item.productId);
      const decision = hub
        ? resolveStripeTaxCode({ sku: item.sku, category: product?.category ?? "" }, { hubTaxCodes: { [item.sku]: hub.taxCode as string } })
        : null;
      if (!hub || !decision?.ok) {
        notPayable.push(item.sku);
        continue;
      }
      // A client's negotiated price (set by DE) stands; otherwise the Hub's list price.
      const negotiated = overrides[item.productId] !== undefined;
      const unitPrice = negotiated ? item.unitPrice : (hub.unitPriceCents as number) / 100;
      const total = negotiated ? item.total : ((hub.unitPriceCents as number) * item.quantity) / 100;
      lines.push({ ...item, unitPrice, total, taxCode: decision.taxCode, ships: shipSkus.has(item.sku) });
    }
    if (notPayable.length > 0) {
      return {
        ok: false,
        status: 409,
        body: {
          code: "NOT_PAYABLE_ONLINE",
          quoteRequired: true,
          skus: notPayable,
          error: "These items are not open for online payment yet. Request a quote and Digerati Experts will confirm the price, tax and any shipping before anything is charged.",
        },
      };
    }
    const goodsCents = lines.reduce((sum, line) => sum + cents(line.total), 0);

    // Hardware: the Hub quotes shipping and each state fee before anything is charged.
    const hardwareLines = lines.filter((line) => line.ships);
    const hardware = hardwareLines.length > 0;
    let shipTo: ShipToInput | null = null;
    let shipping: HubShippingQuote | null = null;
    let chargeCodes: { shipping: string; fee: string } | null = null;
    if (hardware) {
      const parsed = parseShipTo(req.body?.shipTo);
      if ("error" in parsed) return { ok: false, status: 422, body: parsed };
      shipTo = parsed;
      const taxSource = storeTaxSource(env());
      if (taxSource === "stripe") {
        const codes = hardwareChargeTaxCodes(env());
        if (!codes.ok) {
          return {
            ok: false,
            status: 409,
            body: {
              code: "NOT_PAYABLE_ONLINE",
              quoteRequired: true,
              error: "Shipping is not set up for online sales tax yet. Request a quote for these items.",
            },
          };
        }
        chargeCodes = { shipping: codes.shipping, fee: codes.fee };
      }
      const requestQuote =
        deps.shippingQuote ?? (async (input: ShippingQuoteInput) => (await import("./integrations/hubShippingQuote")).requestHubShippingQuote(input));
      const result = await requestQuote({
        shipTo,
        billTo: billing.address,
        shippingMethod: text(req.body?.shippingMethod, 40) || null,
        lines: hardwareLines.map((line) => {
          const facts = lineFactsForSiteSku(line.sku, hubItemForSiteSku(catalog, line.sku));
          return {
            lineId: line.sku,
            sku: line.sku,
            description: line.name,
            quantity: line.quantity,
            unitAmountCents: cents(line.unitPrice),
            taxCategory: facts.taxCategory ?? "hardware",
            deviceClass: facts.deviceClass ?? "other",
            ...(facts.screenInches !== undefined ? { screenInches: facts.screenInches } : {}),
            ...(facts.batteryDesign ? { batteryDesign: facts.batteryDesign } : {}),
          };
        }),
      });
      if (!result.ok) {
        // CA/NY/MA/HI use the approved notice; other refusals keep the Hub wording.
        const error =
          result.code === "STATE_NOT_SERVED"
            ? buyerStateNotServedMessage({ blockedRegions: result.blockedRegions, hubError: result.message })
            : result.message;
        return {
          ok: false,
          status: result.status,
          body: {
            code: result.code,
            error,
            ...(result.blockedRegions ? { blockedRegions: result.blockedRegions } : {}),
            ...(result.code === "STATE_NOT_SERVED" ? {} : { quoteRequired: true }),
          },
        };
      }
      shipping = result.quote;
      if (!shipping.payable) {
        const needsMethod = shipping.holds.length > 0 && shipping.holds.every((h) => h === "shipping_method_required");
        return {
          ok: false,
          status: 409,
          body: {
            code: needsMethod ? "SHIPPING_METHOD_REQUIRED" : "SHIPPING_NOT_PAYABLE",
            quoteRequired: !needsMethod,
            error: needsMethod
              ? "Choose a shipping method."
              : "Shipping and fees cannot be confirmed for this order, so nothing was charged. Request a quote instead.",
            reasons: shipping.holds.map(describeHold),
            shipping: shippingView(shipping),
          },
        };
      }
    }

    const servedState = (shipTo ?? billing.address).state;
    if (isBlockedStoreState(servedState, env())) {
      return {
        ok: false,
        status: 409,
        body: {
          code: "STATE_NOT_SERVED",
          error: STORE_STATE_NOT_SERVED_MESSAGE,
          blockedRegions: [servedState.trim().toUpperCase()],
        },
      };
    }

    const subtotalCents = goodsCents + (shipping?.shippingCents ?? 0) + (shipping?.feeCents ?? 0);
    const supplied = Number(req.body?.subtotal);
    if (Number.isFinite(supplied) && cents(supplied) !== subtotalCents) {
      return { ok: false, status: 409, body: { code: "PRICE_CHANGED", error: "Prices changed. Review your cart before paying." } };
    }

    const chargedFees = (shipping?.fees ?? []).filter((fee) => fee.status === "charged" && fee.amountCents > 0);
    const tax = await quoteSalesTax({
      lines,
      shipping,
      chargeCodes,
      billedFees: chargedFees,
      address: shipTo ?? billing.address,
      addressSource: shipTo ? "shipping" : "billing",
      subtotalCents,
      catalog,
    });
    if (!tax.ok) return tax;

    // Warranty and preinstalled software documents join the list when hardware ships.
    const agreements = agreementsForCart({ hasHardware: hardware }, agreementList());
    return { ok: true, billing, lines, goodsCents, subtotalCents, hardware, shipTo, shipping, chargeCodes, tax: tax.tax, agreements };
  }

  function quoteBody(p: Extract<Prepared, { ok: true }>) {
    return {
      lines: p.lines.map((l) => ({
        productId: l.productId,
        sku: l.sku,
        name: l.name,
        quantity: l.quantity,
        unitPriceCents: cents(l.unitPrice),
        totalCents: cents(l.total),
      })),
      subtotalCents: p.subtotalCents,
      taxCents: p.tax.taxCents,
      totalCents: p.tax.totalCents,
      requiresShipping: p.hardware,
      shipping: p.shipping ? shippingView(p.shipping) : null,
      recommendedPayment: recommendedPaymentChoice(p.tax.totalCents, env()),
      achRecommendedFromCents: achRecommendedFromCents(env()),
      agreements: p.agreements.map((a) => ({ key: a.key, title: a.title, href: a.href, version: a.version })),
    };
  }

  async function quote(req: CheckoutRequest) {
    const open = availability();
    if (!open.ok) return open;
    const p = await prepare(req);
    if (!p.ok) return p;
    return { ok: true as const, status: 200, body: quoteBody(p) };
  }

  async function startCheckout(req: CheckoutRequest) {
    const open = availability();
    if (!open.ok) return open;
    const repo = await deps.repo();
    if (!repo) {
      return { ok: false as const, status: 503, body: { code: "DURABLE_DATABASE_REQUIRED", error: "Checkout is unavailable right now. Your cart is saved." } };
    }
    const p = await prepare(req);
    if (!p.ok) return p;

    const check = checkAgreementAcceptances(p.agreements, req.body?.acceptances);
    if (!check.ok) {
      return {
        ok: false as const,
        status: check.code === "AGREEMENTS_NOT_APPROVED" ? 503 : 400,
        body: {
          code: check.code,
          keys: check.keys,
          error:
            check.code === "AGREEMENTS_NOT_APPROVED"
              ? "Online payment opens once the store terms are published. Request a quote instead."
              : "Read and accept each document before placing the order.",
        },
      };
    }

    const choice: PaymentChoice = req.body?.paymentMethod === "card" ? "card" : req.body?.paymentMethod === "ach" ? "ach" : recommendedPaymentChoice(p.tax.totalCents, env());
    const at = now();
    const orderNumber = `ORD-${at.getTime().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
    const selection = req.body?.selection && typeof req.body.selection === "object"
      ? { path: text(req.body.selection.path, 80) || null, kit: text(req.body.selection.kit, 80) || null }
      : null;

    const order = await repo.createOrder(
      {
        orderNumber,
        userId: req.userId || null,
        clientId: req.user?.clientId || null,
        lineItems: orderLines(p),
        subtotal: money(p.subtotalCents),
        tax: money(p.tax.taxCents),
        total: money(p.tax.totalCents),
        billingEmail: p.billing.email,
        billingName: p.billing.name,
        billingCompany: p.billing.company,
        billingAddress: {
          line1: p.billing.address.line1,
          ...(p.billing.address.line2 ? { line2: p.billing.address.line2 } : {}),
          city: p.billing.address.city,
          state: p.billing.address.state,
          postalCode: p.billing.address.postalCode,
        },
        notes:
          `Sales tax quoted $${money(p.tax.taxCents)} by ${p.tax.source === "hub" ? "Hub tax quote" : "Stripe Tax"} (${p.tax.calculationId}); billing ${p.billing.address.city}, ${p.billing.address.state} ${p.billing.address.postalCode}; payment ${choice}.` +
          (p.shipping ? ` Shipping quote ${p.shipping.quoteId}: shipping $${money(p.shipping.shippingCents)}, fees $${money(p.shipping.feeCents)}; ship to ${p.shipTo?.city}, ${p.shipTo?.state}.` : ""),
      },
      { processor: "stripe", taxCalculationId: p.tax.calculationId, shipToAddress: p.shipTo, selection },
    );

    await repo.recordAcceptances(
      check.accepted.map((a) => ({
        orderId: order.id,
        agreementKey: a.key,
        agreementVersion: a.version,
        acceptedAt: at,
        userId: req.userId || null,
        // Server-side evidence only; nothing the browser sends is trusted for these.
        ipAddress: (req.ip || "").slice(0, 64) || null,
        userAgent: text(req.headers?.["user-agent"], 400) || null,
      })),
    );

    const token = deps.confirmationToken ? deps.confirmationToken(order.id) : null;
    const base = (deps.baseUrl ?? env().APP_URL ?? "https://digeratiexperts.com").replace(/\/+$/, "");
    const returnQuery = `orderId=${encodeURIComponent(order.id)}${token ? `&ct=${token}` : ""}`;

    try {
      const client = stripe();
      const customer = await client.request<{ id: string }>(
        "POST",
        "/v1/customers",
        {
          email: p.billing.email,
          name: p.billing.name,
          address: {
            line1: p.billing.address.line1,
            line2: p.billing.address.line2 || undefined,
            city: p.billing.address.city,
            state: p.billing.address.state,
            postal_code: p.billing.address.postalCode,
            country: "US",
          },
          ...(p.shipTo
            ? {
                shipping: {
                  name: p.billing.name,
                  address: {
                    line1: p.shipTo.line1,
                    line2: p.shipTo.line2 || undefined,
                    city: p.shipTo.city,
                    state: p.shipTo.state,
                    postal_code: p.shipTo.postalCode,
                    country: "US",
                  },
                },
              }
            : {}),
          metadata: { orderId: order.id, orderNumber, company: p.billing.company || undefined },
        },
        { idempotencyKey: `de-store-customer-${order.id}` },
      );

      const session = await client.request<{ id: string; url: string }>(
        "POST",
        "/v1/checkout/sessions",
        {
          mode: "payment",
          customer: customer.id,
          customer_update: { address: "never", name: "never" },
          client_reference_id: order.id,
          line_items: [
            ...p.lines.map((line) => ({
              quantity: line.quantity,
              price_data: {
                currency: "usd",
                unit_amount: cents(line.unitPrice),
                ...(p.tax.source === "stripe" ? { tax_behavior: "exclusive" } : {}),
                product_data: {
                  name: line.name.slice(0, 250),
                  ...(p.tax.source === "stripe" ? { tax_code: line.taxCode } : {}),
                  metadata: { sku: line.sku },
                },
              },
            })),
            // State delivery fees, each as the Hub's own separate line.
            ...chargedFeeLines(p).map((fee) => ({
              quantity: 1,
              price_data: {
                currency: "usd",
                unit_amount: fee.amountCents,
                ...(p.tax.source === "stripe" ? { tax_behavior: "exclusive" } : {}),
                product_data: {
                  name: fee.label.slice(0, 250),
                  ...(p.tax.source === "stripe" && p.chargeCodes ? { tax_code: p.chargeCodes.fee } : {}),
                  metadata: { feeLine: fee.lineId.slice(0, 200) },
                },
              },
            })),
            // When tax was quoted by the Hub, add it as a line so Stripe charges the quoted total.
            ...(p.tax.source === "hub" && p.tax.taxCents > 0
              ? [
                  {
                    quantity: 1,
                    price_data: {
                      currency: "usd",
                      unit_amount: p.tax.taxCents,
                      product_data: { name: "Sales tax", metadata: { taxSource: "hub" } },
                    },
                  },
                ]
              : []),
          ],
          ...(p.shipping?.selected
            ? {
                shipping_options: [
                  {
                    shipping_rate_data: {
                      type: "fixed_amount",
                      fixed_amount: { amount: p.shipping.shippingCents, currency: "usd" },
                      display_name: p.shipping.selected.label.slice(0, 100),
                      ...(p.tax.source === "stripe" && p.chargeCodes
                        ? { tax_behavior: "exclusive" as const, tax_code: p.chargeCodes.shipping }
                        : {}),
                    },
                  },
                ],
              }
            : {}),
          automatic_tax: { enabled: p.tax.source === "stripe" },
          payment_method_types: [choice === "ach" ? "us_bank_account" : "card"],
          ...(choice === "ach"
            ? { payment_method_options: { us_bank_account: { verification_method: "instant" } } }
            : {}),
          payment_intent_data: {
            description: `Digerati Experts order ${orderNumber}`,
            metadata: { orderId: order.id, orderNumber },
          },
          metadata: { orderId: order.id, orderNumber, taxSource: p.tax.source, taxCalculationId: p.tax.calculationId, ...(p.shipping ? { shippingQuoteId: p.shipping.quoteId } : {}) },
          success_url: `${base}/store/pay/complete?${returnQuery}`,
          cancel_url: `${base}/store/pay?cancelled=1`,
        },
        { idempotencyKey: `de-store-session-${order.id}` },
      );
      if (typeof session?.id !== "string" || typeof session?.url !== "string" || !session.url.startsWith("https://")) {
        throw new StripeApiError("Stripe returned no checkout link", 502, null, null);
      }
      await repo.setSession(order.id, session.id);
      console.info("[SECURITY] CHECKOUT_STARTED", {
        orderId: order.id,
        orderNumber,
        processor: "stripe",
        payment: choice,
        totalCents: p.tax.totalCents,
        userId: req.userId,
        clientId: req.user?.clientId,
      });
      return {
        ok: true as const,
        status: 200,
        body: { url: session.url, orderId: order.id, orderNumber, confirmationToken: token },
      };
    } catch (error) {
      await repo.markUnpaid(order.id, "pending", "Stripe checkout could not be started", now()).catch(() => undefined);
      console.error("[STRIPE CHECKOUT ERROR]", error instanceof Error ? error.message : String(error));
      return {
        ok: false as const,
        status: 502,
        body: { code: "PAYMENT_START_FAILED", error: "Payment could not be started. Nothing was charged. Try again in a moment." },
      };
    }
  }

  /** What the return page shows. Needs the confirmation token from the checkout redirect. */
  async function orderStatus(orderId: string, token: unknown) {
    if (!deps.isValidConfirmationToken || !deps.isValidConfirmationToken(orderId, token)) {
      return { ok: false as const, status: 404, body: { error: "Order not found" } };
    }
    const repo = await deps.repo();
    const order = repo ? await repo.getOrder(orderId) : null;
    if (!order || order.paymentMethod !== "stripe") return { ok: false as const, status: 404, body: { error: "Order not found" } };
    return { ok: true as const, status: 200, body: publicOrderView(order) };
  }

  async function handleWebhook(rawBody: Buffer | string, signatureHeader: string | undefined) {
    const config = stripeConfig(env());
    if (!config.ok) return { status: 503, body: { error: "Stripe is not configured" } };
    const payload = typeof rawBody === "string" ? rawBody : rawBody.toString("utf8");
    const check = verifyStripeSignature({
      payload,
      header: signatureHeader,
      secret: config.webhookSecret,
      nowSeconds: Math.floor(now().getTime() / 1000),
    });
    if (!check.ok) {
      console.warn("[SECURITY] STRIPE_WEBHOOK_REJECTED", { reason: check.reason });
      return { status: 400, body: { error: "Invalid signature" } };
    }

    let event: any;
    try {
      event = JSON.parse(payload);
    } catch {
      return { status: 400, body: { error: "Invalid payload" } };
    }
    if (event?.livemode === true) {
      console.warn("[SECURITY] STRIPE_LIVE_EVENT_IGNORED", { id: event?.id });
      return { status: 200, body: { received: true } };
    }
    const repo = await deps.repo();
    if (!repo) return { status: 503, body: { error: "Storage unavailable" } };
    const eventId = typeof event?.id === "string" ? event.id : "";
    if (eventId && (await repo.hasEvent(eventId))) return { status: 200, body: { received: true, duplicate: true } };

    const session = event?.data?.object ?? {};
    const orderId = typeof session.client_reference_id === "string" ? session.client_reference_id : session?.metadata?.orderId;
    let paidOrderId: string | null = null;

    switch (event?.type) {
      case "checkout.session.completed":
      case "checkout.session.async_payment_succeeded": {
        if (event.type === "checkout.session.completed" && session.payment_status !== "paid") {
          if (orderId) await repo.appendNote(orderId, "Bank payment submitted; waiting for it to clear", now());
          break;
        }
        paidOrderId = await markPaidFromSession(repo, orderId, session);
        break;
      }
      case "checkout.session.async_payment_failed":
        if (orderId) await repo.markUnpaid(orderId, "pending", "Bank payment failed; nothing was collected", now());
        break;
      case "checkout.session.expired":
        if (orderId) await repo.markUnpaid(orderId, "cancelled", "Checkout expired before payment", now());
        break;
      default:
        break;
    }

    if (eventId) await repo.recordEvent(eventId, String(event?.type || "unknown"), now());

    if (paidOrderId) {
      const onPaid =
        deps.onPaid ??
        (async (id: string) => (await import("./services/orderFulfillment")).fulfillPaidOrder(id));
      await onPaid(paidOrderId).catch((error) => console.error("[STRIPE PAID ORDER FULFILLMENT ERROR]", error));
    }
    return { status: 200, body: { received: true } };
  }

  async function markPaidFromSession(repo: StripeCheckoutRepo, orderId: string | undefined, session: any): Promise<string | null> {
    if (!orderId) return null;
    const order = await repo.getOrder(orderId);
    const payment = await repo.getPayment(orderId);
    if (!order || !payment) {
      console.warn("[STRIPE WEBHOOK] Paid session with no local order", { orderId });
      return null;
    }
    const subtotalCents = cents(Number(order.subtotal));
    const orderedLines = Array.isArray(order.lineItems) ? (order.lineItems as any[]) : [];
    const shippingOrdered = orderedLines.filter((l) => l?.kind === "shipping").reduce((sum, l) => sum + cents(Number(l?.total ?? 0)), 0);
    const sessionShipping = Number(session?.total_details?.amount_shipping ?? 0);
    const sessionSubtotal = Number(session?.amount_subtotal);
    const taxCents = Number(session?.total_details?.amount_tax ?? 0);
    const totalCents = Number(session?.amount_total);
    const paymentIntent = typeof session?.payment_intent === "string" ? session.payment_intent : "";
    const quotedTaxCents = cents(Number(order.tax));
    const taxSource = session?.metadata?.taxSource === "hub" ? "hub" : "stripe";
    // Stripe reports shipping beside the line items; accept the subtotal with or without it.
    // A Hub tax quote is charged as its own line, so Stripe's amount_tax may be zero and the
    // line-item subtotal includes the quoted tax.
    const subtotalOk =
      taxSource === "hub"
        ? sessionSubtotal === subtotalCents - shippingOrdered + quotedTaxCents || sessionSubtotal === subtotalCents + quotedTaxCents
        : sessionSubtotal === subtotalCents - shippingOrdered || sessionSubtotal === subtotalCents;
    const totalOk =
      Number.isSafeInteger(totalCents) &&
      (taxSource === "hub"
        ? totalCents === subtotalCents + quotedTaxCents
        : Number.isSafeInteger(taxCents) && totalCents === subtotalCents + taxCents);
    const reason =
      payment.sessionId !== session?.id
        ? "session_mismatch"
        : session?.currency !== "usd"
          ? "currency_mismatch"
          : !subtotalOk || sessionShipping !== shippingOrdered
            ? "subtotal_mismatch"
            : !totalOk
              ? "total_mismatch"
              : !/^pi_[A-Za-z0-9_]+$/.test(paymentIntent)
                ? "payment_intent_missing"
                : null;
    if (reason) {
      console.error("[SECURITY] PAYMENT_VERIFICATION_FAILED", { orderId, orderNumber: order.orderNumber, reason, processor: "stripe" });
      await repo.appendNote(orderId, `Payment received but not accepted automatically (${reason}); needs review`, now());
      return null;
    }
    const collectedTax = taxSource === "hub" ? quotedTaxCents : taxCents;
    const note =
      quotedTaxCents === collectedTax
        ? `Paid through Stripe; sales tax $${money(collectedTax)}`
        : `Paid through Stripe; sales tax $${money(collectedTax)} (quoted $${money(quotedTaxCents)})`;
    const changed = await repo.markPaid(orderId, { paymentId: paymentIntent, taxCents: collectedTax, totalCents, note, now: now() });
    if (!changed) return null;
    console.log("[SECURITY] ORDER_STATUS_CHANGED", { orderId, orderNumber: order.orderNumber, newStatus: "paid", triggeredBy: "stripe_webhook" });
    return orderId;
  }

  return { quote, startCheckout, orderStatus, handleWebhook, availability };
}

/** Buyer-safe view of an order: no addresses, notes or processor ids. */
export function publicOrderView(order: StoreOrder) {
  const notes = order.notes || "";
  const handoff = /hubHandoff:(\w+)/.exec(notes)?.[1] ?? null;
  const lines = Array.isArray(order.lineItems) ? (order.lineItems as any[]) : [];
  const status = String(order.status || "pending");
  const stage =
    status === "awaiting_payment"
      ? notes.includes("Bank payment submitted")
        ? "payment_clearing"
        : "awaiting_payment"
      : status === "pending"
        ? "payment_failed"
        : status === "cancelled"
          ? "cancelled"
          : status === "refunded"
            ? "refunded"
            : status === "paid" || status === "provisioning"
              ? "paid"
              : status === "processing"
                ? handoff === "failed"
                  ? "needs_attention"
                  : "in_fulfillment"
                : status === "completed"
                  ? "completed"
                  : "received";
  return {
    orderId: order.id,
    orderNumber: order.orderNumber,
    stage,
    subtotalCents: cents(Number(order.subtotal)),
    taxCents: cents(Number(order.tax)),
    totalCents: cents(Number(order.total)),
    paidAt: order.paidAt ? new Date(order.paidAt).toISOString() : null,
    lines: lines.map((l) => ({
      name: String(l?.name ?? l?.sku ?? "Item"),
      sku: String(l?.sku ?? ""),
      quantity: Number(l?.quantity ?? 1),
      totalCents: cents(Number(l?.total ?? 0)),
    })),
  };
}

/** Webhook route. Register before express.json() so the raw body reaches the signature check. */
export function registerStripeWebhook(app: Express, deps: StripeCheckoutDeps) {
  const service = createStripeCheckoutService(deps);
  app.post("/api/webhooks/stripe", express.raw({ type: "application/json", limit: "1mb" }), async (req, res) => {
    try {
      const result = await service.handleWebhook(req.body as Buffer, req.headers["stripe-signature"] as string | undefined);
      return res.status(result.status).json(result.body);
    } catch (error) {
      console.error("[STRIPE WEBHOOK ERROR]", error instanceof Error ? error.message : String(error));
      return res.status(500).json({ error: "Webhook processing failed" });
    }
  });
}

export function registerStoreStripeCheckout(
  app: Express,
  middleware: { auth: Middleware; requireBuyer: Middleware; rateLimit?: Middleware },
  deps: StripeCheckoutDeps,
) {
  const service = createStripeCheckoutService(deps);
  const guard = [middleware.rateLimit, middleware.auth, middleware.requireBuyer].filter(Boolean) as any[];

  app.get("/api/store/checkout/stripe/config", (_req, res) => {
    const open = service.availability();
    const env = deps.env ?? process.env;
    return res.json({
      enabled: open.ok,
      mode: open.ok ? "test" : null,
      achRecommendedFromCents: achRecommendedFromCents(env),
      agreements: agreementsForCart({ hasHardware: false }, deps.agreements ?? STORE_ORDER_AGREEMENTS).map((a) => ({
        key: a.key,
        title: a.title,
        href: a.href,
        version: a.version,
      })),
    });
  });

  app.post("/api/store/checkout/stripe/quote", guard, async (req: CheckoutRequest, res: Response) => {
    try {
      const result = await service.quote(req);
      return res.status(result.status).json(result.body);
    } catch (error) {
      console.error("[STRIPE QUOTE ERROR]", error instanceof Error ? error.message : String(error));
      return res.status(500).json({ error: "Could not price this cart. Try again." });
    }
  });

  app.post("/api/store/checkout/stripe", guard, async (req: CheckoutRequest, res: Response) => {
    try {
      const result = await service.startCheckout(req);
      return res.status(result.status).json(result.body);
    } catch (error) {
      console.error("[STRIPE CHECKOUT ROUTE ERROR]", error instanceof Error ? error.message : String(error));
      return res.status(500).json({ error: "Checkout failed. Nothing was charged." });
    }
  });

  app.get("/api/store/checkout/stripe/orders/:orderId", async (req, res) => {
    const result = await service.orderStatus(String(req.params.orderId || "").slice(0, 80), req.query.ct);
    return res.status(result.status).json(result.body);
  });
}
