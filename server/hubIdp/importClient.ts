import { createPublicKey } from "node:crypto";
import { b64url, b64urlDecode, signedHeaders } from "./signing";
import type { FetchLike } from "./oidc";

/**
 * Site-to-Hub account import (contract de.portal-idp.import/v1). Builds the
 * three payloads from site accounts, splits them into batches of 200 and, only
 * when asked, posts them signed with WEBSITE_TO_HUB_SECRET. Dry runs report
 * counts only and never print account data.
 */

export const IMPORT_CONTRACT = "de.portal-idp.import/v1";
export const IMPORT_BATCH_MAX = 200;

export interface ImportSiteUser {
  id: string;
  email: string;
  fullName: string;
  role: string;
  clientId?: string | null;
  clientRoles?: string[];
  isCompanyItContact?: boolean;
  emailVerified?: boolean;
  isActive?: boolean;
  sessionsValidAfter?: Date | null;
  mfaEnabled?: boolean;
  mfaMethod?: string | null;
  mfaTotpSecret?: string | null;
  mfaPasskeys?: Array<{
    id: string;
    publicKey: string;
    algorithm: number;
    signCount: number;
    transports: string[];
    rpId: string;
    nickname?: string;
  }>;
}

export interface ImportSiteClient {
  id: string;
  hubAccountId?: string | null;
}

export interface IdentityItem {
  siteUserId: string;
  email: string;
  fullName: string;
  emailVerified: boolean;
  portalClientId: string | null;
  hubAccountId: number | null;
  roles: string[];
  billingAccess: boolean;
  active: boolean;
  sessionsValidAfter: string | null;
}

export interface TotpItem {
  siteUserId: string;
  enabled: boolean;
  secret?: string;
}

export interface PasskeyItem {
  siteUserId: string;
  passkeys: Array<{ credentialId: string; publicKey: string; counter: number; transports: string[]; rpId: string; label: string | null }>;
}

const BILLING_ROLES = new Set(["owner", "billing", "company_it_contact"]);

export function identityItem(user: ImportSiteUser, clients: Map<string, ImportSiteClient>): IdentityItem {
  const client = user.clientId ? clients.get(user.clientId) : undefined;
  const hubAccount = client?.hubAccountId && /^\d+$/.test(client.hubAccountId) ? Number(client.hubAccountId) : null;
  const roles = Array.from(new Set([...(user.clientRoles ?? []), user.role].filter(Boolean)));
  return {
    siteUserId: user.id,
    email: user.email.trim().toLowerCase(),
    fullName: user.fullName,
    emailVerified: user.emailVerified === true,
    portalClientId: user.clientId ?? null,
    hubAccountId: hubAccount,
    roles,
    billingAccess: user.isCompanyItContact === true || roles.some((r) => BILLING_ROLES.has(r)),
    active: user.isActive !== false,
    sessionsValidAfter: user.sessionsValidAfter ? new Date(user.sessionsValidAfter).toISOString() : null,
  };
}

/** Backup codes are stored hashed on the site, so they are never sent. */
export function totpItem(user: ImportSiteUser): TotpItem {
  const secret = (user.mfaTotpSecret ?? "").replace(/\s+/g, "").toUpperCase();
  const enabled = user.mfaEnabled === true && user.mfaMethod === "totp" && /^[A-Z2-7]{16,}=*$/.test(secret);
  return enabled ? { siteUserId: user.id, enabled: true, secret } : { siteUserId: user.id, enabled: false };
}

// --- SPKI DER -> COSE_Key (RFC 9053), the shape the Hub stores ---

function cborHead(major: number, value: number): Buffer {
  if (value < 24) return Buffer.from([(major << 5) | value]);
  if (value < 256) return Buffer.from([(major << 5) | 24, value]);
  if (value < 65536) return Buffer.from([(major << 5) | 25, value >> 8, value & 0xff]);
  throw new Error("cbor value too large");
}

function cborInt(n: number): Buffer {
  return n >= 0 ? cborHead(0, n) : cborHead(1, -1 - n);
}

function cborMap(entries: Array<[number, number | Buffer]>): Buffer {
  const parts: Buffer[] = [cborHead(5, entries.length)];
  for (const [k, v] of entries) {
    parts.push(cborInt(k));
    parts.push(Buffer.isBuffer(v) ? Buffer.concat([cborHead(2, v.length), v]) : cborInt(v));
  }
  return Buffer.concat(parts);
}

export function spkiToCoseKey(spkiB64url: string, algorithm: number): string {
  const jwk = createPublicKey({ key: b64urlDecode(spkiB64url), format: "der", type: "spki" }).export({ format: "jwk" }) as Record<string, string>;
  if (jwk.kty === "EC" && jwk.crv === "P-256") {
    return b64url(cborMap([[1, 2], [3, algorithm || -7], [-1, 1], [-2, b64urlDecode(jwk.x)], [-3, b64urlDecode(jwk.y)]]));
  }
  if (jwk.kty === "OKP" && jwk.crv === "Ed25519") {
    return b64url(cborMap([[1, 1], [3, algorithm || -8], [-1, 6], [-2, b64urlDecode(jwk.x)]]));
  }
  if (jwk.kty === "RSA") {
    return b64url(cborMap([[1, 3], [3, algorithm || -257], [-1, b64urlDecode(jwk.n)], [-2, b64urlDecode(jwk.e)]]));
  }
  throw new Error("unsupported passkey key type");
}

