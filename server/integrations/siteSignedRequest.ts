/**
 * Website -> Hub signing for routes under /api/integrations/site/.
 *
 * X-DE-Timestamp is ISO 8601. X-DE-Signature is lowercase hex
 * HMAC-SHA256(WEBSITE_TO_HUB_SECRET, timestamp + "." + exact request bytes).
 * The paid-order hand-off uses the same scheme; these helpers are the copy
 * used by the mail routes until both live on the same branch.
 */
import { createHmac, timingSafeEqual } from "node:crypto";

export const SITE_SECRET_ENV = "WEBSITE_TO_HUB_SECRET";
export const SITE_TIMESTAMP_HEADER = "X-DE-Timestamp";
export const SITE_SIGNATURE_HEADER = "X-DE-Signature";
export const SITE_TIMESTAMP_SKEW_MS = 5 * 60 * 1000;

export function signSiteRequest(input: { secret: string; timestamp: string; rawBody: string | Buffer }): string {
  const body = typeof input.rawBody === "string" ? Buffer.from(input.rawBody, "utf8") : input.rawBody;
  return createHmac("sha256", input.secret)
    .update(Buffer.concat([Buffer.from(`${input.timestamp}.`, "utf8"), body]))
    .digest("hex");
}

export function siteRequestHeaders(input: {
  secret: string;
  rawBody: string | Buffer;
  now?: Date;
  idempotencyKey?: string;
}): Record<string, string> {
  const timestamp = (input.now ?? new Date()).toISOString();
  return {
    "Content-Type": "application/json",
    Accept: "application/json",
    ...(input.idempotencyKey ? { "Idempotency-Key": input.idempotencyKey } : {}),
    [SITE_TIMESTAMP_HEADER]: timestamp,
    [SITE_SIGNATURE_HEADER]: signSiteRequest({
      secret: input.secret,
      timestamp,
      rawBody: input.rawBody,
    }),
  };
}

export function timingSafeHexEqual(left: string, right: string): boolean {
  const a = Buffer.from(left, "hex");
  const b = Buffer.from(right, "hex");
  if (a.length !== b.length || a.length === 0) return false;
  return timingSafeEqual(a, b);
}

export function flagEnabled(name: string, env: NodeJS.ProcessEnv | Record<string, string | undefined> = process.env): boolean {
  return env[name] === "1";
}

export function retryAfterMs(header: string | null | undefined, capMs = 60_000): number | null {
  if (!header) return null;
  const seconds = Number(header);
  if (!Number.isFinite(seconds) || seconds < 0) return null;
  return Math.min(Math.round(seconds * 1000), capMs);
}
