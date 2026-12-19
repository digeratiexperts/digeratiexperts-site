import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { AlertTriangle, ArrowLeft, Building2, CreditCard, Landmark, Loader2, Lock, ShoppingCart, Truck } from "lucide-react";
import { DE_LOGO_REVERSE } from "@/lib/brandAssets";
import { useSEO } from "@/hooks/useSEO";
import { readStoreCart, type StoreCart } from "@/lib/storeCart";
import {
  EMPTY_SHIP,
  SALES_TAX_EXPLANATION,
  SALES_TAX_WITH_SHIPPING_EXPLANATION,
  feeExplanation,
  feeNote,
  formatCents,
  isStorePayEnabled,
  loadPayConfig,
  postPay,
  shipProblems,
  type PayConfig,
  type PayError,
  type PayQuote,
  type PayShippingMethod,
  type ShipFields,
} from "@/lib/storePay";

/*
 * /store/pay: pay for a store cart online (behind VITE_STORE_PAY and the
 * server's STORE_STRIPE_CHECKOUT, test mode only). The server prices the cart,
 * quotes tax for the billing address, and sends the buyer to Stripe's hosted
 * page; no card or bank details touch this site. The documents are accepted
 * here, before the order is placed.
 */

const QUOTE_PATH = "/solutions/request";
const SIGN_IN_PATH = "/portal/login?returnTo=%2Fstore%2Fpay";
const focusRing = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ec4899] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0b0a0f]";
const field =
  "mt-1 block w-full min-h-11 rounded-xl border border-white/15 bg-white/5 px-3 text-base text-white placeholder:text-white/40 " +
  "aria-[invalid=true]:border-[#f87171] " + focusRing;
const labelText = "text-sm font-semibold text-white/85";

const US_STATES = [
  "AL","AK","AZ","AR","CA","CO","CT","DE","DC","FL","GA","HI","ID","IL","IN","IA","KS","KY","LA","ME","MD","MA","MI","MN","MS","MO",
  "MT","NE","NV","NH","NJ","NM","NY","NC","ND","OH","OK","OR","PA","RI","SC","SD","TN","TX","UT","VT","VA","WA","WV","WI","WY",
];

type Billing = { name: string; email: string; company: string; line1: string; line2: string; city: string; state: string; postalCode: string };
const EMPTY_BILLING: Billing = { name: "", email: "", company: "", line1: "", line2: "", city: "", state: "", postalCode: "" };

export function billingProblems(b: Billing): Partial<Record<keyof Billing, string>> {
  const out: Partial<Record<keyof Billing, string>> = {};
  if (b.name.trim().length < 2) out.name = "Enter the name on the account.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(b.email.trim())) out.email = "Enter a valid email for the receipt.";
  if (!b.line1.trim()) out.line1 = "Enter the street address.";
  if (!b.city.trim()) out.city = "Enter the city.";
  if (!US_STATES.includes(b.state)) out.state = "Choose the state.";
  if (!/^\d{5}(-\d{4})?$/.test(b.postalCode.trim())) out.postalCode = "Enter a 5-digit ZIP code.";
  return out;
}

function Shell({ children }: { children: ReactNode }) {
  useEffect(() => {
    const canvas = document.getElementById("app-canvas");
    if (!canvas) return;
    const previous = canvas.style.backgroundColor;
    canvas.style.backgroundColor = "#0b0a0f";
    return () => {
      canvas.style.backgroundColor = previous;
    };
  }, []);
  return (
    <div data-store-payment="checkout" className="min-h-screen bg-[#0b0a0f] text-white">
      <header className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-5 sm:px-6">
        <Link href="/" aria-label="Digerati Experts home"><img className="buy-mark" src={DE_LOGO_REVERSE} alt="Digerati Experts" /></Link>
        <Link href="/store" className={`inline-flex min-h-11 items-center gap-2 rounded-lg px-2 text-sm font-semibold text-white/70 hover:text-white ${focusRing}`}>
          <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Back to the store
        </Link>
        <span className="inline-flex items-center gap-2 text-sm text-white/60">
          <Lock className="h-4 w-4" aria-hidden="true" /> Secure checkout
        </span>
      </header>
      <main id="main-content" className="mx-auto max-w-6xl px-4 pb-24 sm:px-6">{children}</main>
    </div>
  );
}

