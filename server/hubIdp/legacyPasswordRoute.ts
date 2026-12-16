import express, { type Express, type Request, type Response } from "express";
import bcrypt from "bcrypt";
import { randomBytes } from "node:crypto";
import { HUB_IDP_LEGACY_VERIFY_PATH } from "./config";
import { DE_SIGNATURE_HEADER, DE_TIMESTAMP_HEADER, verifyDeSignature } from "./signing";

export const LEGACY_PASSWORD_CONTRACT = "de.portal-idp.legacy-password/v1";

export interface LegacyPasswordUser {
  password?: string | null;
  isActive?: boolean;
  disabled?: boolean;
  status?: string | null;
}

export interface LegacyPasswordDeps {
  enabled: () => boolean;
  secret: () => string;
  findUserById: (siteUserId: string) => LegacyPasswordUser | null | undefined;
  compare: (password: string, hash: string) => Promise<boolean>;
  dummyHash: () => Promise<string>;
  now: () => number;
}

let dummyHash: Promise<string> | null = null;

/** A cost-12 hash of random bytes, so an unknown user costs the same compare as a known one. */
function defaultDummyHash(): Promise<string> {
  dummyHash ??= bcrypt.hash(randomBytes(24).toString("hex"), 12);
  return dummyHash;
}

export function isBcryptHash(value: unknown): value is string {
  return typeof value === "string" && /^\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}$/.test(value);
}

type Parsed = { ok: true; siteUserId: string; password: string } | { ok: false };

export function parseLegacyBody(raw: Buffer): Parsed {
  let body: unknown;
  try {
    body = JSON.parse(raw.toString("utf8"));
  } catch {
    return { ok: false };
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) return { ok: false };
  const keys = Object.keys(body).sort().join(",");
  if (keys !== "contract,password,siteUserId") return { ok: false };
  const { contract, siteUserId, password } = body as Record<string, unknown>;
  if (contract !== LEGACY_PASSWORD_CONTRACT) return { ok: false };
  if (typeof siteUserId !== "string" || !siteUserId || siteUserId.length > 128) return { ok: false };
  if (typeof password !== "string" || !password || password.length > 1024) return { ok: false };
  return { ok: true, siteUserId, password };
}

export function createLegacyPasswordHandler(deps: LegacyPasswordDeps) {
  return async function legacyPasswordHandler(req: Request, res: Response) {
    res.set("Cache-Control", "no-store");
    // Never log or echo the body: it carries a password.
    if (!deps.enabled()) return res.status(404).json({ error: "not_found" });
    const secret = deps.secret();
    if (!secret) return res.status(503).json({ error: "integration_not_configured" });
    const raw = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
    const check = verifyDeSignature({
      secret,
      timestamp: req.get(DE_TIMESTAMP_HEADER),
      signature: req.get(DE_SIGNATURE_HEADER),
      rawBody: raw,
      nowMs: deps.now(),
    });
    if (!check.ok) return res.status(401).json({ error: check.error });
    const parsed = parseLegacyBody(raw);
    if (!parsed.ok) return res.status(422).json({ error: "invalid_body" });

    const user = deps.findUserById(parsed.siteUserId);
    const usable =
      !!user && isBcryptHash(user.password) && user.isActive !== false && !user.disabled && user.status !== "disabled" && user.status !== "revoked";
    let matches = false;
    try {
      matches = await deps.compare(parsed.password, usable ? (user!.password as string) : await deps.dummyHash());
    } catch {
      return res.status(503).json({ error: "unavailable" });
    }
    return res.status(200).json({ valid: usable && matches });
  };
}

/** Mount before the global JSON parser: the signature covers the raw bytes. */
export function registerLegacyPasswordRoute(app: Express, deps: Omit<LegacyPasswordDeps, "compare" | "now" | "dummyHash"> & Partial<Pick<LegacyPasswordDeps, "compare" | "now" | "dummyHash">>) {
  app.post(
    HUB_IDP_LEGACY_VERIFY_PATH,
    express.raw({ type: "application/json", limit: "8kb" }),
    createLegacyPasswordHandler({ compare: (p, h) => bcrypt.compare(p, h), now: Date.now, dummyHash: defaultDummyHash, ...deps }),
  );
}
