/**
 * Typed Store Checkout & MSP TechPoints API client (Hub Contract v1).
 *
 * Calls the site's /api/store/techpoints/* and /api/store/checkout/* endpoints
 * (which proxy to Intelligence Hub). When the Hub feature flag
 * HUB_TECHPOINTS_CHECKOUT_ENABLED is off (503 techpoints_checkout_disabled),
 * falls back cleanly to exact v1 Preview Mode estimates so every control
 * remains interactive and verifiable before flipping the Hub flag.
 */

export type TechPointsEarnSource =
  | "store_order"
  | "mrr_autopay"
  | "security_snapshot"
  | "qbr_cis_review"
  | "client_referral"
  | "manual_adjustment";

export type TechPointsRewardKind = "discount" | "perk";

export interface TechPointsRewardOption {
  id: string;
  kind: TechPointsRewardKind;
  label: string;
  pointsCost: number;
  discountType?: "fixed_cents" | "percent";
  discountValue?: number;
  maxDiscountCents?: number;
  minSubtotalCents: number;
  perkSku?: string;
  perkValueCents?: number;
}

export interface TechPointsLedgerEntry {
  id: string;
  accountId: string;
  entryType: "earn" | "redeem" | "reserve" | "void" | "cashback_earn" | "cashback_redeem";
  source: TechPointsEarnSource | string;
  pointsDelta: number;
  cashbackCentsDelta?: number;
  referenceId?: string | null;
  note?: string | null;
  createdAt: string;
}

export interface TechPointsProgress {
  availablePoints: number;
  nextReward: TechPointsRewardOption | null;
  pointsToNextReward: number;
  progressPct: number;
  unlockedDiscountIds: string[];
  unlockedPerkIds: string[];
}

export interface TechPointsBalanceResponse {
  contractVersion: "1";
  accountId: string;
  availablePoints: number;
  lifetimeEarned: number;
  availableCashbackCents: number;
  progress: TechPointsProgress;
  catalog: {
    discounts: TechPointsRewardOption[];
    perks: TechPointsRewardOption[];
  };
  recentEntries: TechPointsLedgerEntry[];
}

export interface CheckoutLineItem {
  sku: string;
  description: string;
  category: "hardware" | "kit" | "service" | "accessory";
  quantity: number;
  unitAmountCents: number;
  unitCostCents?: number;
}

export type ShippingMethodId =
  | "usps_ground_advantage"
  | "ups_ground"
  | "fedex_2day"
  | "de_local_delivery";

export interface ShippingOption {
  id: ShippingMethodId;
  carrier: string;
  label: string;
  amountCents: number;
  estimatedBusinessDays: number;
  estimatedDeliveryDate: string;
}

export type PaymentMethodId = "card" | "google_pay" | "apple_pay" | "sezzle_bnpl" | "net_30";

export interface PaymentMethodAvailability {
  id: PaymentMethodId;
  label: string;
  eligible: boolean;
  reason?: string;
  installmentCount?: number;
  installmentAmountCents?: number;
}

export interface CheckoutPreviewRequest {
  accountId: string;
  items: CheckoutLineItem[];
  promoCode?: string | null;
  rewardId?: string | null;
  applyCashbackCents?: number;
  shippingMethodId?: ShippingMethodId;
  shippingRegion?: string;
  shippingPostalCode?: string;
  isManagedClient?: boolean;
  shippingProtectionEnabled?: boolean;
  estimatedTaxRate?: number;
}

export interface CheckoutPreviewResult {
  contractVersion: "1";
  currency: "USD";
  subtotalCents: number;
  promoDiscountCents: number;
  promoAppliedCode: string | null;
  promoRejectedReason: string | null;
  techPointsDiscountCents: number;
  techPointsRedeemed: number;
  techPointsReward: TechPointsRewardOption | null;
  techPointsRejectedReason: string | null;
  cashbackAppliedCents: number;
  discountCapApplied: boolean;
  discountCapReason: string | null;
  totalSavingsCents: number;
  shippingOptions: ShippingOption[];
  selectedShipping: ShippingOption;
  shippingProtectionEnabled: boolean;
  shippingProtectionCents: number;
  cashbackUnlockedCents: number;
  estimatedTaxCents: number;
  totalCents: number;
  pointsEarnedOnOrder: number;
  paymentMethods: PaymentMethodAvailability[];
  rewardsProgress: TechPointsProgress;
}

