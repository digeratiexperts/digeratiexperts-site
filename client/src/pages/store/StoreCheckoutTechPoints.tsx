import { useCallback, useEffect, useMemo, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Link } from "wouter";
import {
  ArrowLeft,
  Award,
  CheckCircle2,
  CreditCard,
  Gift,
  Info,
  Lock,
  Package,
  ShieldCheck,
  Sparkles,
  Tag,
  Truck,
} from "lucide-react";
import {
  cancelCheckoutSession,
  completeCheckoutSession,
  computeLocalCheckoutPreview,
  createCheckoutSession,
  fetchCheckoutPreview,
  fetchTechPointsBalance,
  formatCents,
  formatPoints,
  TECHPOINTS_EARN_RATES,
  type CheckoutApiMode,
  type CheckoutLineItem,
  type CheckoutPreviewResult,
  type CheckoutSessionResponse,
  type PaymentMethodId,
  type ShippingMethodId,
  type TechPointsBalanceResponse,
} from "@/lib/techpointsCheckout";
import { readPortalUser } from "@/lib/portalRoles";
import { readStoreAppState } from "./v3/storeAppModel";
import "./storeCheckoutTechPoints.css";

const DEFAULT_CHECKOUT_ITEMS: CheckoutLineItem[] = [
  {
    sku: "DE-KIT-EXEC-WORKSTATION",
    description: "DE Ready-to-Work Executive Laptop Kit (Pre-Hardened)",
    category: "kit",
    quantity: 1,
    unitAmountCents: 129900,
    unitCostCents: 98000,
  },
  {
    sku: "DE-HW-YUBIKEY-5C-2PK",
    description: "Phishing-Resistant Hardware Security Keys (2-Pack)",
    category: "hardware",
    quantity: 1,
    unitAmountCents: 13000,
    unitCostCents: 9500,
  },
];

function hydrateInitialItems(): CheckoutLineItem[] {
  try {
    const saved = readStoreAppState();
    const items: CheckoutLineItem[] = [...DEFAULT_CHECKOUT_ITEMS];
    if (saved.users > 0 && Array.isArray(saved.kits) && saved.kits.length > 0) {
      // Keep default kit items so hardware pricing, shipping, and margin guards stay concrete.
      return items;
    }
    return items;
  } catch {
    return DEFAULT_CHECKOUT_ITEMS;
  }
}

