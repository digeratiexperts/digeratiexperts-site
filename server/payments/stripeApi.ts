/**
 * Minimal Stripe REST client for the store (no SDK).
 *
 * Test mode only. A live secret key is refused here, so no real charge can be
 * taken from this code path until a separate, reviewed change allows it.
 * Keys are read from the environment and never logged.
 */

export const STRIPE_API_BASE = "https://api.stripe.com";
/** Pinned so a dashboard default change cannot alter request or event shapes. */
export const STRIPE_API_VERSION = "2025-09-30.clover";

export type StripeMode = "test";

export type StripeConfig =
  | { ok: true; secretKey: string; webhookSecret: string; mode: StripeMode }
  | { ok: false; reason: "not_configured" | "live_key_refused" | "webhook_secret_missing" };

export function stripeConfig(env: NodeJS.ProcessEnv = process.env): StripeConfig {
  const secretKey = (env.STRIPE_SECRET_KEY || "").trim();
  const webhookSecret = (env.STRIPE_WEBHOOK_SECRET || "").trim();
  if (!secretKey) return { ok: false, reason: "not_configured" };
  if (/^(sk|rk)_live_/.test(secretKey)) return { ok: false, reason: "live_key_refused" };
  if (!/^(sk|rk)_test_/.test(secretKey)) return { ok: false, reason: "not_configured" };
  if (!/^whsec_/.test(webhookSecret)) return { ok: false, reason: "webhook_secret_missing" };
  return { ok: true, secretKey, webhookSecret, mode: "test" };
}

/** Flatten nested params the way Stripe's form encoding expects: a[b][0][c]=v. */
export function encodeStripeForm(params: Record<string, unknown>): string {
  const pairs: string[] = [];
  const walk = (prefix: string, value: unknown) => {
    if (value === undefined || value === null) return;
    if (Array.isArray(value)) {
      value.forEach((item, index) => walk(`${prefix}[${index}]`, item));
      return;
    }
    if (typeof value === "object") {
      for (const [key, inner] of Object.entries(value as Record<string, unknown>)) walk(`${prefix}[${key}]`, inner);
      return;
    }
    pairs.push(`${encodeURIComponent(prefix)}=${encodeURIComponent(String(value))}`);
  };
  for (const [key, value] of Object.entries(params)) walk(key, value);
  return pairs.join("&");
}

export class StripeApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code: string | null,
    readonly type: string | null,
  ) {
    super(message);
    this.name = "StripeApiError";
  }
}

export interface StripeClientDeps {
  fetchImpl?: typeof fetch;
  env?: NodeJS.ProcessEnv;
  timeoutMs?: number;
}

export interface StripeClient {
  request<T = any>(
    method: "GET" | "POST",
    path: string,
    params?: Record<string, unknown>,
    options?: { idempotencyKey?: string },
  ): Promise<T>;
}

export function createStripeClient(deps: StripeClientDeps = {}): StripeClient {
  return {
    async request(method, path, params = {}, options = {}) {
      const config = stripeConfig(deps.env ?? process.env);
      if (!config.ok) throw new StripeApiError(`Stripe is not available: ${config.reason}`, 0, config.reason, null);
      const body = encodeStripeForm(params);
      const url = method === "GET" && body ? `${STRIPE_API_BASE}${path}?${body}` : `${STRIPE_API_BASE}${path}`;
      const headers: Record<string, string> = {
        Authorization: `Bearer ${config.secretKey}`,
        "Stripe-Version": STRIPE_API_VERSION,
      };
      if (method === "POST") headers["Content-Type"] = "application/x-www-form-urlencoded";
      if (options.idempotencyKey) headers["Idempotency-Key"] = options.idempotencyKey;

      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), deps.timeoutMs ?? 20_000);
      try {
        const response = await (deps.fetchImpl ?? fetch)(url, {
          method,
          headers,
          body: method === "POST" ? body : undefined,
          signal: controller.signal,
        });
        const json: any = await response.json().catch(() => ({}));
        if (!response.ok) {
          const err = json?.error ?? {};
          throw new StripeApiError(
            typeof err.message === "string" ? err.message.slice(0, 300) : `Stripe answered ${response.status}`,
            response.status,
            typeof err.code === "string" ? err.code : null,
            typeof err.type === "string" ? err.type : null,
          );
        }
        return json;
      } finally {
        clearTimeout(timer);
      }
    },
  };
}