export interface CheckoutSessionRequest extends CheckoutPreviewRequest {
  paymentMethod: PaymentMethodId;
}

export interface CheckoutSessionResponse {
  contractVersion: "1";
  sessionId: string;
  status: "reserved" | "completed" | "cancelled";
  paymentMethod: PaymentMethodId;
  accountId: string;
  preview: CheckoutPreviewResult;
  createdAt: string;
}

export type CheckoutApiMode = "live" | "preview";

export interface CheckoutApiResult<T> {
  data: T;
  mode: CheckoutApiMode;
}

export const TECHPOINTS_REWARD_CATALOG: readonly TechPointsRewardOption[] = [
  {
    id: "tp_disc_25",
    kind: "discount",
    label: "$25 off order (1,000 TechPoints)",
    pointsCost: 1000,
    discountType: "fixed_cents",
    discountValue: 2500,
    minSubtotalCents: 15000,
  },
  {
    id: "tp_disc_50",
    kind: "discount",
    label: "$50 off order (2,000 TechPoints)",
    pointsCost: 2000,
    discountType: "fixed_cents",
    discountValue: 5000,
    minSubtotalCents: 30000,
  },
  {
    id: "tp_disc_100",
    kind: "discount",
    label: "$100 off order (3,750 TechPoints)",
    pointsCost: 3750,
    discountType: "fixed_cents",
    discountValue: 10000,
    minSubtotalCents: 60000,
  },
  {
    id: "tp_disc_10pct",
    kind: "discount",
    label: "10% off order up to $250 (5,000 TechPoints)",
    pointsCost: 5000,
    discountType: "percent",
    discountValue: 10,
    maxDiscountCents: 25000,
    minSubtotalCents: 50000,
  },
  {
    id: "tp_disc_250",
    kind: "discount",
    label: "$250 off order (8,500 TechPoints)",
    pointsCost: 8500,
    discountType: "fixed_cents",
    discountValue: 25000,
    minSubtotalCents: 150000,
  },
  {
    id: "tp_perk_usb_c_kit",
    kind: "perk",
    label: "DE Pro USB-C & Cable Kit (750 TechPoints)",
    pointsCost: 750,
    minSubtotalCents: 0,
    perkSku: "DE-PERK-USBC-KIT",
    perkValueCents: 3500,
  },
  {
    id: "tp_perk_yubikey",
    kind: "perk",
    label: "YubiKey 5C NFC Security Key (1,500 TechPoints)",
    pointsCost: 1500,
    minSubtotalCents: 0,
    perkSku: "DE-PERK-YUBIKEY-5C",
    perkValueCents: 6500,
  },
  {
    id: "tp_perk_tuneup",
    kind: "perk",
    label: "Priority Workstation Tune-Up (2,500 TechPoints)",
    pointsCost: 2500,
    minSubtotalCents: 0,
    perkSku: "DE-PERK-TUNEUP",
    perkValueCents: 12500,
  },
  {
    id: "tp_perk_snapshot",
    kind: "perk",
    label: "Security Snapshot ($249) Credit (4,500 TechPoints)",
    pointsCost: 4500,
    minSubtotalCents: 0,
    perkSku: "DE-PERK-SNAPSHOT-249",
    perkValueCents: 24900,
  },
] as const;

export const TECHPOINTS_EARN_RATES = [
  { source: "store_order", label: "Store hardware & kit orders", rate: "1 pt / $1 net" },
  { source: "mrr_autopay", label: "Paid MRR autopay invoices", rate: "2 pts / $1" },
  { source: "security_snapshot", label: "Security Snapshot ($249) completed", rate: "+500 pts" },
  { source: "qbr_cis_review", label: "Annual QBR / CIS v8 baseline review", rate: "+1,000 pts" },
  { source: "client_referral", label: "Qualified MSP client referral", rate: "+2,500 pts" },
] as const;

