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
import { parseStripeTaxCodes, resolveStripeTaxCode } from "@shared/stripeTaxCodes";
import {
  autoRenewPayNowDecision,
  billingAddressValue,
  canonicalCheckoutTotal,
  canonicalizeCheckoutLineItems,
  physicalFulfillmentSkus,
  recurringCheckoutSkus,
  type CanonicalCheckoutLineItem,
} from "./secureStoreCheckout";
import { createStripeClient, stripeConfig, StripeApiError, type StripeClient } from "./payments/stripeApi";
import { verifyStripeSignature } from "./payments/stripeSignature";
import { quoteStripeTax, type StripeTaxQuote } from "./payments/stripeTax";
import type { StripeCheckoutRepo } from "./storeStripeRepo";

/**
 * Store checkout through Stripe (hosted Checkout), test mode only.
 *
 * Off unless STORE_STRIPE_CHECKOUT is on and test keys are set. The server
 * prices the cart from the catalog, quotes tax with Stripe Tax, records the
 * buyer's acceptance of the store documents, creates the order, and sends the
 * buyer to Stripe. Only a signed Stripe webhook marks an order paid; the paid
 * order then goes to the Hub through the paid-order outbox like any other.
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

export function isStripeCheckoutEnabled(env: NodeJS.ProcessEnv = process.env): boolean {
  const raw = (env.STORE_STRIPE_CHECKOUT || "").trim().toLowerCase();
  return raw === "1" || raw === "true" || raw === "on";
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
  /** Per-SKU Stripe tax codes from the Hub catalog, when it carries them. */
  hubTaxCodes?: () => Promise<Record<string, string>>;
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

type Prepared =
  | {
      ok: true;
      billing: BillingInput;
      lines: Array<CanonicalCheckoutLineItem & { taxCode: string }>;
      subtotalCents: number;
      tax: Extract<StripeTaxQuote, { ok: true }>;
      agreements: StoreOrderAgreement[];
    }
  | { ok: false; status: number; body: Record<string, unknown> };

export function createStripeCheckoutService(deps: StripeCheckoutDeps) {
  const env = () => deps.env ?? process.env;
  const now = () => (deps.now ?? (() => new Date()))();
  const stripe = () => deps.stripe ?? createStripeClient({ env: env() });
  const agreementList = () => deps.agreements ?? STORE_ORDER_AGREEMENTS;

  function availability(): { ok: true } | { ok: false; status: number; body: Record<string, unknown> } {
    if (!isStripeCheckoutEnabled(env())) return { ok: false, status: 404, body: { code: "STRIPE_CHECKOUT_OFF", error: "Online payment is not open yet." } };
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
    const physical = physicalFulfillmentSkus(items);
    if (physical.length > 0) {
      return {
        ok: false,
        status: 409,
        body: {
          code: "PHYSICAL_FULFILLMENT_REQUIRED",
          quoteRequired: true,
          skus: physical,
          error: "Hardware needs shipping and fees from our fulfillment system before payment. Request a quote for these items.",
        },
      };
    }

    const subtotal = canonicalCheckoutTotal(items);
    const supplied = Number(req.body?.subtotal);
    if (Number.isFinite(supplied) && cents(supplied) !== cents(subtotal)) {
      return { ok: false, status: 409, body: { code: "PRICE_CHANGED", error: "Prices changed. Review your cart before paying." } };
    }

    const hubTaxCodes = deps.hubTaxCodes ? await deps.hubTaxCodes().catch(() => ({})) : {};
    const categoryCodes = parseStripeTaxCodes(env().STRIPE_TAX_CODES_JSON);
    const lines: Array<CanonicalCheckoutLineItem & { taxCode: string }> = [];
    const untaxable: string[] = [];
    for (const item of items) {
      const product = storeProducts.find((p) => p.id === item.productId);
      const decision = resolveStripeTaxCode({ sku: item.sku, category: product?.category ?? "" }, { hubTaxCodes, categoryCodes });
      if (!decision.ok) untaxable.push(item.sku);
      else lines.push({ ...item, taxCode: decision.taxCode });
    }
    if (untaxable.length > 0) {
      return {
        ok: false,
        status: 409,
        body: {
          code: "TAX_CODE_REQUIRED",
          quoteRequired: true,
          skus: untaxable,
          error: "These items are not set up for online sales tax yet. Request a quote for them.",
        },
      };
    }

    const tax = await quoteStripeTax(stripe(), {
      lines: lines.map((line) => ({
        reference: line.sku,
        amountCents: cents(line.total),
        quantity: line.quantity,
        taxCode: line.taxCode,
      })),
      address: billing.address,
      addressSource: "billing",
    });
    if (!tax.ok) return { ok: false, status: 503, body: { code: tax.code, error: tax.error } };

    const agreements = agreementsForCart({ hasHardware: false }, agreementList());
    return { ok: true, billing, lines, subtotalCents: cents(subtotal), tax, agreements };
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
        lineItems: p.lines.map(({ taxCode: _taxCode, ...line }) => line),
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
        notes: `Sales tax quoted $${money(p.tax.taxCents)} by Stripe Tax (${p.tax.calculationId}); billing ${p.billing.address.city}, ${p.billing.address.state} ${p.billing.address.postalCode}; payment ${choice}.`,
      },
      { processor: "stripe", taxCalculationId: p.tax.calculationId, shipToAddress: null, selection },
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
          line_items: p.lines.map((line) => ({
            quantity: line.quantity,
            price_data: {
              currency: "usd",
              unit_amount: cents(line.unitPrice),
              tax_behavior: "exclusive",
              product_data: { name: line.name.slice(0, 250), tax_code: line.taxCode, metadata: { sku: line.sku } },
            },
          })),
          automatic_tax: { enabled: true },
          payment_method_types: [choice === "ach" ? "us_bank_account" : "card"],
          ...(choice === "ach"
            ? { payment_method_options: { us_bank_account: { verification_method: "instant" } } }
            : {}),
          payment_intent_data: {
            description: `Digerati Experts order ${orderNumber}`,
            metadata: { orderId: order.id, orderNumber },
          },
          metadata: { orderId: order.id, orderNumber, taxCalculationId: p.tax.calculationId },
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
    const taxCents = Number(session?.total_details?.amount_tax ?? 0);
    const totalCents = Number(session?.amount_total);
    const reason =
      payment.sessionId !== session?.id
        ? "session_mismatch"
        : session?.currency !== "usd"
          ? "currency_mismatch"
          : Number(session?.amount_subtotal) !== subtotalCents
            ? "subtotal_mismatch"
            : !Number.isSafeInteger(taxCents) || !Number.isSafeInteger(totalCents) || totalCents !== subtotalCents + taxCents
              ? "total_mismatch"
              : null;
    if (reason) {
      console.error("[SECURITY] PAYMENT_VERIFICATION_FAILED", { orderId, orderNumber: order.orderNumber, reason, processor: "stripe" });
      await repo.appendNote(orderId, `Payment received but not accepted automatically (${reason}); needs review`, now());
      return null;
    }
    const quotedTaxCents = cents(Number(order.tax));
    const note =
      quotedTaxCents === taxCents
        ? `Paid through Stripe; sales tax $${money(taxCents)}`
        : `Paid through Stripe; sales tax $${money(taxCents)} (quoted $${money(quotedTaxCents)})`;
    const paymentId = typeof session.payment_intent === "string" ? session.payment_intent : null;
    const changed = await repo.markPaid(orderId, { paymentId, taxCents, totalCents, note, now: now() });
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
