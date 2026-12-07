/** Client side of the Stripe store checkout. Every amount is in cents and comes from the server. */

export const STORE_PAY_PATH = "/store/pay";
export const STORE_PAY_COMPLETE_PATH = "/store/pay/complete";

export function isStorePayEnabled(env: Record<string, unknown> = import.meta.env as any): boolean {
  const raw = String(env?.VITE_STORE_PAY ?? "").trim().toLowerCase();
  return raw === "1" || raw === "true" || raw === "on";
}

export interface PayAgreement {
  key: string;
  title: string;
  href: string;
  version: string | null;
}

export interface PayConfig {
  enabled: boolean;
  mode: "test" | null;
  achRecommendedFromCents: number;
  agreements: PayAgreement[];
}

export interface PayQuoteLine {
  productId: string;
  sku: string;
  name: string;
  quantity: number;
  unitPriceCents: number;
  totalCents: number;
}

export interface PayShippingMethod {
  key: string;
  label: string;
  amountCents: number;
  transitDays?: string;
}

/** The Hub's shipping quote: the shipping charge and each state fee as its own line. */
export interface PayShipping {
  quoteId: string;
  expiresAt: string;
  methods: PayShippingMethod[];
  selected: PayShippingMethod | null;
  shippingCents: number;
  fees: Array<{ label: string; region: string; status: string; amountCents: number }>;
  feeCents: number;
  totalCents: number;
  payable: boolean;
}

export interface PayQuote {
  lines: PayQuoteLine[];
  requiresShipping: boolean;
  shipping: PayShipping | null;
  subtotalCents: number;
  taxCents: number;
  totalCents: number;
  recommendedPayment: "ach" | "card";
  achRecommendedFromCents: number;
  agreements: PayAgreement[];
}

export interface PayError {
  status: number;
  code: string | null;
  error: string;
  skus?: string[];
  quoteRequired?: boolean;
  /** Plain reasons a shipping quote cannot be charged. */
  reasons?: string[];
  /** The Hub's quote, present when the quote could not be charged, so the page can still show it. */
  shipping?: PayShipping;
}

export interface ShipFields {
  line1: string;
  line2: string;
  city: string;
  state: string;
  postalCode: string;
}

export const EMPTY_SHIP: ShipFields = { line1: "", line2: "", city: "", state: "", postalCode: "" };

export function shipProblems(s: ShipFields, states: readonly string[]): Partial<Record<keyof ShipFields, string>> {
  const out: Partial<Record<keyof ShipFields, string>> = {};
  if (!s.line1.trim()) out.line1 = "Enter the delivery street address.";
  if (!s.city.trim()) out.city = "Enter the delivery city.";
  if (!states.includes(s.state)) out.state = "Choose the delivery state.";
  if (!/^\d{5}(-\d{4})?$/.test(s.postalCode.trim())) out.postalCode = "Enter a 5-digit delivery ZIP code.";
  return out;
}

/** What a fee line says when the Hub did not charge it. */
export function feeNote(status: string): string {
  switch (status) {
    case "charged":
      return "";
    case "exempt_buyer":
      return "Not charged: tax exempt";
    case "below_threshold":
      return "Not charged: order is under the minimum";
    default:
      return "Not charged";
  }
}

export type OrderStage =
  | "awaiting_payment"
  | "payment_clearing"
  | "payment_failed"
  | "paid"
  | "in_fulfillment"
  | "needs_attention"
  | "completed"
  | "cancelled"
  | "refunded"
  | "received";

export interface PayOrderView {
  orderId: string;
  orderNumber: string;
  stage: OrderStage;
  subtotalCents: number;
  taxCents: number;
  totalCents: number;
  paidAt: string | null;
  lines: Array<{ name: string; sku: string; quantity: number; totalCents: number }>;
}

export const STAGE_COPY: Record<OrderStage, { title: string; body: string; tone: "good" | "wait" | "bad" }> = {
  awaiting_payment: { title: "Waiting for payment", body: "We have not received a payment confirmation yet. This page updates on its own.", tone: "wait" },
  payment_clearing: {
    title: "Bank payment submitted",
    body: "Bank payments usually clear in a few business days. We start work once it clears and email you when it does.",
    tone: "wait",
  },
  payment_failed: { title: "Payment did not go through", body: "Nothing was collected. You can try again from your cart.", tone: "bad" },
  paid: { title: "Payment received", body: "Thank you. Your order is confirmed and is on its way to our team.", tone: "good" },
  in_fulfillment: { title: "Order confirmed", body: "Our team has your order. You can follow it in the Client Portal.", tone: "good" },
  needs_attention: { title: "Order confirmed", body: "Payment is complete. Our team is reviewing a detail on the order and will contact you.", tone: "good" },
  completed: { title: "Order complete", body: "Everything on this order is done.", tone: "good" },
  cancelled: { title: "Checkout closed", body: "This checkout expired before payment. Nothing was collected.", tone: "bad" },
  refunded: { title: "Order refunded", body: "This order was refunded.", tone: "bad" },
  received: { title: "Order received", body: "We have your order.", tone: "good" },
};

export function formatCents(cents: number): string {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format((Number(cents) || 0) / 100);
}

async function readError(response: Response): Promise<PayError> {
  const body: any = await response.json().catch(() => ({}));
  return {
    status: response.status,
    code: typeof body.code === "string" ? body.code : null,
    error:
      typeof body.error === "string"
        ? body.error
        : response.status === 401
          ? "Sign in to pay online."
          : response.status === 403
            ? "Your account cannot pay online yet. Request a quote instead."
            : "Something went wrong. Nothing was charged.",
    skus: Array.isArray(body.skus) ? body.skus : undefined,
    quoteRequired: body.quoteRequired === true,
    reasons: Array.isArray(body.reasons) ? body.reasons.filter((r: unknown): r is string => typeof r === "string") : undefined,
    shipping: body.shipping && typeof body.shipping === "object" ? (body.shipping as PayShipping) : undefined,
  };
}

export async function loadPayConfig(signal?: AbortSignal): Promise<PayConfig | null> {
  try {
    const response = await fetch("/api/store/checkout/stripe/config", { credentials: "include", signal });
    if (!response.ok) return null;
    return (await response.json()) as PayConfig;
  } catch {
    return null;
  }
}

export async function postPay<T>(path: string, body: unknown, signal?: AbortSignal): Promise<{ ok: true; data: T } | { ok: false; error: PayError }> {
  try {
    const response = await fetch(path, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal,
    });
    if (!response.ok) return { ok: false, error: await readError(response) };
    return { ok: true, data: (await response.json()) as T };
  } catch (error: any) {
    if (error?.name === "AbortError") throw error;
    return { ok: false, error: { status: 0, code: "NETWORK", error: "We could not reach the store. Check your connection and try again." } };
  }
}

export async function loadOrderView(orderId: string, token: string, signal?: AbortSignal): Promise<PayOrderView | null> {
  try {
    const response = await fetch(
      `/api/store/checkout/stripe/orders/${encodeURIComponent(orderId)}?ct=${encodeURIComponent(token)}`,
      { credentials: "include", signal },
    );
    if (!response.ok) return null;
    return (await response.json()) as PayOrderView;
  } catch {
    return null;
  }
}

/** Stages that can still change on their own, so the return page keeps checking. */
export function stageIsSettling(stage: OrderStage): boolean {
  return stage === "awaiting_payment" || stage === "paid";
}