export const MAX_COMBINED_DISCOUNT_PCT = 0.2;
export const HARDWARE_MARGIN_FLOOR_MULTIPLIER = 1.15;

interface PreviewPromoRule {
  code: string;
  kind: "fixed_cents" | "percent";
  value: number;
  maxDiscountCents?: number;
  minSubtotalCents: number;
}

const PREVIEW_PROMO_CODES: Record<string, PreviewPromoRule> = {
  DE10: { code: "DE10", kind: "percent", value: 10, maxDiscountCents: 20000, minSubtotalCents: 10000 },
  WELCOME25: { code: "WELCOME25", kind: "fixed_cents", value: 2500, minSubtotalCents: 15000 },
  MSP50: { code: "MSP50", kind: "fixed_cents", value: 5000, minSubtotalCents: 40000 },
};

export function formatCents(cents: number): string {
  const neg = cents < 0;
  const abs = Math.abs(Math.round(cents));
  const formatted = (abs / 100).toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return neg ? `-${formatted}` : formatted;
}

export function formatPoints(points: number): string {
  return Math.round(points).toLocaleString("en-US");
}

function addPhoenixBusinessDays(start: Date, businessDays: number): string {
  const d = new Date(start.getTime());
  let remaining = Math.max(0, businessDays);
  while (remaining > 0) {
    d.setUTCDate(d.getUTCDate() + 1);
    const dayName = new Intl.DateTimeFormat("en-US", {
      timeZone: "America/Phoenix",
      weekday: "short",
    }).format(d);
    if (dayName !== "Sat" && dayName !== "Sun") {
      remaining -= 1;
    }
  }
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Phoenix",
    weekday: "short",
    month: "short",
    day: "numeric",
  }).format(d);
}

export function buildTechPointsProgress(availablePoints: number): TechPointsProgress {
  const sorted = [...TECHPOINTS_REWARD_CATALOG].sort((a, b) => a.pointsCost - b.pointsCost);
  const unlockedDiscountIds = sorted
    .filter((r) => r.kind === "discount" && availablePoints >= r.pointsCost)
    .map((r) => r.id);
  const unlockedPerkIds = sorted
    .filter((r) => r.kind === "perk" && availablePoints >= r.pointsCost)
    .map((r) => r.id);

  const nextReward = sorted.find((r) => r.pointsCost > availablePoints) ?? null;
  if (!nextReward) {
    return {
      availablePoints,
      nextReward: null,
      pointsToNextReward: 0,
      progressPct: 100,
      unlockedDiscountIds,
      unlockedPerkIds,
    };
  }

  const prevTier = [...sorted].reverse().find((r) => r.pointsCost <= availablePoints);
  const floor = prevTier ? prevTier.pointsCost : 0;
  const span = Math.max(1, nextReward.pointsCost - floor);
  const progressPct = Math.max(
    0,
    Math.min(100, Math.round(((availablePoints - floor) / span) * 100)),
  );

  return {
    availablePoints,
    nextReward,
    pointsToNextReward: Math.max(0, nextReward.pointsCost - availablePoints),
    progressPct,
    unlockedDiscountIds,
    unlockedPerkIds,
  };
}

