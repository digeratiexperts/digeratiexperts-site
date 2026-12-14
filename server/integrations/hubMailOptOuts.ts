/**
 * Marketing opt-out import, suppression checks and unsubscribe-link
 * lookups against the Hub. Off unless each flag is the exact string 1.
 *
 * The website never holds MAIL_UNSUBSCRIBE_SECRET and never mints a
 * token. It asks the Hub for the link, or uses unsubscribeUrls from a
 * marketing suppression check. Treat those URLs like addresses: never log them.
 *
 * A suppression check or unsubscribe-link call that cannot be read (503,
 * network, or missing config while the flag is on) is treated as "do not send".
 */
import { z } from "zod";
import { logger } from "../logger";
import { shouldBlockMutation } from "../stagingReviewGuard";
import { outboundSecret } from "./deSyncAuth";
import { flagEnabled, retryAfterMs, siteRequestHeaders } from "./siteSignedRequest";
import { hubOrigin } from "./techSalesClient";

export const SITE_OPT_OUT_IMPORT_CONTRACT = "de.site.opt-out-import/v1";
export const SITE_SUPPRESSION_CHECK_CONTRACT = "de.site.suppression-check/v1";
export const SITE_UNSUBSCRIBE_LINKS_CONTRACT = "de.site.unsubscribe-links/v1";
export const SITE_OPT_OUT_IMPORT_PATH = "/api/integrations/site/mail/opt-outs/import";
export const SITE_SUPPRESSION_CHECK_PATH = "/api/integrations/site/mail/suppression-check";
export const SITE_UNSUBSCRIBE_LINKS_PATH = "/api/integrations/site/mail/unsubscribe-links";
export const SITE_OPT_OUT_IMPORT_FLAG = "SITE_OPT_OUT_IMPORT_ENABLED";
export const SITE_SUPPRESSION_CHECK_FLAG = "SITE_SUPPRESSION_CHECK_ENABLED";
export const SITE_UNSUBSCRIBE_LINKS_FLAG = "SITE_UNSUBSCRIBE_LINKS_ENABLED";
export const SITE_OPT_OUT_IMPORT_MAX = 500;
export const SITE_SUPPRESSION_CHECK_MAX = 100;

const emailField = z.string().trim().min(3).max(254).email();

export const IMPORT_REJECTION_REASONS = [
  "invalid_entry",
  "unknown_field",
  "invalid_email",
  "invalid_date",
  "future_date",
] as const;
export type ImportRejectionReason = (typeof IMPORT_REJECTION_REASONS)[number];

export const importRejectionSchema = z.object({
  index: z.number().int().min(0),
  reason: z.enum(IMPORT_REJECTION_REASONS),
});

export const optOutImportResponseSchema = z.object({
  ok: z.literal(true),
  contract: z.literal(SITE_OPT_OUT_IMPORT_CONTRACT),
  received: z.number().int().min(0),
  added: z.number().int().min(0),
  alreadyListed: z.number().int().min(0),
  rejected: z.array(importRejectionSchema).default([]),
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
  unsubscribeUrls: z.array(z.string().nullable()).optional(),
});

export const unsubscribeLinksRequestSchema = z.strictObject({
  contract: z.literal(SITE_UNSUBSCRIBE_LINKS_CONTRACT),
  emails: z.array(emailField).min(1).max(SITE_SUPPRESSION_CHECK_MAX),
});

