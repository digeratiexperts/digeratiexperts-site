/**
 * Marketing opt-out import and suppression checks against the Hub
 * (de.site.opt-out-import/v1 and de.site.suppression-check/v1).
 *
 * Both are off unless their flag is the exact string 1. A suppression check
 * that cannot be read (503, network, or missing config while the flag is on)
 * is treated as "do not send".
 */
import { z } from "zod";
import { logger } from "../logger";
import { shouldBlockMutation } from "../stagingReviewGuard";
import { outboundSecret } from "./deSyncAuth";
import { flagEnabled, retryAfterMs, siteRequestHeaders } from "./siteSignedRequest";
import { hubOrigin } from "./techSalesClient";

export const SITE_OPT_OUT_IMPORT_CONTRACT = "de.site.opt-out-import/v1";
export const SITE_SUPPRESSION_CHECK_CONTRACT = "de.site.suppression-check/v1";
export const SITE_OPT_OUT_IMPORT_PATH = "/api/integrations/site/mail/opt-outs/import";
export const SITE_SUPPRESSION_CHECK_PATH = "/api/integrations/site/mail/suppression-check";
export const SITE_OPT_OUT_IMPORT_FLAG = "SITE_OPT_OUT_IMPORT_ENABLED";
export const SITE_SUPPRESSION_CHECK_FLAG = "SITE_SUPPRESSION_CHECK_ENABLED";
export const SITE_OPT_OUT_IMPORT_MAX = 500;
export const SITE_SUPPRESSION_CHECK_MAX = 100;

const emailField = z.string().trim().min(3).max(254).email();

export const optOutEntrySchema = z.strictObject({
  email: emailField,
  optedOutAt: z.string().datetime({ offset: true }),
});

export const optOutImportRequestSchema = z.strictObject({
  contract: z.literal(SITE_OPT_OUT_IMPORT_CONTRACT),
  entries: z.array(optOutEntrySchema).min(1).max(SITE_OPT_OUT_IMPORT_MAX),
});

export const optOutImportResponseSchema = z.object({
  ok: z.literal(true),
  contract: z.literal(SITE_OPT_OUT_IMPORT_CONTRACT),
  received: z.number().int().min(0),
  added: z.number().int().min(0),
  alreadyListed: z.number().int().min(0),
});

export const suppressionCheckRequestSchema = z.strictObject({
  contract: z.literal(SITE_SUPPRESSION_CHECK_CONTRACT),
  scope: z.enum(["marketing", "transactional"]),
  emails: z.array(emailField).min(1).max(SITE_SUPPRESSION_CHECK_MAX),
});

export const suppressionCheckResponseSchema = z.object({
  ok: z.literal(true),
  contract: z.literal(SITE_SUPPRESSION_CHECK_CONTRACT),
  scope: z.enum(["marketing", "transactional"]),
  suppressed: z.array(z.boolean()),
});

export function siteOptOutImportEnabled(
  env: NodeJS.ProcessEnv | Record<string, string | undefined> = process.env,
): boolean {
  return flagEnabled(SITE_OPT_OUT_IMPORT_FLAG, env);
}

export function siteSuppressionCheckEnabled(
  env: NodeJS.ProcessEnv | Record<string, string | undefined> = process.env,
): boolean {
  return flagEnabled(SITE_SUPPRESSION_CHECK_FLAG, env);
}

export interface SiteMailCallDeps {
  fetchImpl?: typeof fetch;
  resolveOrigin?: () => string | null;
  resolveSecret?: () => string;
  now?: () => Date;
  timeoutMs?: number;
  env?: NodeJS.ProcessEnv | Record<string, string | undefined>;
}

export type OptOutImportResult =
  | { ok: true; received: number; added: number; alreadyListed: number }
  | { ok: false; kind: "disabled" | "not_configured" | "blocked" | "invalid" | "unavailable" | "unauthorized" | "network"; httpStatus?: number | null; retryAfterMs?: number | null; error?: string };

export type SuppressionCheckResult =
  | { ok: true; scope: "marketing" | "transactional"; suppressed: boolean[] }
  | { ok: false; kind: "disabled" | "not_configured" | "unavailable" | "invalid" | "unauthorized" | "network"; httpStatus?: number | null; retryAfterMs?: number | null; error?: string };

function resolveSiteCall(path: string, deps: SiteMailCallDeps): { origin: string; secret: string } | { error: "not_configured" } {
  const origin = (deps.resolveOrigin ?? hubOrigin)();
  const secret = (deps.resolveSecret ?? (() => outboundSecret("website_to_hub", path)))();
  if (!origin || !secret) return { error: "not_configured" };
  return { origin, secret };
}

async function postSigned(
  path: string,
  body: string,
  deps: SiteMailCallDeps,
): Promise<{ httpStatus: number; raw: string; json: unknown; retryAfterMs: number | null } | { error: "network"; message: string }> {
  const resolved = resolveSiteCall(path, deps);
  if ("error" in resolved) throw new Error("not_configured");
  const headers = siteRequestHeaders({ secret: resolved.secret, rawBody: body, now: deps.now?.() });
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), deps.timeoutMs ?? 15_000);
  try {
    const response = await (deps.fetchImpl ?? fetch)(`${resolved.origin}${path}`, {
      method: "POST",
      headers,
      body,
      signal: controller.signal,
    });
    const raw = await response.text().catch(() => "");
    let json: unknown = null;
    try {
      json = raw ? JSON.parse(raw) : null;
    } catch {
      json = null;
    }
    return { httpStatus: response.status, raw, json, retryAfterMs: retryAfterMs(response.headers?.get?.("retry-after")) };
  } catch (error) {
    return { error: "network", message: error instanceof Error ? error.message : String(error) };
  } finally {
    clearTimeout(timer);
  }
}

