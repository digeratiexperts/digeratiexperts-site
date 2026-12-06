import { assertMutationAllowed } from "../stagingReviewGuard";
import { outboundSecret } from "./deSyncAuth";
import { HUB_PAID_ORDER_PATH, buildPaidOrderHeaders } from "./hubPaidOrderContract";

/**
 * Sends one queued paid order to the Hub and says what to do next.
 *
 *  - 201 created, 200 already applied or updated: delivered. The body has
 *    hubOrderId (ord_<n>) and reviewRequired.
 *  - 400 invalid_body or idempotency_mismatch; 409 order_number_conflict or
 *    order_id_conflict; 422 unknown_fields or ship_to_required; 413 and any
 *    other 4xx the Hub will never accept: permanent. A person has to look;
 *    retrying the same bytes cannot help.
 *  - 401, 403, 404, 405, 408, 425, 429, 5xx and network errors: retry later.
 *    401/403 mean a wrong secret or a clock off by more than five minutes, and
 *    404/405 an endpoint the Hub has not deployed yet; both fix themselves
 *    without changing the request. 503 with the intake flag off includes
 *    Retry-After: 900, which is honored.
 */

export type PaidOrderSuccess = {
  hubOrderId: string | null;
  reviewRequired: boolean;
  status: string | null;
};

export type PaidOrderDelivery =
  | { kind: "delivered"; httpStatus: number; duplicate: boolean; response: unknown } & PaidOrderSuccess
  | { kind: "retry"; httpStatus: number | null; error: string; retryAfterMs: number | null }
  | { kind: "permanent"; httpStatus: number; error: string };

/** Reads the Hub's 2xx body. `hubOrderId` is `ord_<id>`. Missing fields are null/false. */
export function readPaidOrderSuccess(response: unknown): PaidOrderSuccess {
  if (!response || typeof response !== "object") {
    return { hubOrderId: null, reviewRequired: false, status: null };
  }
  const body = response as Record<string, unknown>;
  const rawId = typeof body.hubOrderId === "string" ? body.hubOrderId.trim() : "";
  const status = typeof body.status === "string" ? body.status.trim() : "";
  return {
    hubOrderId: rawId && rawId.length <= 80 ? rawId : null,
    reviewRequired: body.reviewRequired === true,
    status: status || null,
  };
}

export interface PaidOrderClientDeps {
  fetchImpl?: typeof fetch;
  now?: () => Date;
  resolveOrigin?: () => Promise<string | null>;
  resolveSecret?: (path: string) => string;
  timeoutMs?: number;
}

const RETRYABLE_4XX = new Set([401, 403, 404, 405, 408, 425, 429]);
const MAX_RETRY_AFTER_MS = 60 * 60 * 1000;

async function defaultOrigin(): Promise<string | null> {
  const { hubOrigin } = await import("./techSalesClient");
  return hubOrigin();
}

function retryAfterMs(header: string | null | undefined): number | null {
  if (!header) return null;
  const seconds = Number(header);
  if (!Number.isFinite(seconds) || seconds < 0) return null;
  return Math.min(Math.round(seconds * 1000), MAX_RETRY_AFTER_MS);
}

export async function deliverPaidOrder(
  row: { orderId: string; body: string | null },
  deps: PaidOrderClientDeps = {},
): Promise<PaidOrderDelivery> {
  if (!row.body) {
    return { kind: "permanent", httpStatus: 0, error: "no request body was stored for this order" };
  }
  try {
    // A review instance never sends. Retry keeps the order queued instead of marking it delivered.
    assertMutationAllowed("Hub paid-order hand-off");
  } catch (error) {
    return { kind: "retry", httpStatus: null, error: error instanceof Error ? error.message : String(error), retryAfterMs: null };
  }

  const origin = await (deps.resolveOrigin ?? defaultOrigin)();
  if (!origin) return { kind: "retry", httpStatus: null, error: "Hub destination not configured", retryAfterMs: null };

  const secret = (deps.resolveSecret ?? ((path: string) => outboundSecret("website_to_hub", path)))(HUB_PAID_ORDER_PATH);
  if (!secret) {
    return { kind: "retry", httpStatus: null, error: "Hub destination not configured: WEBSITE_TO_HUB_SECRET is not set", retryAfterMs: null };
  }

  const headers = buildPaidOrderHeaders({ orderId: row.orderId, body: row.body, secret, now: (deps.now ?? (() => new Date()))() });
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), deps.timeoutMs ?? 15_000);
  try {
    const response = await (deps.fetchImpl ?? fetch)(`${origin}${HUB_PAID_ORDER_PATH}`, {
      method: "POST",
      headers,
      body: row.body,
      signal: controller.signal,
    });
    const raw = await response.text().catch(() => "");
    let parsed: unknown = null;
    try {
      parsed = raw ? JSON.parse(raw) : null;
    } catch {
      parsed = null;
    }

    if (response.status >= 200 && response.status < 300) {
      return {
        kind: "delivered",
        httpStatus: response.status,
        duplicate: response.status === 200,
        response: parsed,
        ...readPaidOrderSuccess(parsed),
      };
    }
    const error = `Hub ${HUB_PAID_ORDER_PATH} ${response.status}: ${raw.slice(0, 200)}`;
    if (response.status >= 400 && response.status < 500 && !RETRYABLE_4XX.has(response.status)) {
      return { kind: "permanent", httpStatus: response.status, error };
    }
    return {
      kind: "retry",
      httpStatus: response.status,
      error,
      retryAfterMs: retryAfterMs(response.headers?.get?.("retry-after")),
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return { kind: "retry", httpStatus: null, error: `Hub request failed: ${message}`, retryAfterMs: null };
  } finally {
    clearTimeout(timer);
  }
}