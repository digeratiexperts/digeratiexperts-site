import { useEffect, useState } from "react";
import { Link } from "wouter";
import { CheckCircle2, Clock, Loader2, XCircle } from "lucide-react";
import { DE_LOGO_REVERSE } from "@/lib/brandAssets";
import { useSEO } from "@/hooks/useSEO";
import { clearStoreCart } from "@/lib/storeCart";
import { formatCents, loadOrderView, STAGE_COPY, stageIsSettling, type PayOrderView } from "@/lib/storePay";

/*
 * /store/pay/complete: where Stripe sends the buyer back. The order is only
 * marked paid by the signed webhook, so this page reads the order and keeps
 * checking for a short while instead of trusting the redirect.
 */

const POLL_MS = 4000;
const POLL_FOR_MS = 2 * 60 * 1000;
const focusRing = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ec4899] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0b0a0f]";
const button = `inline-flex min-h-11 items-center justify-center rounded-xl border border-white/20 px-4 text-sm font-semibold text-white hover:bg-white/5 ${focusRing}`;

export default function StorePayComplete() {
  useSEO({ title: "Order status | Digerati Experts", description: "Your order status.", canonical: "/store/pay/complete", noIndex: true });
  const params = typeof window !== "undefined" ? new URLSearchParams(window.location.search) : new URLSearchParams();
  const orderId = params.get("orderId") || "";
  const token = params.get("ct") || "";
  const [view, setView] = useState<PayOrderView | null | "loading">("loading");

  useEffect(() => {
    const canvas = document.getElementById("app-canvas");
    const previous = canvas?.style.backgroundColor ?? "";
    if (canvas) canvas.style.backgroundColor = "#0b0a0f";
    return () => {
      if (canvas) canvas.style.backgroundColor = previous;
    };
  }, []);

  useEffect(() => {
    if (!orderId || !token) {
      setView(null);
      return;
    }
    const controller = new AbortController();
    const started = Date.now();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const tick = async () => {
      const next = await loadOrderView(orderId, token, controller.signal);
      if (controller.signal.aborted) return;
      setView(next);
      if (next && next.stage !== "awaiting_payment" && next.stage !== "payment_failed" && next.stage !== "cancelled") clearStoreCart();
      if (next && stageIsSettling(next.stage) && Date.now() - started < POLL_FOR_MS) timer = setTimeout(tick, POLL_MS);
    };
    void tick();
    return () => {
      controller.abort();
      if (timer) clearTimeout(timer);
    };
  }, [orderId, token]);

  return (
    <div data-store-payment="receipt" className="min-h-screen bg-[#0b0a0f] px-4 py-16 text-white sm:px-6">
      <header className="mx-auto mb-8 max-w-2xl print:hidden">
        <Link href="/" aria-label="Digerati Experts home"><img className="buy-mark" src={DE_LOGO_REVERSE} alt="Digerati Experts" /></Link>
      </header>
      <main id="main-content" className="mx-auto max-w-2xl">
        {view === "loading" ? (
          <div role="status" className="flex items-center gap-3 text-white/80">
            <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" /> Checking your order
          </div>
        ) : !view ? (
          <section className="buy-order-help">
            <h1 className="text-3xl font-bold">{orderId && token ? "We couldn’t open this order" : "Looking for a receipt?"}</h1>
            <p className="mt-3 text-white/70">
              If you paid, look for the order number in your receipt email. Sign in to the Client Portal to check the order before trying another payment.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/portal" className={button}>Open the Client Portal</Link>
              <Link href="/store" className={button}>Back to the store</Link>
            </div>
          </section>
        ) : (
          <section aria-labelledby="order-heading">
            {(() => {
              const copy = STAGE_COPY[view.stage];
              const Icon = copy.tone === "good" ? CheckCircle2 : copy.tone === "wait" ? Clock : XCircle;
              const color = copy.tone === "good" ? "text-[#4ade80]" : copy.tone === "wait" ? "text-[#facc15]" : "text-[#f87171]";
              return (
                <div role="status" aria-live="polite">
                  <Icon className={`h-12 w-12 ${color}`} aria-hidden="true" />
                  <h1 id="order-heading" className="mt-4 text-3xl font-bold">{copy.title}</h1>
                  <p className="mt-3 text-white/75">{copy.body}</p>
                </div>
              );
            })()}
            <div className="buy-receipt mt-8 rounded-2xl border border-white/10 bg-white/[0.04] p-5 sm:p-6">
              <p className="text-sm text-white/60">Order number</p>
              <p className="text-lg font-bold tracking-wide">{view.orderNumber}</p>
              <ul className="mt-4 divide-y divide-white/10">
                {view.lines.map((line) => (
                  <li key={`${line.sku}-${line.name}`} className="flex justify-between gap-4 py-3 text-sm">
                    <span>{line.name} <span className="text-white/60">x {line.quantity}</span></span>
                    <span className="tabular-nums">{formatCents(line.totalCents)}</span>
                  </li>
                ))}
              </ul>
              <dl className="mt-2 space-y-2 border-t border-white/10 pt-4 text-sm">
                <div className="flex justify-between"><dt className="text-white/70">Subtotal</dt><dd className="tabular-nums">{formatCents(view.subtotalCents)}</dd></div>
                <div className="flex justify-between"><dt className="text-white/70">Sales tax</dt><dd className="tabular-nums">{formatCents(view.taxCents)}</dd></div>
                <div className="flex justify-between border-t border-white/10 pt-3 text-base font-bold"><dt>Total</dt><dd className="tabular-nums">{formatCents(view.totalCents)}</dd></div>
              </dl>
            </div>
            <div className="mt-8 flex flex-wrap gap-3">
              {view.stage === "payment_failed" || view.stage === "cancelled" ? (
                <Link href="/store/pay" className={button}>Return to your cart</Link>
              ) : (
                <Link href="/portal" className={button}>Follow it in the Client Portal</Link>
              )}
              <Link href="/store" className={button}>Back to the store</Link>
              <button type="button" className={button} onClick={() => window.print()}>Print order details</button>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
