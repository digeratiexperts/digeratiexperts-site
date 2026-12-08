/**
 * The store cart handed from the guide (or any store page) to the payment
 * page. Only product ids, SKUs and quantities are kept: prices, tax and
 * totals always come back from the server, never from the browser.
 */

export const STORE_CART_KEY = "de.store.cart.v1";
const MAX_LINES = 50;

export interface StoreCartLine {
  productId: string;
  sku: string;
  quantity: number;
}

export interface StoreCart {
  lines: StoreCartLine[];
  /** The guide path and kit the buyer picked, for fulfilment. */
  selection: { path: string | null; kit: string | null } | null;
  savedAt: string;
}

function clean(raw: unknown): StoreCartLine | null {
  if (!raw || typeof raw !== "object") return null;
  const { productId, sku, quantity } = raw as Record<string, unknown>;
  const qty = Number(quantity);
  if (typeof productId !== "string" || !productId.trim() || productId.length > 100) return null;
  if (typeof sku !== "string" || !sku.trim() || sku.length > 100) return null;
  if (!Number.isSafeInteger(qty) || qty < 1 || qty > 10_000) return null;
  return { productId: productId.trim(), sku: sku.trim(), quantity: qty };
}

/** Merges duplicate SKUs and drops anything malformed. */
export function normalizeCart(lines: unknown[], selection?: StoreCart["selection"]): StoreCart {
  const merged = new Map<string, StoreCartLine>();
  for (const raw of lines.slice(0, MAX_LINES * 2)) {
    const line = clean(raw);
    if (!line) continue;
    const prior = merged.get(line.productId);
    if (prior && prior.sku === line.sku) prior.quantity = Math.min(10_000, prior.quantity + line.quantity);
    else if (!prior) merged.set(line.productId, { ...line });
  }
  return {
    lines: Array.from(merged.values()).slice(0, MAX_LINES),
    selection: selection
      ? { path: typeof selection.path === "string" ? selection.path.slice(0, 80) : null, kit: typeof selection.kit === "string" ? selection.kit.slice(0, 80) : null }
      : null,
    savedAt: new Date().toISOString(),
  };
}

export function readStoreCart(storage: Pick<Storage, "getItem"> | null = safeStorage()): StoreCart | null {
  if (!storage) return null;
  try {
    const parsed = JSON.parse(storage.getItem(STORE_CART_KEY) || "null");
    if (!parsed || !Array.isArray(parsed.lines)) return null;
    const cart = normalizeCart(parsed.lines, parsed.selection ?? null);
    return cart.lines.length ? { ...cart, savedAt: typeof parsed.savedAt === "string" ? parsed.savedAt : cart.savedAt } : null;
  } catch {
    return null;
  }
}

export function writeStoreCart(
  lines: unknown[],
  selection: StoreCart["selection"] = null,
  storage: Pick<Storage, "setItem" | "removeItem"> | null = safeStorage(),
): StoreCart {
  const cart = normalizeCart(lines, selection);
  if (storage) {
    try {
      if (cart.lines.length) storage.setItem(STORE_CART_KEY, JSON.stringify(cart));
      else storage.removeItem(STORE_CART_KEY);
    } catch {
      /* private mode or full storage: the cart still works for this page */
    }
  }
  return cart;
}

export function clearStoreCart(storage: Pick<Storage, "removeItem"> | null = safeStorage()): void {
  try {
    storage?.removeItem(STORE_CART_KEY);
  } catch {
    /* ignore */
  }
}

function safeStorage(): Storage | null {
  try {
    return typeof window !== "undefined" ? window.localStorage : null;
  } catch {
    return null;
  }
}