export function buildPreviewBalance(accountId: string): TechPointsBalanceResponse {
  const availablePoints = 2650;
  const lifetimeEarned = 4900;
  const availableCashbackCents = 1850;
  const now = new Date();
  const daysAgo = (n: number) => new Date(now.getTime() - n * 86_400_000).toISOString();

  return {
    contractVersion: "1",
    accountId,
    availablePoints,
    lifetimeEarned,
    availableCashbackCents,
    progress: buildTechPointsProgress(availablePoints),
    catalog: {
      discounts: TECHPOINTS_REWARD_CATALOG.filter((r) => r.kind === "discount"),
      perks: TECHPOINTS_REWARD_CATALOG.filter((r) => r.kind === "perk"),
    },
    recentEntries: [
      {
        id: "tp_preview_1",
        accountId,
        entryType: "earn",
        source: "mrr_autopay",
        pointsDelta: 1200,
        referenceId: "INV-2026-1201",
        note: "Monthly Managed IT autopay (2 pts/$1)",
        createdAt: daysAgo(4),
      },
      {
        id: "tp_preview_2",
        accountId,
        entryType: "earn",
        source: "security_snapshot",
        pointsDelta: 500,
        referenceId: "SNAP-2026-09",
        note: "Security Snapshot ($249) completed",
        createdAt: daysAgo(18),
      },
      {
        id: "tp_preview_3",
        accountId,
        entryType: "earn",
        source: "store_order",
        pointsDelta: 950,
        cashbackCentsDelta: 1850,
        referenceId: "ORD-2026-441",
        note: "Ready-to-Work Hardware Kit (1 pt/$1 + 2% Cash Back)",
        createdAt: daysAgo(31),
      },
    ],
  };
}

