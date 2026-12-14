import { createHmac, timingSafeEqual } from "crypto";

/**
 * Verifies the Stripe-Signature header on a webhook delivery.
 *
 * Header: t=<unix seconds>,v1=<hex HMAC-SHA256>[,v1=...]. The signed payload
 * is `${t}.${raw body}` with the endpoint's signing secret. Deliveries older
 * or newer than the tolerance are refused so a captured request cannot be
 * replayed later.
 */

export const STRIPE_SIGNATURE_TOLERANCE_SECONDS = 300;

export type StripeSignatureCheck =
  | { ok: true; timestamp: number }
  | { ok: false; reason: "missing_header" | "malformed_header" | "stale_timestamp" | "bad_signature" };

export function signStripePayload(payload: string, secret: string, timestamp: number): string {
  return createHmac("sha256", secret).update(`${timestamp}.${payload}`, "utf8").digest("hex");
}

export function verifyStripeSignature(input: {
  payload: string;
  header: string | undefined | null;
  secret: string;
  nowSeconds?: number;
  toleranceSeconds?: number;
}): StripeSignatureCheck {
  if (!input.header) return { ok: false, reason: "missing_header" };
  let timestamp: number | null = null;
  const signatures: string[] = [];
  for (const part of input.header.split(",")) {
    const [key, value] = part.split("=", 2).map((s) => s?.trim());
    if (key === "t" && value && /^\d+$/.test(value)) timestamp = Number(value);
    if (key === "v1" && value && /^[a-f0-9]{64}$/.test(value)) signatures.push(value);
  }
  if (timestamp === null || signatures.length === 0) return { ok: false, reason: "malformed_header" };

  const now = input.nowSeconds ?? Math.floor(Date.now() / 1000);
  if (Math.abs(now - timestamp) > (input.toleranceSeconds ?? STRIPE_SIGNATURE_TOLERANCE_SECONDS)) {
    return { ok: false, reason: "stale_timestamp" };
  }

  const expected = Buffer.from(signStripePayload(input.payload, input.secret, timestamp), "utf8");
  const match = signatures.some((sig) => {
    const given = Buffer.from(sig, "utf8");
    return given.length === expected.length && timingSafeEqual(given, expected);
  });
  return match ? { ok: true, timestamp } : { ok: false, reason: "bad_signature" };
}

/** Builds a valid header for tests and local replays. */
export function stripeSignatureHeader(payload: string, secret: string, timestamp: number): string {
  return `t=${timestamp},v1=${signStripePayload(payload, secret, timestamp)}`;
}
