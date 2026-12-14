import { createHash } from "node:crypto";

/**
 * A non-secret identity for a Postgres URL: SHA-256 of host and database name.
 * User, password, and query string are never included or logged.
 */
export function databaseIdentityFingerprint(databaseUrl: string): string | null {
  try {
    const parsed = new URL(databaseUrl);
    const host = parsed.hostname.trim().toLowerCase();
    const database = decodeURIComponent(parsed.pathname.replace(/^\/+/, "")).trim().toLowerCase();
    if (!host || !database) return null;
    return createHash("sha256").update(`${host}|${database}`).digest("hex");
  } catch {
    return null;
  }
}

export function refusedDatabaseFingerprints(
  raw = process.env.REFUSE_DATABASE_FINGERPRINTS,
): string[] {
  return (raw ?? "")
    .split(/[\s,]+/)
    .map((value) => value.trim().toLowerCase())
    .filter(Boolean);
}

export function isRefusedDatabaseFingerprint(
  fingerprint: string,
  raw = process.env.REFUSE_DATABASE_FINGERPRINTS,
): boolean {
  return refusedDatabaseFingerprints(raw).includes(fingerprint.toLowerCase());
}

export type DatabaseIdentityGuardResult =
  | { ok: true; fingerprint: string | null }
  | { ok: false; fingerprint: string; reason: "refused" };

export function checkDatabaseIdentityGuard(
  databaseUrl: string | undefined,
  refusedRaw = process.env.REFUSE_DATABASE_FINGERPRINTS,
): DatabaseIdentityGuardResult {
  if (!databaseUrl) return { ok: true, fingerprint: null };
  const fingerprint = databaseIdentityFingerprint(databaseUrl);
  if (!fingerprint) return { ok: true, fingerprint: null };
  if (isRefusedDatabaseFingerprint(fingerprint, refusedRaw)) {
    return { ok: false, fingerprint, reason: "refused" };
  }
  return { ok: true, fingerprint };
}