export function buildOptOutImportBody(entries: Array<{ email: string; optedOutAt: string }>): string {
  const parsed = optOutImportRequestSchema.safeParse({ contract: SITE_OPT_OUT_IMPORT_CONTRACT, entries });
  if (!parsed.success) throw new Error("invalid opt-out import");
  return JSON.stringify({
    contract: SITE_OPT_OUT_IMPORT_CONTRACT,
    entries: parsed.data.entries,
  });
}

export function buildSuppressionCheckBody(input: { scope: "marketing" | "transactional"; emails: string[] }): string {
  const parsed = suppressionCheckRequestSchema.safeParse({
    contract: SITE_SUPPRESSION_CHECK_CONTRACT,
    scope: input.scope,
    emails: input.emails,
  });
  if (!parsed.success) throw new Error("invalid suppression check");
  return JSON.stringify({
    contract: SITE_SUPPRESSION_CHECK_CONTRACT,
    scope: parsed.data.scope,
    emails: parsed.data.emails,
  });
}

export async function importHubOptOuts(
  entries: Array<{ email: string; optedOutAt: string }>,
  deps: SiteMailCallDeps = {},
): Promise<OptOutImportResult> {
  const env = deps.env ?? process.env;
  if (!siteOptOutImportEnabled(env)) return { ok: false, kind: "disabled" };
  if (shouldBlockMutation("Hub opt-out import")) return { ok: false, kind: "blocked" };
  const resolved = resolveSiteCall(SITE_OPT_OUT_IMPORT_PATH, deps);
  if ("error" in resolved) return { ok: false, kind: "not_configured" };

  let body: string;
  try {
    body = buildOptOutImportBody(entries);
  } catch (error) {
    return { ok: false, kind: "invalid", error: error instanceof Error ? error.message : String(error) };
  }

  const result = await postSigned(SITE_OPT_OUT_IMPORT_PATH, body, deps);
  if ("error" in result) {
    logger.warn("Hub opt-out import failed", { error: result.message });
    return { ok: false, kind: "network", error: result.message };
  }
  if (result.httpStatus === 200) {
    const parsed = optOutImportResponseSchema.safeParse(result.json);
    if (parsed.success) {
      return { ok: true, received: parsed.data.received, added: parsed.data.added, alreadyListed: parsed.data.alreadyListed };
    }
    return { ok: false, kind: "unavailable", httpStatus: result.httpStatus, error: "unexpected opt-out import response" };
  }
  if (result.httpStatus === 401) return { ok: false, kind: "unauthorized", httpStatus: 401, retryAfterMs: result.retryAfterMs };
  if (result.httpStatus === 400) return { ok: false, kind: "invalid", httpStatus: 400, retryAfterMs: result.retryAfterMs };
  return { ok: false, kind: "unavailable", httpStatus: result.httpStatus, retryAfterMs: result.retryAfterMs, error: result.raw.slice(0, 200) };
}

export async function checkHubSuppression(
  input: { scope: "marketing" | "transactional"; emails: string[] },
  deps: SiteMailCallDeps = {},
): Promise<SuppressionCheckResult> {
  const env = deps.env ?? process.env;
  if (!siteSuppressionCheckEnabled(env)) return { ok: false, kind: "disabled" };
  const resolved = resolveSiteCall(SITE_SUPPRESSION_CHECK_PATH, deps);
  if ("error" in resolved) return { ok: false, kind: "not_configured" };

  let body: string;
  try {
    body = buildSuppressionCheckBody(input);
  } catch (error) {
    return { ok: false, kind: "invalid", error: error instanceof Error ? error.message : String(error) };
  }

  const result = await postSigned(SITE_SUPPRESSION_CHECK_PATH, body, deps);
  if ("error" in result) {
    logger.warn("Hub suppression check failed", { error: result.message });
    return { ok: false, kind: "network", error: result.message };
  }
  if (result.httpStatus === 200) {
    const parsed = suppressionCheckResponseSchema.safeParse(result.json);
    if (parsed.success && parsed.data.suppressed.length === input.emails.length) {
      return { ok: true, scope: parsed.data.scope, suppressed: parsed.data.suppressed };
    }
    // A 200 we cannot read is still "do not send".
    return { ok: false, kind: "unavailable", httpStatus: 200, error: "unexpected suppression check response" };
  }
  if (result.httpStatus === 401) return { ok: false, kind: "unauthorized", httpStatus: 401, retryAfterMs: result.retryAfterMs };
  if (result.httpStatus === 400) return { ok: false, kind: "invalid", httpStatus: 400, retryAfterMs: result.retryAfterMs };
  return { ok: false, kind: "unavailable", httpStatus: result.httpStatus, retryAfterMs: result.retryAfterMs, error: result.raw.slice(0, 200) };
}

/** True only when the Hub has confirmed every address is clear. Any other outcome is do-not-send. */
export function suppressionCheckAllowsSend(result: SuppressionCheckResult): boolean {
  return result.ok && result.suppressed.every((flag) => flag === false);
}