export function computeLocalCheckoutPreview(
  req: CheckoutPreviewRequest,
  availablePoints = 2650,
  availableCashbackCents = 1850,
): CheckoutPreviewResult {
  const now = new Date();
  const subtotalCents = req.items.reduce(
    (sum, item) => sum + Math.max(0, item.unitAmountCents) * Math.max(1, item.quantity),
    0,
  );
  const hasHardware = req.items.some(
    (i) => i.category === "hardware" || i.category === "kit" || i.category === "accessory",
  );

  // Promo code evaluation
  let promoDiscountCents = 0;
  let promoAppliedCode: string | null = null;
  let promoRejectedReason: string | null = null;
  const rawCode = (req.promoCode ?? "").trim().toUpperCase();
  if (rawCode) {
    const rule = PREVIEW_PROMO_CODES[rawCode];
    if (!rule) {
      promoRejectedReason = `Code "${rawCode}" is not recognized. Try DE10, WELCOME25, or MSP50 in Preview Mode.`;
    } else if (subtotalCents < rule.minSubtotalCents) {
      promoRejectedReason = `Code ${rule.code} requires at least ${formatCents(rule.minSubtotalCents)} subtotal.`;
    } else {
      promoAppliedCode = rule.code;
      if (rule.kind === "fixed_cents") {
        promoDiscountCents = Math.min(subtotalCents, rule.value);
      } else {
        const pct = Math.round((subtotalCents * rule.value) / 100);
        promoDiscountCents = rule.maxDiscountCents ? Math.min(pct, rule.maxDiscountCents) : pct;
      }
    }
  }

  // TechPoints reward evaluation
  let techPointsDiscountCents = 0;
  let techPointsRedeemed = 0;
  let techPointsReward: TechPointsRewardOption | null = null;
  let techPointsRejectedReason: string | null = null;
  if (req.rewardId) {
    const found = TECHPOINTS_REWARD_CATALOG.find((r) => r.id === req.rewardId) ?? null;
    if (!found) {
      techPointsRejectedReason = "Selected TechPoints reward was not found.";
    } else if (availablePoints < found.pointsCost) {
      techPointsRejectedReason = `Requires ${formatPoints(found.pointsCost)} pts (you have ${formatPoints(availablePoints)} pts).`;
    } else if (subtotalCents < found.minSubtotalCents) {
      techPointsRejectedReason = `Requires at least ${formatCents(found.minSubtotalCents)} merchandise subtotal.`;
    } else {
      techPointsReward = found;
      techPointsRedeemed = found.pointsCost;
      if (found.kind === "discount") {
        if (found.discountType === "fixed_cents") {
          techPointsDiscountCents = Math.min(subtotalCents, found.discountValue ?? 0);
        } else if (found.discountType === "percent") {
          const pct = Math.round((subtotalCents * (found.discountValue ?? 0)) / 100);
          techPointsDiscountCents = found.maxDiscountCents
            ? Math.min(pct, found.maxDiscountCents)
            : pct;
        }
      }
    }
  }

  // Cash-back credit requested
  let cashbackAppliedCents = Math.max(
    0,
    Math.min(availableCashbackCents, req.applyCashbackCents ?? 0),
  );

  // Combined 20% discount cap + 15% hardware gross-margin floor guard
  const maxByPct = Math.floor(subtotalCents * MAX_COMBINED_DISCOUNT_PCT);
  const hwRevenue = req.items.reduce(
    (sum, i) =>
      i.unitCostCents !== undefined
        ? sum + i.unitAmountCents * i.quantity
        : sum,
    0,
  );
  const hwFloor = req.items.reduce(
    (sum, i) =>
      i.unitCostCents !== undefined
        ? sum + Math.ceil(i.unitCostCents * i.quantity * HARDWARE_MARGIN_FLOOR_MULTIPLIER)
        : sum,
    0,
  );
  const maxByMargin = hwRevenue > 0 ? Math.max(0, hwRevenue - hwFloor) : maxByPct;
  const effectiveCap = Math.min(maxByPct, maxByMargin);

  let discountCapApplied = false;
  let discountCapReason: string | null = null;
  const rawCombined = promoDiscountCents + techPointsDiscountCents + cashbackAppliedCents;
  if (rawCombined > effectiveCap) {
    discountCapApplied = true;
    discountCapReason =
      effectiveCap < maxByPct
        ? "Combined discounts capped to preserve DE hardware margin floor (1.15x cost)."
        : "Combined discounts (promo + TechPoints + cash back) are capped at 20% of merchandise subtotal.";

    let remaining = effectiveCap;
    promoDiscountCents = Math.min(promoDiscountCents, remaining);
    remaining -= promoDiscountCents;
    techPointsDiscountCents = Math.min(techPointsDiscountCents, remaining);
    remaining -= techPointsDiscountCents;
    cashbackAppliedCents = Math.min(cashbackAppliedCents, remaining);
  }

  const totalDiscountCents = promoDiscountCents + techPointsDiscountCents + cashbackAppliedCents;
  const netMerchandiseCents = Math.max(0, subtotalCents - totalDiscountCents);

  // Shipping options with America/Phoenix ETAs
  const postal = (req.shippingPostalCode ?? "").trim();
  const region = (req.shippingRegion ?? "AZ").trim().toUpperCase();
  const isAzLocalEligible = Boolean(req.isManagedClient) && region === "AZ" && /^85\d{3}/.test(postal);
  const uspsFree = subtotalCents >= 50000;

  const shippingOptions: ShippingOption[] = [
    {
      id: "usps_ground_advantage",
      carrier: "USPS",
      label: uspsFree ? "USPS Ground Advantage (Free >= $500)" : "USPS Ground Advantage",
      amountCents: uspsFree ? 0 : 750,
      estimatedBusinessDays: 6,
      estimatedDeliveryDate: addPhoenixBusinessDays(now, 6),
    },
    {
      id: "ups_ground",
      carrier: "UPS",
      label: "UPS Ground",
      amountCents: 1495,
      estimatedBusinessDays: 4,
      estimatedDeliveryDate: addPhoenixBusinessDays(now, 4),
    },
    {
      id: "fedex_2day",
      carrier: "FedEx",
      label: "FedEx 2Day",
      amountCents: 2995,
      estimatedBusinessDays: 2,
      estimatedDeliveryDate: addPhoenixBusinessDays(now, 2),
    },
  ];

  if (isAzLocalEligible) {
    shippingOptions.unshift({
      id: "de_local_delivery",
      carrier: "Digerati Experts",
      label: "DE Chandler/Phoenix Local Tech Delivery",
      amountCents: 0,
      estimatedBusinessDays: 1,
      estimatedDeliveryDate: addPhoenixBusinessDays(now, 1),
    });
  }

  const selectedShipping =
    shippingOptions.find((o) => o.id === req.shippingMethodId) ?? shippingOptions[0];

  // Shipping Protection (2.5% of subtotal, $2.95 - $29.95) unlocking 2% Store Cash Back ($2.00 - $50.00)
  const shippingProtectionEnabled =
    req.shippingProtectionEnabled !== undefined ? req.shippingProtectionEnabled : hasHardware;
  const shippingProtectionCents = shippingProtectionEnabled
    ? Math.max(295, Math.min(2995, Math.round(subtotalCents * 0.025)))
    : 0;
  const cashbackUnlockedCents = shippingProtectionEnabled
    ? Math.max(200, Math.min(5000, Math.round(subtotalCents * 0.02)))
    : 0;

  // Estimated tax (Chandler, AZ default 7.8% unless overridden)
  const taxRate = req.estimatedTaxRate ?? 0.078;
  const estimatedTaxCents = Math.round(netMerchandiseCents * taxRate);

  const totalCents =
    netMerchandiseCents + selectedShipping.amountCents + shippingProtectionCents + estimatedTaxCents;

  // Total savings includes merchandise discounts + free shipping bonus + perk value
  const perkValue = techPointsReward?.kind === "perk" ? techPointsReward.perkValueCents ?? 0 : 0;
  const freeShippingSaved =
    selectedShipping.id === "usps_ground_advantage" && uspsFree ? 750 : 0;
  const totalSavingsCents = totalDiscountCents + perkValue + freeShippingSaved;

  // Earn rate: 1 pt / $1 of net merchandise subtotal
  const pointsEarnedOnOrder = Math.max(0, Math.floor(netMerchandiseCents / 100));

  // Payment method eligibility
  const sezzleEligible = totalCents >= 5000 && totalCents <= 250000;
  const paymentMethods: PaymentMethodAvailability[] = [
    { id: "google_pay", label: "Google Pay", eligible: true },
    { id: "apple_pay", label: "Apple Pay", eligible: true },
    { id: "card", label: "Credit or Debit Card", eligible: true },
    {
      id: "sezzle_bnpl",
      label: "Sezzle — 4 Interest-Free Installments",
      eligible: sezzleEligible,
      reason: sezzleEligible ? undefined : "Available on orders between $50 and $2,500",
      installmentCount: 4,
      installmentAmountCents: Math.ceil(totalCents / 4),
    },
    {
      id: "net_30",
      label: "Net 30 Managed Client Invoice",
      eligible: Boolean(req.isManagedClient),
      reason: req.isManagedClient ? undefined : "Requires active Digerati Experts Managed Services Agreement",
    },
  ];

  return {
    contractVersion: "1",
    currency: "USD",
    subtotalCents,
    promoDiscountCents,
    promoAppliedCode,
    promoRejectedReason,
    techPointsDiscountCents,
    techPointsRedeemed,
    techPointsReward,
    techPointsRejectedReason,
    cashbackAppliedCents,
    discountCapApplied,
    discountCapReason,
    totalSavingsCents,
    shippingOptions,
    selectedShipping,
    shippingProtectionEnabled,
    shippingProtectionCents,
    cashbackUnlockedCents,
    estimatedTaxCents,
    totalCents,
    pointsEarnedOnOrder,
    paymentMethods,
    rewardsProgress: buildTechPointsProgress(Math.max(0, availablePoints - techPointsRedeemed)),
  };
}

