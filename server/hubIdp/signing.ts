import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";

export const DE_TIMESTAMP_HEADER = "x-de-timestamp";
export const DE_SIGNATURE_HEADER = "x-de-signature";
export const SIGNATURE_WINDOW_MS = 5 * 60 * 1000;

export function b64url(input: Buffer): string {
  return input.toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function b64urlDecode(input: string): Buffer {
  return Buffer.from(input.replace(/-/g, "+").replace(/_/g, "/"), "base64");
}

export function randomToken(bytes = 32): string {
  return b64url(randomBytes(bytes));
}

export function sha256b64url(value: string): string {
  return b64url(createHash("sha256").update(value).digest());
}

export function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a, "utf8");
  const bb = Buffer.from(b, "utf8");
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}

/** hex(HMAC-SHA256(secret, timestamp + "." + rawBody)) — the DE header scheme. */
export function deSignature(secret: string, timestamp: string, rawBody: string | Buffer): string {
  return createHmac("sha256", secret).update(`${timestamp}.`).update(rawBody).digest("hex");
}

export function signedHeaders(secret: string, rawBody: string, now: Date = new Date()): Record<string, string> {
  const timestamp = now.toISOString();
  return {
    "Content-Type": "application/json",
    "X-DE-Timestamp": timestamp,
    "X-DE-Signature": deSignature(secret, timestamp, rawBody),
  };
}

export type SignatureCheck = { ok: true } | { ok: false; error: "missing_headers" | "stale_timestamp" | "bad_signature" };

export function verifyDeSignature(input: {
  secret: string;
  timestamp: string | undefined;
  signature: string | undefined;
  rawBody: Buffer;
  nowMs?: number;
}): SignatureCheck {
  const timestamp = (input.timestamp ?? "").trim();
  const signature = (input.signature ?? "").trim().toLowerCase();
  if (!timestamp || !signature) return { ok: false, error: "missing_headers" };
  const sentAt = Date.parse(timestamp);
  const now = input.nowMs ?? Date.now();
  if (!Number.isFinite(sentAt) || Math.abs(now - sentAt) > SIGNATURE_WINDOW_MS) {
    return { ok: false, error: "stale_timestamp" };
  }
  const expected = deSignature(input.secret, timestamp, input.rawBody);
  if (!/^[0-9a-f]{64}$/.test(signature) || !timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) {
    return { ok: false, error: "bad_signature" };
  }
  return { ok: true };
}