export function passkeyItem(user: ImportSiteUser): { item: PasskeyItem; skipped: number } {
  let skipped = 0;
  const passkeys: PasskeyItem["passkeys"] = [];
  for (const pk of user.mfaPasskeys ?? []) {
    try {
      passkeys.push({
        credentialId: pk.id,
        publicKey: spkiToCoseKey(pk.publicKey, pk.algorithm),
        counter: Math.max(0, Math.floor(pk.signCount || 0)),
        transports: Array.isArray(pk.transports) ? pk.transports : [],
        rpId: pk.rpId,
        label: pk.nickname ? pk.nickname.slice(0, 100) : null,
      });
    } catch {
      skipped += 1;
    }
  }
  return { item: { siteUserId: user.id, passkeys }, skipped };
}

export function batches<T>(items: T[], size = IMPORT_BATCH_MAX): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}

export interface ImportPlan {
  identities: IdentityItem[];
  totp: TotpItem[];
  passkeys: PasskeyItem[];
  skippedPasskeys: number;
}

export function buildImportPlan(users: ImportSiteUser[], clients: ImportSiteClient[]): ImportPlan {
  const clientMap = new Map(clients.map((c) => [c.id, c]));
  const plan: ImportPlan = { identities: [], totp: [], passkeys: [], skippedPasskeys: 0 };
  for (const user of users) {
    plan.identities.push(identityItem(user, clientMap));
    plan.totp.push(totpItem(user));
    const { item, skipped } = passkeyItem(user);
    plan.skippedPasskeys += skipped;
    if (item.passkeys.length > 0) plan.passkeys.push(item);
  }
  return plan;
}

/** Counts only, safe to print. */
export function summarizePlan(plan: ImportPlan) {
  return {
    identities: plan.identities.length,
    activeIdentities: plan.identities.filter((i) => i.active).length,
    totpEnabled: plan.totp.filter((t) => t.enabled).length,
    usersWithPasskeys: plan.passkeys.length,
    passkeys: plan.passkeys.reduce((n, p) => n + p.passkeys.length, 0),
    skippedPasskeys: plan.skippedPasskeys,
    batches: {
      identities: batches(plan.identities).length,
      totp: batches(plan.totp).length,
      passkeys: batches(plan.passkeys).length,
    },
  };
}

export type ImportKind = "identities" | "totp" | "passkeys";

export function importRequest(issuer: string, kind: ImportKind, items: unknown[], secret: string, now = new Date()) {
  if (items.length > IMPORT_BATCH_MAX) throw new Error(`at most ${IMPORT_BATCH_MAX} items per call`);
  const body = JSON.stringify(kind === "identities" ? { contract: IMPORT_CONTRACT, users: items } : { contract: IMPORT_CONTRACT, items });
  return { url: `${issuer.replace(/\/+$/, "")}/import/${kind}`, body, headers: signedHeaders(secret, body, now) };
}

export async function sendImport(
  issuer: string,
  plan: ImportPlan,
  secret: string,
  fetchImpl: FetchLike = fetch,
): Promise<Array<{ kind: ImportKind; batch: number; status: number; results: Record<string, number> }>> {
  const report: Array<{ kind: ImportKind; batch: number; status: number; results: Record<string, number> }> = [];
  // Identities first: TOTP and passkeys answer unknown_user for anyone not imported yet.
  const order: Array<[ImportKind, unknown[]]> = [
    ["identities", plan.identities],
    ["totp", plan.totp],
    ["passkeys", plan.passkeys],
  ];
  for (const [kind, items] of order) {
    let index = 0;
    for (const batch of batches(items)) {
      const req = importRequest(issuer, kind, batch, secret);
      const res = await fetchImpl(req.url, { method: "POST", headers: req.headers, body: req.body });
      const json: any = await res.json().catch(() => null);
      const results: Record<string, number> = {};
      for (const r of Array.isArray(json?.results) ? json.results : []) {
        const key = typeof r?.result === "string" ? r.result : typeof r?.status === "string" ? r.status : "unknown";
        results[key] = (results[key] ?? 0) + 1;
      }
      report.push({ kind, batch: index++, status: res.status, results });
      if (res.status !== 200) return report;
    }
  }
  return report;
}

/** Sends go only to a staging, test or local issuer, never from a production process. */
export function importTargetAllowed(issuer: string, env: NodeJS.ProcessEnv = process.env): { ok: boolean; reason?: string } {
  let host = "";
  try {
    host = new URL(issuer).host.toLowerCase();
  } catch {
    return { ok: false, reason: "PORTAL_IDP_ISSUER is not a URL" };
  }
  if (env.NODE_ENV === "production") return { ok: false, reason: "refusing to send from a production process" };
  const nonProd = /(^|[.-])(staging|stage|test|dev|sandbox)([.-]|$)|^localhost(:|$)|^127\.0\.0\.1(:|$)/.test(host);
  return nonProd ? { ok: true } : { ok: false, reason: `issuer host ${host} is not a staging, test or local host` };
}