function makeIdempotencyKey(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `de-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function isHubDisabledStatus(status: number, body: unknown): boolean {
  if (status === 503 || status === 502 || status === 504 || status === 404) return true;
  if (typeof body === "object" && body !== null && (body as { code?: string }).code === "techpoints_checkout_disabled") {
    return true;
  }
  return false;
}

export async function fetchTechPointsBalance(
  accountId: string,
): Promise<CheckoutApiResult<TechPointsBalanceResponse>> {
  try {
    const res = await fetch(`/api/store/techpoints/balance?accountId=${encodeURIComponent(accountId)}`, {
      credentials: "include",
      headers: { Accept: "application/json" },
    });
    const body = await res.json().catch(() => null);
    if (!res.ok || isHubDisabledStatus(res.status, body) || !body?.contractVersion) {
      return { data: buildPreviewBalance(accountId), mode: "preview" };
    }
    return { data: body as TechPointsBalanceResponse, mode: "live" };
  } catch {
    return { data: buildPreviewBalance(accountId), mode: "preview" };
  }
}

export async function fetchCheckoutPreview(
  payload: CheckoutPreviewRequest,
  fallbackPoints?: number,
  fallbackCashbackCents?: number,
): Promise<CheckoutApiResult<CheckoutPreviewResult>> {
  try {
    const res = await fetch("/api/store/checkout/preview", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(payload),
    });
    const body = await res.json().catch(() => null);
    if (!res.ok || isHubDisabledStatus(res.status, body) || !body?.contractVersion) {
      return {
        data: computeLocalCheckoutPreview(payload, fallbackPoints, fallbackCashbackCents),
        mode: "preview",
      };
    }
    return { data: body as CheckoutPreviewResult, mode: "live" };
  } catch {
    return {
      data: computeLocalCheckoutPreview(payload, fallbackPoints, fallbackCashbackCents),
      mode: "preview",
    };
  }
}

export async function createCheckoutSession(
  payload: CheckoutSessionRequest,
  fallbackPoints?: number,
  fallbackCashbackCents?: number,
): Promise<CheckoutApiResult<CheckoutSessionResponse>> {
  try {
    const res = await fetch("/api/store/checkout/session", {
      method: "POST",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        "Idempotency-Key": makeIdempotencyKey(),
      },
      body: JSON.stringify(payload),
    });
    const body = await res.json().catch(() => null);
    if (!res.ok || isHubDisabledStatus(res.status, body) || !body?.sessionId) {
      const preview = computeLocalCheckoutPreview(payload, fallbackPoints, fallbackCashbackCents);
      return {
        mode: "preview",
        data: {
          contractVersion: "1",
          sessionId: `chk_preview_${Date.now().toString(36)}`,
          status: "reserved",
          paymentMethod: payload.paymentMethod,
          accountId: payload.accountId,
          preview,
          createdAt: new Date().toISOString(),
        },
      };
    }
    return { data: body as CheckoutSessionResponse, mode: "live" };
  } catch {
    const preview = computeLocalCheckoutPreview(payload, fallbackPoints, fallbackCashbackCents);
    return {
      mode: "preview",
      data: {
        contractVersion: "1",
        sessionId: `chk_preview_${Date.now().toString(36)}`,
        status: "reserved",
        paymentMethod: payload.paymentMethod,
        accountId: payload.accountId,
        preview,
        createdAt: new Date().toISOString(),
      },
    };
  }
}

export async function completeCheckoutSession(
  sessionId: string,
): Promise<CheckoutApiResult<{ sessionId: string; status: "completed" }>> {
  if (sessionId.startsWith("chk_preview_")) {
    return { mode: "preview", data: { sessionId, status: "completed" } };
  }
  try {
    const res = await fetch(`/api/store/checkout/session/${encodeURIComponent(sessionId)}/complete`, {
      method: "POST",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        "Idempotency-Key": makeIdempotencyKey(),
      },
      body: JSON.stringify({}),
    });
    const body = await res.json().catch(() => null);
    if (!res.ok || isHubDisabledStatus(res.status, body)) {
      return { mode: "preview", data: { sessionId, status: "completed" } };
    }
    return { mode: "live", data: { sessionId, status: "completed" } };
  } catch {
    return { mode: "preview", data: { sessionId, status: "completed" } };
  }
}

export async function cancelCheckoutSession(
  sessionId: string,
): Promise<CheckoutApiResult<{ sessionId: string; status: "cancelled" }>> {
  if (sessionId.startsWith("chk_preview_")) {
    return { mode: "preview", data: { sessionId, status: "cancelled" } };
  }
  try {
    const res = await fetch(`/api/store/checkout/session/${encodeURIComponent(sessionId)}/cancel`, {
      method: "POST",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        "Idempotency-Key": makeIdempotencyKey(),
      },
      body: JSON.stringify({}),
    });
    const body = await res.json().catch(() => null);
    if (!res.ok || isHubDisabledStatus(res.status, body)) {
      return { mode: "preview", data: { sessionId, status: "cancelled" } };
    }
    return { mode: "live", data: { sessionId, status: "cancelled" } };
  } catch {
    return { mode: "preview", data: { sessionId, status: "cancelled" } };
  }
}