function Notice({ tone, title, children, action }: { tone: "info" | "error"; title: string; children?: ReactNode; action?: ReactNode }) {
  const color = tone === "error" ? "border-[#f87171]/40 bg-[#f87171]/10" : "border-white/15 bg-white/5";
  return (
    <div role={tone === "error" ? "alert" : "status"} className={`rounded-2xl border p-5 ${color}`}>
      <p className="flex items-start gap-2 font-semibold">
        {tone === "error" && <AlertTriangle className="mt-0.5 h-5 w-5 flex-none text-[#f87171]" aria-hidden="true" />}
        {title}
      </p>
      {children && <div className="mt-2 text-sm leading-relaxed text-white/75">{children}</div>}
      {action && <div className="mt-4 flex flex-wrap gap-3">{action}</div>}
    </div>
  );
}

const primaryButton =
  `inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#f97316] px-5 text-base font-bold text-[#0b0a0f] ` +
  `transition-colors hover:bg-[#fb923c] disabled:cursor-not-allowed disabled:bg-white/15 disabled:text-white/50 ${focusRing}`;
const secondaryLink =
  `inline-flex min-h-11 items-center justify-center rounded-xl border border-white/20 px-4 text-sm font-semibold text-white hover:bg-white/5 ${focusRing}`;