export default function StoreCheckoutTechPoints() {
  const portalUser = useMemo(() => readPortalUser(), []);
  const accountId = useMemo(() => {
    const raw =
      (portalUser as { companyId?: string; id?: string; email?: string } | null)?.companyId ||
      (portalUser as { id?: string } | null)?.id ||
      "de-guest-preview";
    return String(raw);
  }, [portalUser]);

  const [apiMode, setApiMode] = useState<CheckoutApiMode>("preview");
  const [balance, setBalance] = useState<TechPointsBalanceResponse | null>(null);
  const [items, setItems] = useState<CheckoutLineItem[]>(() => hydrateInitialItems());

  // Ship-To & Managed Client state (defaults to Chandler, AZ 85224)
  const [recipientName, setRecipientName] = useState(
    (portalUser as { name?: string } | null)?.name || "Arizona Business Office",
  );
  const [shipCity, setShipCity] = useState("Chandler");
  const [shipRegion, setShipRegion] = useState("AZ");
  const [shipPostal, setShipPostal] = useState("85224");
  const [isManagedClient, setIsManagedClient] = useState(true);

  // Interactive checkout controls
  const [shippingMethodId, setShippingMethodId] = useState<ShippingMethodId>("de_local_delivery");
  const [shippingProtectionEnabled, setShippingProtectionEnabled] = useState(true);
  const [applyCashback, setApplyCashback] = useState(false);
  const [selectedDiscountId, setSelectedDiscountId] = useState("");
  const [selectedPerkId, setSelectedPerkId] = useState("");
  const [promoInput, setPromoInput] = useState("");
  const [appliedPromoCode, setAppliedPromoCode] = useState<string | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodId>("card");
  const [showEarnRates, setShowEarnRates] = useState(true);

  // Preview & session state
  const [preview, setPreview] = useState<CheckoutPreviewResult>(() =>
    computeLocalCheckoutPreview({
      accountId: "de-guest-preview",
      items: DEFAULT_CHECKOUT_ITEMS,
      shippingMethodId: "de_local_delivery",
      shippingRegion: "AZ",
      shippingPostalCode: "85224",
      isManagedClient: true,
      shippingProtectionEnabled: true,
    }),
  );
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [session, setSession] = useState<CheckoutSessionResponse | null>(null);
  const [sessionNote, setSessionNote] = useState<string | null>(null);

  const activeRewardId = selectedDiscountId || selectedPerkId || null;

  // Load TechPoints balance on mount
  useEffect(() => {
    let alive = true;
    void fetchTechPointsBalance(accountId).then((res) => {
      if (!alive) return;
      setBalance(res.data);
      setApiMode(res.mode);
    });
    return () => {
      alive = false;
    };
  }, [accountId]);

  const previewPayload = useMemo(
    () => ({
      accountId,
      items,
      promoCode: appliedPromoCode,
      rewardId: activeRewardId,
      applyCashbackCents: applyCashback ? balance?.availableCashbackCents ?? 0 : 0,
      shippingMethodId,
      shippingRegion: shipRegion,
      shippingPostalCode: shipPostal,
      isManagedClient,
      shippingProtectionEnabled,
    }),
    [
      accountId,
      items,
      appliedPromoCode,
      activeRewardId,
      applyCashback,
      balance?.availableCashbackCents,
      shippingMethodId,
      shipRegion,
      shipPostal,
      isManagedClient,
      shippingProtectionEnabled,
    ],
  );

  // Refresh checkout preview whenever any option changes
  useEffect(() => {
    let alive = true;
    setLoadingPreview(true);
    void fetchCheckoutPreview(
      previewPayload,
      balance?.availablePoints,
      balance?.availableCashbackCents,
    ).then((res) => {
      if (!alive) return;
      setPreview(res.data);
      setApiMode(res.mode);
      setLoadingPreview(false);
      // Keep shipping selection synced if current option became ineligible
      if (res.data.selectedShipping.id !== shippingMethodId) {
        setShippingMethodId(res.data.selectedShipping.id);
      }
    });
    return () => {
      alive = false;
    };
  }, [previewPayload, balance?.availablePoints, balance?.availableCashbackCents]);

  const updateItemQty = useCallback((sku: string, delta: number) => {
    setItems((prev) =>
      prev.map((item) =>
        item.sku === sku ? { ...item, quantity: Math.max(1, Math.min(50, item.quantity + delta)) } : item,
      ),
    );
  }, []);

  const handleApplyPromo = useCallback(() => {
    const trimmed = promoInput.trim().toUpperCase();
    if (!trimmed) return;
    setAppliedPromoCode(trimmed);
    setPromoInput("");
  }, [promoInput]);

  const handleRemovePromo = useCallback(() => {
    setAppliedPromoCode(null);
  }, []);

  const handleSelectDiscount = useCallback((id: string) => {
    setSelectedDiscountId(id);
    if (id) setSelectedPerkId("");
  }, []);

  const handleSelectPerk = useCallback((id: string) => {
    setSelectedPerkId(id);
    if (id) setSelectedDiscountId("");
  }, []);

  const handleReserveCheckout = useCallback(
    async (methodOverride?: PaymentMethodId) => {
      const chosenMethod = methodOverride ?? paymentMethod;
      setSubmitting(true);
      setSessionNote(null);
      try {
        const res = await createCheckoutSession(
          { ...previewPayload, paymentMethod: chosenMethod },
          balance?.availablePoints,
          balance?.availableCashbackCents,
        );
        setApiMode(res.mode);
        setSession(res.data);
        setSessionNote(
          res.mode === "preview"
            ? "Preview checkout session reserved locally. No charge or ledger mutation was made."
            : "Checkout session reserved in Intelligence Hub with Idempotency-Key protection.",
        );
      } finally {
        setSubmitting(false);
      }
    },
    [paymentMethod, previewPayload, balance?.availablePoints, balance?.availableCashbackCents],
  );

  const handleCompleteSession = useCallback(async () => {
    if (!session) return;
    setSubmitting(true);
    try {
      const res = await completeCheckoutSession(session.sessionId);
      setSession({ ...session, status: res.data.status });
      setSessionNote(
        res.mode === "preview"
          ? `Preview order completed: +${formatPoints(session.preview.pointsEarnedOnOrder)} TechPoints and ${formatCents(session.preview.cashbackUnlockedCents)} Store Cash Back estimated.`
          : "Order completed and MSP TechPoints + Store Cash Back credited in Intelligence Hub.",
      );
    } finally {
      setSubmitting(false);
    }
  }, [session]);

  const handleCancelSession = useCallback(async () => {
    if (!session) return;
    setSubmitting(true);
    try {
      await cancelCheckoutSession(session.sessionId);
      setSession(null);
      setSessionNote("Reserved checkout session cancelled and any held TechPoints released.");
    } finally {
      setSubmitting(false);
    }
  }, [session]);

  const discountOptions = balance?.catalog.discounts ?? [];
  const perkOptions = balance?.catalog.perks ?? [];
  const progress = preview.rewardsProgress;

  return (
    <div className="de-co-page" data-testid="store-checkout-techpoints">
      <Helmet>
        <title>Checkout & MSP TechPoints | Digerati Experts Store</title>
        <meta
          name="description"
          content="Digerati Experts Store checkout with Express Pay, carrier ETA rates, Shipping Protection + 2% Store Cash Back, and MSP TechPoints rewards."
        />
      </Helmet>

      {/* Top Bar */}
      <header className="de-co-topbar">
        <div className="de-co-topbar-inner">
          <div className="de-co-brand">
            <Link href="/store-v3" className="de-co-back" data-testid="checkout-back-to-store">
              <ArrowLeft size={15} aria-hidden="true" />
              Store
            </Link>
            <span className="de-co-title">Digerati Experts Checkout</span>
          </div>

          <span
            className={`de-co-mode-pill ${apiMode === "live" ? "is-live" : "is-preview"}`}
            data-testid="checkout-mode-badge"
          >
            <Sparkles size={13} aria-hidden="true" />
            {apiMode === "live" ? "Live Hub Sync" : "Preview Mode (Estimated)"}
          </span>
        </div>
      </header>

      <main className="de-co-shell">
        {/* LEFT / PRIMARY COLUMN */}
        <div className="de-co-col">
          {/* 1. Express Checkout Row */}
          <section className="de-co-card" aria-label="Express Checkout">
            <div className="de-co-section-head">
              <h1 className="de-co-section-title">
                <Lock size={16} color="#8f6d1e" aria-hidden="true" />
                Express Checkout
              </h1>
              <span className="de-co-eyebrow">1-Tap Wallet</span>
            </div>

            <div className="de-co-express-grid">
              <button
                type="button"
                className="de-co-express-btn is-gpay"
                disabled={submitting}
                onClick={() => void handleReserveCheckout("google_pay")}
                data-testid="express-google-pay"
              >
                <span style={{ fontWeight: 900, letterSpacing: "-0.02em" }}>G</span>
                <span>Google Pay</span>
              </button>
              <button
                type="button"
                className="de-co-express-btn is-apple"
                disabled={submitting}
                onClick={() => void handleReserveCheckout("apple_pay")}
                data-testid="express-apple-pay"
              >
                <svg width="14" height="17" viewBox="0 0 14 17" fill="currentColor" aria-hidden="true"><path d="M11.6 9.1c0-2 1.6-3 1.7-3.1-.9-1.4-2.4-1.6-2.9-1.6-1.2-.1-2.4.7-3 .7-.6 0-1.6-.7-2.6-.7-1.3 0-2.6.8-3.3 2-1.4 2.4-.4 6 1 8 .7 1 1.5 2 2.5 2 1 0 1.4-.6 2.6-.6s1.6.6 2.6.6 1.8-1 2.4-2c.8-1.1 1.1-2.2 1.1-2.3 0 0-2.1-.8-2.1-3zM9.6 3.1c.6-.7 1-1.7.9-2.7-.9 0-1.9.6-2.5 1.3-.5.6-1 1.6-.9 2.6 1 .1 2-.5 2.5-1.2z"/></svg>
                <span>Apple Pay</span>
              </button>
            </div>
            <div className="de-co-divider">or customize shipping & rewards below</div>
          </section>

          {/* 2. Saved Ship-To & Carrier Rate/ETA Selector */}
          <section className="de-co-card" aria-label="Shipping and Carrier Rates">
            <div className="de-co-section-head">
              <h2 className="de-co-section-title">
                <Truck size={17} color="#8f6d1e" aria-hidden="true" />
                Ship-To & Carrier Rates
              </h2>
              <span className="de-co-eyebrow">America/Phoenix ETAs</span>
            </div>

            <div className="de-co-shipto-box">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                <span style={{ fontSize: 12, fontWeight: 700, color: "#46413b" }}>Saved Ship-To Destination</span>
                <label style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12, fontWeight: 600, color: "#141418", cursor: "pointer" }}>
                  <input
                    type="checkbox"
                    checked={isManagedClient}
                    onChange={(e) => setIsManagedClient(e.target.checked)}
                    data-testid="toggle-managed-client"
                  />
                  Managed Client (AZ 85xxx Free Local + Net 30)
                </label>
              </div>

              <div style={{ marginTop: 8 }}>
                <input
                  type="text"
                  className="de-co-input"
                  value={recipientName}
                  onChange={(e) => setRecipientName(e.target.value)}
                  aria-label="Recipient or company name"
                  placeholder="Company or recipient name"
                />
              </div>

              <div className="de-co-shipto-grid">
                <input
                  type="text"
                  className="de-co-input"
                  value={shipCity}
                  onChange={(e) => setShipCity(e.target.value)}
                  aria-label="City"
                  placeholder="City"
                />
                <input
                  type="text"
                  className="de-co-input"
                  value={shipRegion}
                  onChange={(e) => setShipRegion(e.target.value.toUpperCase().slice(0, 2))}
                  aria-label="State"
                  placeholder="AZ"
                />
                <input
                  type="text"
                  className="de-co-input"
                  value={shipPostal}
                  onChange={(e) => setShipPostal(e.target.value.slice(0, 10))}
                  aria-label="Postal code"
                  placeholder="85224"
                  data-testid="input-postal-code"
                />
              </div>
            </div>

            <div className="de-co-radio-list" role="radiogroup" aria-label="Shipping method">
              {preview.shippingOptions.map((opt) => {
                const selected = preview.selectedShipping.id === opt.id;
                return (
                  <label
                    key={opt.id}
                    className={`de-co-radio-card ${selected ? "is-selected" : ""}`}
                    data-testid={`shipping-option-${opt.id}`}
                  >
                    <input
                      type="radio"
                      name="shippingMethod"
                      value={opt.id}
                      checked={selected}
                      onChange={() => setShippingMethodId(opt.id)}
                      style={{ position: "absolute", opacity: 0, pointerEvents: "none" }}
                    />
                    <div className="de-co-radio-left">
                      <span className="de-co-radio-dot" aria-hidden="true" />
                      <div>
                        <div className="de-co-radio-title">{opt.label}</div>
                        <div className="de-co-radio-sub">
                          Est. delivery {opt.estimatedDeliveryDate} (MST) · {opt.estimatedBusinessDays}{" "}
                          {opt.estimatedBusinessDays === 1 ? "business day" : "business days"}
                        </div>
                      </div>
                    </div>
                    <span className={`de-co-price ${opt.amountCents === 0 ? "is-free" : ""}`}>
                      {opt.amountCents === 0 ? "FREE" : formatCents(opt.amountCents)}
                    </span>
                  </label>
                );
              })}
            </div>
          </section>

          {/* 3. Inline MSP TechPoints Rewards Program Card */}
          <section className="de-co-card is-dark" aria-label="MSP TechPoints Rewards Program" data-testid="techpoints-card">
            <div className="de-co-section-head">
              <h2 className="de-co-section-title" style={{ color: "#ffffff" }}>
                <Award size={18} color="#f4d37d" aria-hidden="true" />
                MSP TechPoints Rewards
              </h2>
              <span className="de-co-eyebrow">+{formatPoints(preview.pointsEarnedOnOrder)} pts on this order</span>
            </div>

            <div className="de-co-tp-stats">
              <div className="de-co-tp-stat">
                <div className="de-co-tp-stat-label">Balance</div>
                <div className="de-co-tp-stat-val is-gold" data-testid="techpoints-balance">
                  {formatPoints(balance?.availablePoints ?? 2650)}
                </div>
              </div>
              <div className="de-co-tp-stat">
                <div className="de-co-tp-stat-label">Lifetime</div>
                <div className="de-co-tp-stat-val">
                  {formatPoints(balance?.lifetimeEarned ?? 4900)}
                </div>
              </div>
              <div className="de-co-tp-stat">
                <div className="de-co-tp-stat-label">Cash Back</div>
                <div className="de-co-tp-stat-val">
                  {formatCents(balance?.availableCashbackCents ?? 1850)}
                </div>
              </div>
            </div>

            <div>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: "#d6cfc3", gap: 8 }}>
                <span>
                  {progress.nextReward
                    ? `${formatPoints(progress.pointsToNextReward)} pts to ${progress.nextReward.label.split(" (")[0]}`
                    : "Top TechPoints tier unlocked"}
                </span>
                <span style={{ fontWeight: 700, color: "#f4d37d" }}>{progress.progressPct}%</span>
              </div>
              <div className="de-co-progress-track" role="progressbar" aria-valuenow={progress.progressPct} aria-valuemin={0} aria-valuemax={100}>
                <div className="de-co-progress-fill" style={{ width: `${progress.progressPct}%` }} />
              </div>
            </div>

            <div className="de-co-tp-dropdowns">
              <div>
                <label htmlFor="tp-discount-select" className="de-co-field-label">
                  Redeem for Order Discount
                </label>
                <select
                  id="tp-discount-select"
                  className="de-co-select"
                  value={selectedDiscountId}
                  onChange={(e) => handleSelectDiscount(e.target.value)}
                  data-testid="select-techpoints-discount"
                >
                  <option value="">No TechPoints discount selected</option>
                  {discountOptions.map((opt) => {
                    const affordable = (balance?.availablePoints ?? 2650) >= opt.pointsCost;
                    return (
                      <option key={opt.id} value={opt.id} disabled={!affordable}>
                        {opt.label}
                        {opt.minSubtotalCents > 0 ? ` · min ${formatCents(opt.minSubtotalCents)}` : ""}
                        {!affordable ? " (Need more pts)" : ""}
                      </option>
                    );
                  })}
                </select>
              </div>

              <div>
                <label htmlFor="tp-perk-select" className="de-co-field-label">
                  Or Redeem for Free MSP Perk
                </label>
                <select
                  id="tp-perk-select"
                  className="de-co-select"
                  value={selectedPerkId}
                  onChange={(e) => handleSelectPerk(e.target.value)}
                  data-testid="select-techpoints-perk"
                >
                  <option value="">No free MSP perk selected</option>
                  {perkOptions.map((opt) => {
                    const affordable = (balance?.availablePoints ?? 2650) >= opt.pointsCost;
                    return (
                      <option key={opt.id} value={opt.id} disabled={!affordable}>
                        {opt.label}
                        {opt.perkValueCents ? ` · ${formatCents(opt.perkValueCents)} value` : ""}
                        {!affordable ? " (Need more pts)" : ""}
                      </option>
                    );
                  })}
                </select>
              </div>
            </div>

            {preview.techPointsRejectedReason && (
              <div className="de-co-notice is-warn">{preview.techPointsRejectedReason}</div>
            )}

            {preview.techPointsReward?.kind === "perk" && (
              <div className="de-co-notice is-ok" style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <Gift size={15} aria-hidden="true" />
                <span>
                  Free MSP Perk added: <strong>{preview.techPointsReward.label}</strong> (
                  {formatCents(preview.techPointsReward.perkValueCents ?? 0)} value)
                </span>
              </div>
            )}

            <div className="de-co-earn-grid">
              <button
                type="button"
                onClick={() => setShowEarnRates((v) => !v)}
                style={{
                  appearance: "none",
                  border: 0,
                  background: "transparent",
                  color: "#f4d37d",
                  fontSize: 12,
                  fontWeight: 700,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  padding: 0,
                  cursor: "pointer",
                }}
              >
                <span>How Digerati Experts Clients Earn TechPoints</span>
                <span>{showEarnRates ? "Hide ▲" : "Show ▼"}</span>
              </button>
              {showEarnRates &&
                TECHPOINTS_EARN_RATES.map((r) => (
                  <div key={r.source} className="de-co-earn-row">
                    <span>{r.label}</span>
                    <span className="de-co-earn-rate">{r.rate}</span>
                  </div>
                ))}
            </div>
          </section>

          {/* 4. Shipping Protection + Store Cash Back Toggle */}
          <section className="de-co-card" aria-label="Shipping Protection and Store Cash Back">
            <div className="de-co-toggle-card">
              <div style={{ minWidth: 0 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 7, fontSize: 14, fontWeight: 800, color: "#141418" }}>
                  <ShieldCheck size={18} color="#8f6d1e" aria-hidden="true" />
                  <span>Shipping Protection + 2% Store Cash Back</span>
                </div>
                <p style={{ margin: "4px 0 0", fontSize: 12.5, lineHeight: 1.45, color: "#524c44" }}>
                  Protects hardware against transit damage, loss, or theft (2.5% of subtotal, $2.95–$29.95) and{" "}
                  <strong>unlocks 2% Store Cash Back ($2–$50)</strong> credited to your Digerati Experts account upon completion.
                </p>
                <div style={{ marginTop: 6, fontSize: 12, fontWeight: 700, color: "#15803d" }}>
                  {shippingProtectionEnabled
                    ? `Active (${formatCents(preview.shippingProtectionCents)} est.) · Unlocks +${formatCents(preview.cashbackUnlockedCents)} Store Cash Back`
                    : "Protection off · Turn on to unlock 2% Store Cash Back"}
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={shippingProtectionEnabled}
                aria-label="Toggle Shipping Protection and 2% Store Cash Back"
                className={`de-co-switch ${shippingProtectionEnabled ? "is-on" : ""}`}
                onClick={() => setShippingProtectionEnabled((v) => !v)}
                data-testid="toggle-shipping-protection"
              />
            </div>

            {(balance?.availableCashbackCents ?? 0) > 0 && (
              <label
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 10,
                  marginTop: 10,
                  padding: "10px 12px",
                  borderRadius: 10,
                  background: "#faf8f4",
                  border: "1px solid #e9e2d6",
                  fontSize: 13,
                  cursor: "pointer",
                }}
              >
                <span>
                  Apply available Store Cash Back credit (
                  <strong>{formatCents(balance?.availableCashbackCents ?? 0)}</strong>)
                </span>
                <input
                  type="checkbox"
                  checked={applyCashback}
                  onChange={(e) => setApplyCashback(e.target.checked)}
                  data-testid="toggle-apply-cashback"
                />
              </label>
            )}
          </section>

          {/* 5. Payment Method Selector */}
          <section className="de-co-card" aria-label="Payment Method">
            <div className="de-co-section-head">
              <h2 className="de-co-section-title">
                <CreditCard size={17} color="#8f6d1e" aria-hidden="true" />
                Payment Method
              </h2>
              <span className="de-co-eyebrow">Card · Sezzle · Net 30</span>
            </div>

            <div className="de-co-radio-list" role="radiogroup" aria-label="Payment method">
              {preview.paymentMethods
                .filter((m) => m.id === "card" || m.id === "sezzle_bnpl" || m.id === "net_30")
                .map((m) => {
                  const selected = paymentMethod === m.id;
                  return (
                    <label
                      key={m.id}
                      className={`de-co-radio-card ${selected ? "is-selected" : ""} ${!m.eligible ? "is-disabled" : ""}`}
                      data-testid={`payment-method-${m.id}`}
                    >
                      <input
                        type="radio"
                        name="paymentMethod"
                        value={m.id}
                        checked={selected}
                        disabled={!m.eligible}
                        onChange={() => setPaymentMethod(m.id)}
                        style={{ position: "absolute", opacity: 0, pointerEvents: "none" }}
                      />
                      <div className="de-co-radio-left">
                        <span className="de-co-radio-dot" aria-hidden="true" />
                        <div>
                          <div className="de-co-radio-title">{m.label}</div>
                          <div className="de-co-radio-sub">
                            {m.id === "sezzle_bnpl" && m.eligible && m.installmentAmountCents
                              ? `4 interest-free payments of ${formatCents(m.installmentAmountCents)} est. ($50–$2,500)`
                              : m.id === "card"
                                ? "Visa, Mastercard, Amex — encrypted via Stripe"
                                : m.eligible
                                  ? "Billed to your Digerati Experts Managed Services account (Net 30)"
                                  : m.reason}
                          </div>
                        </div>
                      </div>
                    </label>
                  );
                })}
            </div>
          </section>
        </div>

        {/* RIGHT / STICKY ORDER SUMMARY COLUMN */}
        <aside className="de-co-sticky" aria-label="Order Summary">
          {/* 6. Promo / Discount / Gift Card + Items + Totals */}
          <section className="de-co-card">
            <div className="de-co-section-head">
              <h2 className="de-co-section-title">
                <Package size={17} color="#8f6d1e" aria-hidden="true" />
                Order Summary (Estimate)
              </h2>
              <span className="de-co-eyebrow">{items.reduce((n, i) => n + i.quantity, 0)} items</span>
            </div>

            <div>
              {items.map((item) => (
                <div key={item.sku} className="de-co-item-row">
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 13.5, fontWeight: 700, color: "#141418", lineHeight: 1.35 }}>
                      {item.description}
                    </div>
                    <div style={{ fontSize: 11.5, color: "#736c62", marginTop: 2 }}>
                      {item.sku} · {formatCents(item.unitAmountCents)} ea est.
                    </div>
                    <div className="de-co-qty">
                      <button
                        type="button"
                        className="de-co-qty-btn"
                        aria-label={`Decrease quantity of ${item.description}`}
                        onClick={() => updateItemQty(item.sku, -1)}
                      >
                        −
                      </button>
                      <span style={{ fontSize: 13, fontWeight: 700, minWidth: 18, textAlign: "center" }}>
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        className="de-co-qty-btn"
                        aria-label={`Increase quantity of ${item.description}`}
                        onClick={() => updateItemQty(item.sku, 1)}
                      >
                        +
                      </button>
                    </div>
                  </div>
                  <div className="de-co-price">{formatCents(item.unitAmountCents * item.quantity)}</div>
                </div>
              ))}
            </div>

            {/* Promo / Discount / Gift Card Input */}
            <div style={{ marginTop: 14, paddingTop: 12, borderTop: "1px solid #f0eae1" }}>
              <label
                htmlFor="promo-code-input"
                style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12.5, fontWeight: 700, marginBottom: 6 }}
              >
                <Tag size={14} color="#8f6d1e" aria-hidden="true" />
                Promo, Discount, or Gift Card Code
              </label>
              <div className="de-co-promo-row">
                <input
                  id="promo-code-input"
                  type="text"
                  className="de-co-input"
                  value={promoInput}
                  onChange={(e) => setPromoInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleApplyPromo();
                    }
                  }}
                  placeholder={apiMode === "preview" ? "Try DE10, WELCOME25, or MSP50" : "Enter promo or gift code"}
                  data-testid="input-promo-code"
                />
                <button
                  type="button"
                  className="de-co-btn-secondary"
                  onClick={handleApplyPromo}
                  data-testid="button-apply-promo"
                >
                  Apply
                </button>
              </div>

              {preview.promoAppliedCode && (
                <div className="de-co-pill-tag" data-testid="applied-promo-pill">
                  <CheckCircle2 size={14} aria-hidden="true" />
                  <span>
                    {preview.promoAppliedCode} (−{formatCents(preview.promoDiscountCents)})
                  </span>
                  <button
                    type="button"
                    className="de-co-pill-remove"
                    onClick={handleRemovePromo}
                    aria-label={`Remove promo code ${preview.promoAppliedCode}`}
                  >
                    ×
                  </button>
                </div>
              )}

              {preview.promoRejectedReason && (
                <div className="de-co-notice is-err">{preview.promoRejectedReason}</div>
              )}

              <p style={{ margin: "7px 0 0", fontSize: 11.5, color: "#736c62", display: "flex", alignItems: "center", gap: 5 }}>
                <Info size={13} aria-hidden="true" />
                Max 1 promo code + 1 TechPoints reward per order · 20% combined discount cap.
              </p>

              {preview.discountCapApplied && preview.discountCapReason && (
                <div className="de-co-notice is-warn" data-testid="discount-cap-notice">
                  {preview.discountCapReason}
                </div>
              )}
            </div>

            {/* Totals Breakdown */}
            <div className="de-co-totals">
              <div className="de-co-total-line">
                <span>Merchandise subtotal (est.)</span>
                <span style={{ fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>
                  {formatCents(preview.subtotalCents)}
                </span>
              </div>

              {preview.promoDiscountCents > 0 && (
                <div className="de-co-total-line" style={{ color: "#15803d" }}>
                  <span>Promo ({preview.promoAppliedCode})</span>
                  <span style={{ fontWeight: 700 }}>−{formatCents(preview.promoDiscountCents)}</span>
                </div>
              )}

              {preview.techPointsDiscountCents > 0 && (
                <div className="de-co-total-line" style={{ color: "#15803d" }}>
                  <span>TechPoints discount ({formatPoints(preview.techPointsRedeemed)} pts)</span>
                  <span style={{ fontWeight: 700 }}>−{formatCents(preview.techPointsDiscountCents)}</span>
                </div>
              )}

              {preview.cashbackAppliedCents > 0 && (
                <div className="de-co-total-line" style={{ color: "#15803d" }}>
                  <span>Store Cash Back credit</span>
                  <span style={{ fontWeight: 700 }}>−{formatCents(preview.cashbackAppliedCents)}</span>
                </div>
              )}

              <div className="de-co-total-line">
                <span>Shipping ({preview.selectedShipping.carrier})</span>
                <span style={{ fontWeight: 700 }}>
                  {preview.selectedShipping.amountCents === 0 ? "FREE" : formatCents(preview.selectedShipping.amountCents)}
                </span>
              </div>

              {preview.shippingProtectionEnabled && (
                <div className="de-co-total-line">
                  <span>Shipping Protection (+2% Cash Back)</span>
                  <span style={{ fontWeight: 700 }}>{formatCents(preview.shippingProtectionCents)}</span>
                </div>
              )}

              <div className="de-co-total-line">
                <span>Estimated tax ({shipRegion || "AZ"})</span>
                <span style={{ fontWeight: 700 }}>{formatCents(preview.estimatedTaxCents)}</span>
              </div>

              {preview.totalSavingsCents > 0 && (
                <div className="de-co-total-line is-savings" data-testid="total-savings-line">
                  <span>Total Savings</span>
                  <span>{formatCents(preview.totalSavingsCents)}</span>
                </div>
              )}

              <div className="de-co-total-line is-grand" data-testid="checkout-grand-total">
                <span>Estimated Total</span>
                <span style={{ fontVariantNumeric: "tabular-nums" }}>
                  {formatCents(preview.totalCents)} <span style={{ fontSize: 12, fontWeight: 600, color: "#736c62" }}>est.</span>
                </span>
              </div>
            </div>

            <div style={{ marginTop: 14 }}>
              <button
                type="button"
                className="de-co-cta"
                disabled={submitting || loadingPreview}
                onClick={() => void handleReserveCheckout()}
                data-testid="button-reserve-checkout"
              >
                {submitting
                  ? "Reserving session..."
                  : `Reserve & Review Checkout · ${formatCents(preview.totalCents)} est.`}
              </button>
            </div>

            {session && (
              <div className="de-co-session-box" style={{ marginTop: 12 }} data-testid="checkout-session-box">
                <div style={{ fontSize: 13, fontWeight: 800, color: "#166534" }}>
                  Session {session.sessionId} ({session.status})
                </div>
                {sessionNote && (
                  <p style={{ margin: "4px 0 10px", fontSize: 12, color: "#166534", lineHeight: 1.4 }}>
                    {sessionNote}
                  </p>
                )}
                {session.status === "reserved" && (
                  <div style={{ display: "flex", gap: 8 }}>
                    <button
                      type="button"
                      className="de-co-btn-secondary"
                      style={{ flex: 1, padding: "9px 12px" }}
                      disabled={submitting}
                      onClick={() => void handleCompleteSession()}
                      data-testid="button-complete-session"
                    >
                      Complete Order
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleCancelSession()}
                      disabled={submitting}
                      style={{
                        border: "1px solid #86efac",
                        background: "#ffffff",
                        color: "#166534",
                        borderRadius: 10,
                        padding: "9px 12px",
                        fontSize: 12.5,
                        fontWeight: 700,
                        cursor: "pointer",
                      }}
                    >
                      Cancel
                    </button>
                  </div>
                )}
              </div>
            )}

            <p style={{ margin: "12px 0 0", fontSize: 11.5, lineHeight: 1.45, color: "#736c62" }}>
              All Store prices are estimates — Digerati Experts (Chandler, Arizona · (480) 896-0033) confirms final
              pricing, stock, and compliance scope before billing.
            </p>
          </section>
        </aside>
      </main>
    </div>
  );
}