export const unsubscribeLinksResponseSchema = z.object({
  ok: z.literal(true),
  contract: z.literal(SITE_UNSUBSCRIBE_LINKS_CONTRACT),
  urls: z.array(z.string()),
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

export function siteUnsubscribeLinksEnabled(
  env: NodeJS.ProcessEnv | Record<string, string | undefined> = process.env,
): boolean {
  return flagEnabled(SITE_UNSUBSCRIBE_LINKS_FLAG, env);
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
  | { ok: true; received: number; added: number; alreadyListed: number; rejected: Array<{ index: number; reason: ImportRejectionReason }> }
  | { ok: false; kind: "disabled" | "not_configured" | "blocked" | "invalid" | "unavailable" | "unauthorized" | "network"; httpStatus?: number | null; retryAfterMs?: number | null; error?: string };

export type SuppressionCheckResult =
  | { ok: true; scope: "marketing" | "transactional"; suppressed: boolean[]; unsubscribeUrls?: Array<string | null> }
  | { ok: false; kind: "disabled" | "not_configured" | "unavailable" | "invalid" | "unauthorized" | "network"; httpStatus?: number | null; retryAfterMs?: number | null; error?: string; code?: string };

export type UnsubscribeLinksResult =
  | { ok: true; urls: string[] }
  | { ok: false; kind: "disabled" | "not_configured" | "unavailable" | "invalid" | "unauthorized" | "network"; httpStatus?: number | null; retryAfterMs?: number | null; error?: string; code?: string };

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

/** Encode a batch for the Hub. Entries are not pre-judged; the Hub returns `rejected` for bad ones. */
export function buildOptOutImportBody(entries: unknown[]): string {
  if (!Array.isArray(entries) || entries.length < 1 || entries.length > SITE_OPT_OUT_IMPORT_MAX) {
    throw new Error("invalid opt-out import");
  }
  return JSON.stringify({
    contract: SITE_OPT_OUT_IMPORT_CONTRACT,
    entries,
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

export function buildUnsubscribeLinksBody(emails: string[]): string {
  const parsed = unsubscribeLinksRequestSchema.safeParse({
    contract: SITE_UNSUBSCRIBE_LINKS_CONTRACT,
    emails,
  });
  if (!parsed.success) throw new Error("invalid unsubscribe link request");
  return JSON.stringify({
    contract: SITE_UNSUBSCRIBE_LINKS_CONTRACT,
    emails: parsed.data.emails,
  });
}

export async function importHubOptOuts(entries: unknown[], deps: SiteMailCallDeps = {}): Promise<OptOutImportResult> {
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
    logger.warn("Hub opt-out import failed");
    return { ok: false, kind: "network", error: "network" };
  }
  if (result.httpStatus === 200) {
    const parsed = optOutImportResponseSchema.safeParse(result.json);
    if (parsed.success) {
      return {
        ok: true,
        received: parsed.data.received,
        added: parsed.data.added,
        alreadyListed: parsed.data.alreadyListed,
        rejected: parsed.data.rejected,
      };
    }
    return { ok: false, kind: "unavailable", httpStatus: result.httpStatus, error: "unexpected opt-out import response" };
  }
  if (result.httpStatus === 401) return { ok: false, kind: "unauthorized", httpStatus: 401, retryAfterMs: result.retryAfterMs };
  if (result.httpStatus === 400) return { ok: false, kind: "invalid", httpStatus: 400, retryAfterMs: result.retryAfterMs };
  return { ok: false, kind: "unavailable", httpStatus: result.httpStatus, retryAfterMs: result.retryAfterMs };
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
    logger.warn("Hub suppression check failed");
    return { ok: false, kind: "network", error: "network" };
  }
  if (result.httpStatus === 200) {
    const parsed = suppressionCheckResponseSchema.safeParse(result.json);
    if (parsed.success && parsed.data.suppressed.length === input.emails.length) {
      if (
        parsed.data.unsubscribeUrls &&
        parsed.data.unsubscribeUrls.length !== input.emails.length
      ) {
        return { ok: false, kind: "unavailable", httpStatus: 200, error: "unexpected suppression check response" };
      }
      return {
        ok: true,
        scope: parsed.data.scope,
        suppressed: parsed.data.suppressed,
        ...(parsed.data.unsubscribeUrls ? { unsubscribeUrls: parsed.data.unsubscribeUrls } : {}),
      };
    }
    return { ok: false, kind: "unavailable", httpStatus: 200, error: "unexpected suppression check response" };
  }
  const code = typeof (result.json as { code?: unknown } | null)?.code === "string" ? (result.json as { code: string }).code : undefined;
  if (result.httpStatus === 401) return { ok: false, kind: "unauthorized", httpStatus: 401, retryAfterMs: result.retryAfterMs, code };
  if (result.httpStatus === 400) return { ok: false, kind: "invalid", httpStatus: 400, retryAfterMs: result.retryAfterMs, code };
  return { ok: false, kind: "unavailable", httpStatus: result.httpStatus, retryAfterMs: result.retryAfterMs, code };
}

export async function fetchHubUnsubscribeLinks(emails: string[], deps: SiteMailCallDeps = {}): Promise<UnsubscribeLinksResult> {
  const env = deps.env ?? process.env;
  if (!siteUnsubscribeLinksEnabled(env)) return { ok: false, kind: "disabled" };
  const resolved = resolveSiteCall(SITE_UNSUBSCRIBE_LINKS_PATH, deps);
  if ("error" in resolved) return { ok: false, kind: "not_configured" };

  let body: string;
  try {
    body = buildUnsubscribeLinksBody(emails);
  } catch (error) {
    return { ok: false, kind: "invalid", error: error instanceof Error ? error.message : String(error) };
  }

  const result = await postSigned(SITE_UNSUBSCRIBE_LINKS_PATH, body, deps);
  if ("error" in result) {
    logger.warn("Hub unsubscribe links were not available");
    return { ok: false, kind: "network", error: "network" };
  }
  if (result.httpStatus === 200) {
    const parsed = unsubscribeLinksResponseSchema.safeParse(result.json);
    if (parsed.success && parsed.data.urls.length === emails.length && parsed.data.urls.every((url) => typeof url === "string" && url.length > 0)) {
      return { ok: true, urls: parsed.data.urls };
    }
    return { ok: false, kind: "unavailable", httpStatus: 200, error: "unexpected unsubscribe links response" };
  }
  const code = typeof (result.json as { code?: unknown } | null)?.code === "string" ? (result.json as { code: string }).code : undefined;
  if (result.httpStatus === 401) return { ok: false, kind: "unauthorized", httpStatus: 401, retryAfterMs: result.retryAfterMs, code };
  if (result.httpStatus === 400) return { ok: false, kind: "invalid", httpStatus: 400, retryAfterMs: result.retryAfterMs, code };
  return { ok: false, kind: "unavailable", httpStatus: result.httpStatus, retryAfterMs: result.retryAfterMs, code };
}

/** True only when the Hub has confirmed every address is clear. Any other outcome is do-not-send. */
export function suppressionCheckAllowsSend(result: SuppressionCheckResult): boolean {
  return result.ok && result.suppressed.every((flag) => flag === false);
}

/** A marketing unsubscribe URL from a check, or null if that slot is missing or not a URL. Never logs the value. */
export function unsubscribeUrlFromCheck(result: SuppressionCheckResult, index = 0): string | null {
  if (!result.ok || !result.unsubscribeUrls) return null;
  const value = result.unsubscribeUrls[index];
  return typeof value === "string" && value.startsWith("https://") ? value : null;
}
