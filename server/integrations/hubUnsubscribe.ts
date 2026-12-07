/**
 * One-click unsubscribe links that point at the Hub.
 *
 * The Hub mints tokens as v1.<base64url(email)>.<base64url(mac)>, with the mac
 * keyed by MAIL_UNSUBSCRIBE_SECRET. The website uses the same secret and
 * formula so marketing mail can carry https://<hub>/api/mail/unsubscribe/<token>.
 * Off unless SITE_HUB_UNSUBSCRIBE_LINKS=1, and only when the secret and Hub
 * origin are both set.
 */
import { createHmac, timingSafeEqual } from "node:crypto";
import { flagEnabled } from "./siteSignedRequest";
import { hubOrigin } from "./techSalesClient";

export const MAIL_UNSUBSCRIBE_SECRET_ENV = "MAIL_UNSUBSCRIBE_SECRET";
export const SITE_HUB_UNSUBSCRIBE_LINKS_FLAG = "SITE_HUB_UNSUBSCRIBE_LINKS";
export const HUB_UNSUBSCRIBE_PATH = "/api/mail/unsubscribe";

const VERSION = "v1";
const LABEL = "mail-unsubscribe/v1/";
const MAX_ADDRESS_LENGTH = 254;

export function siteHubUnsubscribeLinksEnabled(
  env: NodeJS.ProcessEnv | Record<string, string | undefined> = process.env,
): boolean {
  return flagEnabled(SITE_HUB_UNSUBSCRIBE_LINKS_FLAG, env);
}

export function normalizeUnsubscribeAddress(address: string): string {
  return address.trim().toLowerCase();
}

function mac(address: string, secret: string): Buffer {
  return createHmac("sha256", secret).update(`${LABEL}${address}`, "utf8").digest();
}

export function signUnsubscribeToken(address: string, secret: string): string {
  const normalized = normalizeUnsubscribeAddress(address);
  if (!normalized || normalized.length > MAX_ADDRESS_LENGTH || !normalized.includes("@")) {
    throw new Error("An unsubscribe token needs an email address.");
  }
  if (!secret.trim()) throw new Error("An unsubscribe token needs a signing secret.");
  return [VERSION, Buffer.from(normalized, "utf8").toString("base64url"), mac(normalized, secret).toString("base64url")].join(".");
}

export function verifyUnsubscribeToken(token: string, secret: string): string | null {
  if (!secret.trim() || token.length > 600) return null;
  const parts = token.split(".");
  if (parts.length !== 3 || parts[0] !== VERSION) return null;
  const [, encodedAddress, encodedMac] = parts as [string, string, string];
  if (!/^[A-Za-z0-9_-]+$/.test(encodedAddress) || !/^[A-Za-z0-9_-]+$/.test(encodedMac)) return null;
  const address = Buffer.from(encodedAddress, "base64url").toString("utf8");
  if (!address || address !== normalizeUnsubscribeAddress(address) || address.length > MAX_ADDRESS_LENGTH || !address.includes("@")) {
    return null;
  }
  const given = Buffer.from(encodedMac, "base64url");
  const expected = mac(address, secret);
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
  return address;
}

export function hubUnsubscribeUrl(input: {
  address: string;
  secret?: string;
  origin?: string | null;
  env?: NodeJS.ProcessEnv | Record<string, string | undefined>;
}): string | null {
  const env = input.env ?? process.env;
  if (!siteHubUnsubscribeLinksEnabled(env)) return null;
  const secret = (input.secret ?? env[MAIL_UNSUBSCRIBE_SECRET_ENV] ?? "").trim();
  const origin = (input.origin ?? hubOrigin())?.replace(/\/$/, "") ?? "";
  if (!secret || !origin) return null;
  try {
    const token = signUnsubscribeToken(input.address, secret);
    return `${origin}${HUB_UNSUBSCRIBE_PATH}/${token}`;
  } catch {
    return null;
  }
}