export default function StorePay() {
  useSEO({
    title: "Checkout | Digerati Experts",
    description: "Review your order, see sales tax for your address and pay securely.",
    canonical: "/store/pay",
    noIndex: true,
  });
  const [, navigate] = useLocation();
  const enabled = isStorePayEnabled();
  const cart = useMemo<StoreCart | null>(() => readStoreCart(), []);
  const cancelled = typeof window !== "undefined" && new URLSearchParams(window.location.search).get("cancelled") === "1";

  const [config, setConfig] = useState<PayConfig | null | "loading">("loading");
  const [billing, setBilling] = useState<Billing>(EMPTY_BILLING);
  const [problems, setProblems] = useState<Partial<Record<keyof Billing, string>>>({});
  const [quote, setQuote] = useState<PayQuote | null>(null);
  const [quoting, setQuoting] = useState(false);
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState<PayError | null>(null);
  const [method, setMethod] = useState<"ach" | "card">("card");
  const [accepted, setAccepted] = useState<Record<string, boolean>>({});
  // Hardware: the delivery address, and the shipping method when the Hub offers a choice.
  const [needsShipTo, setNeedsShipTo] = useState(false);
  const [ship, setShip] = useState<ShipFields>(EMPTY_SHIP);
  const [shipProblemsState, setShipProblems] = useState<Partial<Record<keyof ShipFields, string>>>({});
  const [shippingMethods, setShippingMethods] = useState<PayShippingMethod[]>([]);
  const [shippingMethod, setShippingMethod] = useState("");
  const errorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!enabled) navigate("/store", { replace: true });
  }, [enabled, navigate]);

  useEffect(() => {
    const controller = new AbortController();
    loadPayConfig(controller.signal).then((c) => !controller.signal.aborted && setConfig(c));
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (error) errorRef.current?.focus();
  }, [error]);

  // Any change to the address or cart invalidates the tax quote.
  const update = (key: keyof Billing, value: string) => {
    setBilling((b) => ({ ...b, [key]: value }));
    if (problems[key]) setProblems((p) => ({ ...p, [key]: undefined }));
    if (quote && key !== "name" && key !== "email" && key !== "company") setQuote(null);
  };

  const updateShip = (key: keyof ShipFields, value: string) => {
    setShip((s) => ({ ...s, [key]: value }));
    if (shipProblemsState[key]) setShipProblems((p) => ({ ...p, [key]: undefined }));
    if (quote) setQuote(null);
  };

  const requestBody = () => ({
    lineItems: cart?.lines ?? [],
    selection: cart?.selection ?? null,
    ...(needsShipTo
      ? {
          shipTo: { line1: ship.line1.trim(), line2: ship.line2.trim(), city: ship.city.trim(), state: ship.state, postalCode: ship.postalCode.trim(), country: "US" },
          ...(shippingMethod ? { shippingMethod } : {}),
        }
      : {}),
    billing: {
      name: billing.name.trim(),
      email: billing.email.trim(),
      company: billing.company.trim(),
      address: {
        line1: billing.line1.trim(),
        line2: billing.line2.trim(),
        city: billing.city.trim(),
        state: billing.state,
        postalCode: billing.postalCode.trim(),
        country: "US",
      },
    },
  });

  const onQuote = async (event: FormEvent) => {
    event.preventDefault();
    const found = billingProblems(billing);
    setProblems(found);
    if (Object.keys(found).length) {
      document.getElementById(`pay-${Object.keys(found)[0]}`)?.focus();
      return;
    }
    if (needsShipTo) {
      const shipFound = shipProblems(ship, US_STATES);
      setShipProblems(shipFound);
      if (Object.keys(shipFound).length) {
        document.getElementById(`ship-${Object.keys(shipFound)[0]}`)?.focus();
        return;
      }
    }
    setQuoting(true);
    setError(null);
    const result = await postPay<PayQuote>("/api/store/checkout/stripe/quote", requestBody());
    setQuoting(false);
    if (!result.ok) {
      // The cart has hardware: ask for a delivery address, and offer the Hub's shipping methods if it sent them.
      if (result.error.code === "SHIP_TO_REQUIRED") setNeedsShipTo(true);
      const offered = result.error.shipping?.methods;
      if (offered && offered.length > 0) setShippingMethods(offered);
      setError(result.error);
      return;
    }
    setQuote(result.data);
    setMethod(result.data.recommendedPayment);
    setAccepted({});
    if (result.data.requiresShipping) {
      setNeedsShipTo(true);
      setShippingMethods(result.data.shipping?.methods ?? []);
      if (result.data.shipping?.selected) setShippingMethod(result.data.shipping.selected.key);
    }
  };

  const agreements = quote?.agreements ?? (config && config !== "loading" ? config.agreements : []);
  const agreementsOpen = agreements.every((a) => Boolean(a.version));
  const allAccepted = agreements.every((a) => accepted[a.key]);

  const onPlace = async () => {
    if (!quote || !allAccepted || !agreementsOpen) return;
    setPlacing(true);
    setError(null);
    const result = await postPay<{ url: string }>("/api/store/checkout/stripe", {
      ...requestBody(),
      subtotal: quote.subtotalCents / 100,
      paymentMethod: method,
      acceptances: agreements.map((a) => ({ key: a.key, version: a.version })),
    });
    if (!result.ok) {
      setPlacing(false);
      setError(result.error);
      if (result.error.code === "PRICE_CHANGED") setQuote(null);
      return;
    }
    window.location.assign(result.data.url);
  };

  if (!enabled) return null;

  if (!cart) {
    return (
      <Shell>
        <section className="mx-auto max-w-xl py-16 text-center">
          <ShoppingCart className="mx-auto h-10 w-10 text-white/50" aria-hidden="true" />
          <h1 className="mt-4 text-3xl font-bold">Your cart is empty</h1>
          <p className="mt-3 text-white/70">Answer a few questions and we will build a plan with prices you can change, or browse the store.</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link href="/store/guide" className={`${secondaryLink} bg-white/5`}>Build your plan</Link>
            <Link href="/store" className={secondaryLink}>Browse the store</Link>
          </div>
        </section>
      </Shell>
    );
  }

  if (config === "loading") {
    return (
      <Shell>
        <div className="grid gap-6 py-10 lg:grid-cols-[1fr_380px]" aria-busy="true" aria-label="Loading checkout">
          <div className="h-96 animate-pulse rounded-2xl bg-white/5" />
          <div className="h-72 animate-pulse rounded-2xl bg-white/5" />
        </div>
      </Shell>
    );
  }

  if (!config || !config.enabled) {
    return (
      <Shell>
        <div className="mx-auto max-w-xl py-16">
          <Notice
            tone="info"
            title="Online payment is not open yet"
            action={<Link href={QUOTE_PATH} className={secondaryLink}>Request a quote</Link>}
          >
            Your cart is saved on this device. Send it as a quote request and we will follow up with a confirmed price.
          </Notice>
        </div>
      </Shell>
    );
  }

  const input = (key: keyof Billing, label: string, props: Record<string, unknown> = {}) => (
    <label className="block" htmlFor={`pay-${key}`}>
      <span className={labelText}>{label}</span>
      <input
        id={`pay-${key}`}
        className={field}
        value={billing[key]}
        onChange={(e) => update(key, e.target.value)}
        aria-invalid={problems[key] ? true : undefined}
        aria-describedby={problems[key] ? `pay-${key}-error` : undefined}
        {...props}
      />
      {problems[key] && (
        <span id={`pay-${key}-error`} className="mt-1 block text-sm text-[#fca5a5]">
          {problems[key]}
        </span>
      )}
    </label>
  );

  return (
    <Shell>
      <div className="py-6">
        <p className="text-sm font-semibold uppercase tracking-wide text-[#f97316]">Checkout</p>
        <h1 className="mt-1 text-3xl font-bold sm:text-4xl">Review and pay</h1>
        <ol className="buy-payment-flow" aria-label="Payment progress">
          <li aria-current={!quote ? "step" : undefined}>Billing and tax</li>
          <li aria-current={quote ? "step" : undefined}>Review order</li>
          <li>Payment on Stripe</li>
        </ol>
        {config.mode === "test" && (
          <p className="mt-3 inline-flex rounded-full border border-[#facc15]/40 bg-[#facc15]/10 px-3 py-1 text-sm font-semibold text-[#fde68a]">
            Test mode: no real payment is taken
          </p>
        )}
      </div>

      {cancelled && !error && (
        <div className="mb-6">
          <Notice tone="info" title="Checkout was cancelled">Nothing was charged. Your cart is still here.</Notice>
        </div>
      )}

      <div className="grid items-start gap-8 lg:grid-cols-[1fr_380px]">
        <div className="space-y-8">
          <form onSubmit={onQuote} noValidate aria-labelledby="pay-billing-heading" className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 sm:p-6">
            <h2 id="pay-billing-heading" className="flex items-center gap-2 text-xl font-bold">
              <Building2 className="h-5 w-5 text-white/60" aria-hidden="true" /> Billing details
            </h2>
            <p className="mt-1 text-sm text-white/65">{SALES_TAX_EXPLANATION}</p>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              {input("name", "Full name", { autoComplete: "name", required: true })}
              {input("email", "Email for the receipt", { type: "email", autoComplete: "email", inputMode: "email", required: true })}
              <div className="sm:col-span-2">{input("company", "Company (optional)", { autoComplete: "organization" })}</div>
              <div className="sm:col-span-2">{input("line1", "Street address", { autoComplete: "address-line1", required: true })}</div>
              <div className="sm:col-span-2">{input("line2", "Suite or unit (optional)", { autoComplete: "address-line2" })}</div>
              {input("city", "City", { autoComplete: "address-level2", required: true })}
              <div className="grid grid-cols-2 gap-4">
                <label className="block" htmlFor="pay-state">
                  <span className={labelText}>State</span>
                  <select
                    id="pay-state"
                    className={field}
                    value={billing.state}
                    onChange={(e) => update("state", e.target.value)}
                    autoComplete="address-level1"
                    aria-invalid={problems.state ? true : undefined}
                    aria-describedby={problems.state ? "pay-state-error" : undefined}
                  >
                    <option value="">Select</option>
                    {US_STATES.map((s) => (
                      <option key={s} value={s} className="text-black">{s}</option>
                    ))}
                  </select>
                  {problems.state && <span id="pay-state-error" className="mt-1 block text-sm text-[#fca5a5]">{problems.state}</span>}
                </label>
                {input("postalCode", "ZIP code", { autoComplete: "postal-code", inputMode: "numeric", required: true })}
              </div>
            </div>
            {needsShipTo && (
              <fieldset className="mt-8 border-t border-white/10 pt-6" aria-describedby="pay-ship-help">
                <legend className="flex items-center gap-2 text-xl font-bold">
                  <Truck className="h-5 w-5 text-white/60" aria-hidden="true" /> Delivery address
                </legend>
                <p id="pay-ship-help" className="mt-1 text-sm text-white/65">
                  This order includes hardware. {SALES_TAX_WITH_SHIPPING_EXPLANATION}
                </p>
                <button
                  type="button"
                  className={`mt-3 text-sm font-semibold text-[#fdba74] underline underline-offset-4 ${focusRing}`}
                  onClick={() => {
                    setShip({ line1: billing.line1, line2: billing.line2, city: billing.city, state: billing.state, postalCode: billing.postalCode });
                    if (quote) setQuote(null);
                  }}
                >
                  Same as the billing address
                </button>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  {(
                    [
                      ["line1", "Street address", "address-line1", "sm:col-span-2"],
                      ["line2", "Suite or unit (optional)", "address-line2", "sm:col-span-2"],
                      ["city", "City", "address-level2", ""],
                    ] as const
                  ).map(([key, label, auto, span]) => (
                    <label key={key} className={`block ${span}`} htmlFor={`ship-${key}`}>
                      <span className={labelText}>{label}</span>
                      <input
                        id={`ship-${key}`}
                        className={field}
                        value={ship[key]}
                        onChange={(e) => updateShip(key, e.target.value)}
                        autoComplete={`shipping ${auto}`}
                        aria-invalid={shipProblemsState[key] ? true : undefined}
                        aria-describedby={shipProblemsState[key] ? `ship-${key}-error` : undefined}
                      />
                      {shipProblemsState[key] && (
                        <span id={`ship-${key}-error`} className="mt-1 block text-sm text-[#fca5a5]">{shipProblemsState[key]}</span>
                      )}
                    </label>
                  ))}
                  <div className="grid grid-cols-2 gap-4">
                    <label className="block" htmlFor="ship-state">
                      <span className={labelText}>State</span>
                      <select
                        id="ship-state"
                        className={field}
                        value={ship.state}
                        onChange={(e) => updateShip("state", e.target.value)}
                        autoComplete="shipping address-level1"
                        aria-invalid={shipProblemsState.state ? true : undefined}
                        aria-describedby={shipProblemsState.state ? "ship-state-error" : undefined}
                      >
                        <option value="">Select</option>
                        {US_STATES.map((s) => (
                          <option key={s} value={s} className="text-black">{s}</option>
                        ))}
                      </select>
                      {shipProblemsState.state && <span id="ship-state-error" className="mt-1 block text-sm text-[#fca5a5]">{shipProblemsState.state}</span>}
                    </label>
                    <label className="block" htmlFor="ship-postalCode">
                      <span className={labelText}>ZIP code</span>
                      <input
                        id="ship-postalCode"
                        className={field}
                        value={ship.postalCode}
                        onChange={(e) => updateShip("postalCode", e.target.value)}
                        autoComplete="shipping postal-code"
                        inputMode="numeric"
                        aria-invalid={shipProblemsState.postalCode ? true : undefined}
                        aria-describedby={shipProblemsState.postalCode ? "ship-postalCode-error" : undefined}
                      />
                      {shipProblemsState.postalCode && (
                        <span id="ship-postalCode-error" className="mt-1 block text-sm text-[#fca5a5]">{shipProblemsState.postalCode}</span>
                      )}
                    </label>
                  </div>
                </div>
                {shippingMethods.length > 1 && (
                  <div role="radiogroup" aria-label="Shipping method" className="mt-5 grid gap-2">
                    {shippingMethods.map((m) => (
                      <label key={m.key} className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border p-3 ${shippingMethod === m.key ? "border-[#f97316] bg-[#f97316]/10" : "border-white/15"}`}>
                        <input
                          type="radio"
                          name="shipping-method"
                          value={m.key}
                          checked={shippingMethod === m.key}
                          onChange={() => {
                            setShippingMethod(m.key);
                            if (quote) setQuote(null);
                          }}
                          className={`h-5 w-5 accent-[#f97316] ${focusRing}`}
                        />
                        <span className="flex-1 text-sm font-semibold">{m.label}{m.transitDays ? ` (${m.transitDays} days)` : ""}</span>
                        <span className="text-sm tabular-nums">{formatCents(m.amountCents)}</span>
                      </label>
                    ))}
                  </div>
                )}
              </fieldset>
            )}
            {!quote && (
              <>
                <button type="submit" className={`${primaryButton} mt-6`} disabled={quoting}>
                  {quoting ? <><Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" /> Calculating</> : "Calculate tax and total"}
                </button>
                <p className="mt-3 text-xs leading-relaxed text-white/55">{SALES_TAX_EXPLANATION}</p>
              </>
            )}
          </form>

          {error && (
            <div ref={errorRef} tabIndex={-1} className="outline-none">
              <Notice
                tone="error"
                title={
                  error.code === "STATE_NOT_SERVED" || error.code === "TAX_QUOTE_ON_HOLD"
                    ? error.error
                    : error.code === "SHIPPING_METHOD_REQUIRED"
                      ? "Choose a shipping method"
                      : error.code === "SHIP_TO_REQUIRED"
                        ? "Where should we send it?"
                        : error.quoteRequired
                          ? "Some items need a quote"
                          : error.status === 401
                            ? "Sign in to pay online"
                            : "We could not continue"
                }
                action={
                  error.status === 401 ? (
                    <Link href={SIGN_IN_PATH} className={secondaryLink}>Sign in</Link>
                  ) : error.quoteRequired || error.status === 403 || error.code === "AGREEMENTS_NOT_APPROVED" ? (
                    <Link href={QUOTE_PATH} className={secondaryLink}>Request a quote</Link>
                  ) : undefined
                }
              >
                {error.code === "STATE_NOT_SERVED" || error.code === "TAX_QUOTE_ON_HOLD" ? null : <p>{error.error}</p>}
                {error.reasons && error.reasons.length > 0 && (
                  <ul className="mt-2 list-disc pl-5">
                    {error.reasons.map((reason) => (
                      <li key={reason}>{reason}</li>
                    ))}
                  </ul>
                )}
                {error.shipping && error.shipping.fees.length > 0 && (
                  <ul className="mt-2 space-y-1">
                    {error.shipping.fees.map((fee) => (
                      <li key={fee.label + fee.region}>
                        {fee.label}: {fee.status === "charged" ? formatCents(fee.amountCents) : feeNote(fee.status)}
                        {feeExplanation(fee) ? <p className="mt-1 text-xs leading-relaxed text-white/70">{feeExplanation(fee)}</p> : null}
                      </li>
                    ))}
                  </ul>
                )}
                {error.skus && error.skus.length > 0 && <p className="mt-1">Items: {error.skus.join(", ")}</p>}
              </Notice>
            </div>
          )}

          {quote && (
            <>
              <fieldset className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 sm:p-6">
                <legend className="px-1 text-xl font-bold">How would you like to pay?</legend>
                <div className="mt-3 grid gap-3">
                  {([
                    {
                      id: "ach" as const,
                      icon: <Landmark className="h-5 w-5" aria-hidden="true" />,
                      title: "Bank account (ACH)",
                      body: "Pay from a US bank account. Bank payments usually clear in a few business days.",
                    },
                    {
                      id: "card" as const,
                      icon: <CreditCard className="h-5 w-5" aria-hidden="true" />,
                      title: "Credit or debit card",
                      body: "Confirmed right away.",
                    },
                  ]).map((option) => (
                    <label
                      key={option.id}
                      className={`flex min-h-16 cursor-pointer items-start gap-3 rounded-xl border p-4 transition-colors ${
                        method === option.id ? "border-[#f97316] bg-[#f97316]/10" : "border-white/15 hover:bg-white/5"
                      }`}
                    >
                      <input
                        type="radio"
                        name="pay-method"
                        value={option.id}
                        checked={method === option.id}
                        onChange={() => setMethod(option.id)}
                        className={`mt-1 h-5 w-5 accent-[#f97316] ${focusRing}`}
                      />
                      <span>
                        <span className="flex flex-wrap items-center gap-2 font-semibold">
                          {option.icon} {option.title}
                          {quote.recommendedPayment === option.id && option.id === "ach" && (
                            <span className="rounded-full bg-[#22c55e]/15 px-2 py-0.5 text-xs font-bold text-[#86efac]">Recommended for this order</span>
                          )}
                        </span>
                        <span className="mt-1 block text-sm text-white/70">{option.body}</span>
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>

              <fieldset className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 sm:p-6">
                <legend className="px-1 text-xl font-bold">Agreements</legend>
                {!agreementsOpen ? (
                  <div className="mt-3">
                    <Notice tone="info" title="Online payment opens once the store terms are published">
                      You can send this cart as a quote request in the meantime.
                    </Notice>
                  </div>
                ) : (
                  <div className="mt-3 space-y-3">
                    <p className="text-sm text-white/70">Open and read each document. The boxes start unchecked.</p>
                    {agreements.map((a) => (
                      <div key={a.key} className="flex items-start gap-3 rounded-xl border border-white/10 p-4">
                        <input
                          id={`agree-${a.key}`}
                          type="checkbox"
                          checked={Boolean(accepted[a.key])}
                          onChange={(e) => setAccepted((prev) => ({ ...prev, [a.key]: e.target.checked }))}
                          className={`mt-1 h-5 w-5 accent-[#f97316] ${focusRing}`}
                        />
                        <label htmlFor={`agree-${a.key}`} className="text-sm leading-relaxed">
                          I agree to the{" "}
                          <a href={a.href} target="_blank" rel="noopener" className={`font-semibold text-[#fdba74] underline underline-offset-4 ${focusRing}`}>
                            {a.title}
                            <span className="sr-only"> (opens in a new tab)</span>
                          </a>
                          .
                        </label>
                      </div>
                    ))}
                  </div>
                )}
              </fieldset>
            </>
          )}
        </div>

        <aside aria-labelledby="pay-summary-heading" className="rounded-2xl border border-white/10 bg-white/[0.04] p-5 sm:p-6 lg:sticky lg:top-6">
          <h2 id="pay-summary-heading" className="text-xl font-bold">Order summary</h2>
          {quote ? (
            <>
              <ul className="mt-4 divide-y divide-white/10">
                {quote.lines.map((line) => (
                  <li key={line.productId} className="flex justify-between gap-4 py-3 text-sm">
                    <span>
                      <span className="block font-semibold">{line.name}</span>
                      <span className="text-white/60">Qty {line.quantity} x {formatCents(line.unitPriceCents)}</span>
                    </span>
                    <span className="font-semibold tabular-nums">{formatCents(line.totalCents)}</span>
                  </li>
                ))}
              </ul>
              <dl className="mt-2 space-y-2 border-t border-white/10 pt-4 text-sm">
                <div className="flex justify-between">
                  <dt className="text-white/70">{quote.shipping ? "Items" : "Subtotal"}</dt>
                  <dd className="tabular-nums">{formatCents(quote.shipping ? quote.lines.reduce((sum, l) => sum + l.totalCents, 0) : quote.subtotalCents)}</dd>
                </div>
                {quote.shipping?.selected && (
                  <div className="flex justify-between">
                    <dt className="text-white/70">Shipping ({quote.shipping.selected.label})</dt>
                    <dd className="tabular-nums">{formatCents(quote.shipping.shippingCents)}</dd>
                  </div>
                )}
                {quote.shipping?.fees.map((fee) => (
                  <div key={fee.label + fee.region} className="space-y-1">
                    <div className="flex justify-between gap-4">
                      <dt className="text-white/70">{fee.label}</dt>
                      <dd className="text-right tabular-nums">
                        {fee.status === "charged" ? formatCents(fee.amountCents) : <span className="text-xs text-white/60">{feeNote(fee.status)}</span>}
                      </dd>
                    </div>
                    {feeExplanation(fee) ? <p className="text-xs leading-relaxed text-white/50">{feeExplanation(fee)}</p> : null}
                  </div>
                ))}
                <div className="flex justify-between"><dt className="text-white/70">Sales tax</dt><dd className="tabular-nums">{formatCents(quote.taxCents)}</dd></div>
                <p className="text-xs leading-relaxed text-white/50">{quote.shipping ? SALES_TAX_WITH_SHIPPING_EXPLANATION : SALES_TAX_EXPLANATION}</p>
                <div className="flex justify-between border-t border-white/10 pt-3 text-lg font-bold"><dt>Total</dt><dd className="tabular-nums">{formatCents(quote.totalCents)}</dd></div>
              </dl>
              <button type="button" onClick={onPlace} className={`${primaryButton} mt-6`} disabled={placing || !allAccepted || !agreementsOpen} aria-describedby="pay-place-help">
                {placing ? <><Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" /> Opening secure payment</> : "I agree and place order"}
              </button>
              <p id="pay-place-help" className="mt-3 text-xs leading-relaxed text-white/60">
                You will finish payment on Stripe's secure page. Your card or bank details never reach our site.
              </p>
            </>
          ) : (
            <p className="mt-3 text-sm text-white/70">
              {cart.lines.length} {cart.lines.length === 1 ? "item" : "items"} in your cart. Enter your billing details to see prices, sales tax and the total.
            </p>
          )}
        </aside>
      </div>
      <span className="sr-only" aria-live="polite">{quoting ? "Calculating total" : quote ? `Total ${formatCents(quote.totalCents)}` : ""}</span>
    </Shell>
  );
}
