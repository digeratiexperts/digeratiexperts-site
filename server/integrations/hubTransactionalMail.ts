/**
 * Send sign-in, password-reset and email-verification mail through the Hub
 * (de.site.transactional-mail/v1). Off unless SITE_TRANSACTIONAL_MAIL_ENABLED=1.
 * When the flag is on, these three messages never go through another sender.
 */
import { randomBytes } from "node:crypto";
import { z } from "zod";
import { logger } from "../logger";
import { shouldBlockMutation } from "../stagingReviewGuard";
import { outboundSecret } from "./deSyncAuth";
import { flagEnabled, retryAfterMs, siteRequestHeaders } from "./siteSignedRequest";
import { hubOrigin } from "./techSalesClient";

export const SITE_TRANSACTIONAL_MAIL_CONTRACT = "de.site.transactional-mail/v1";
export const SITE_TRANSACTIONAL_MAIL_PATH = "/api/integrations/site/mail/transactional";
export const SITE_TRANSACTIONAL_MAIL_FLAG = "SITE_TRANSACTIONAL_MAIL_ENABLED";
export const SITE_TRANSACTIONAL_MAIL_TEMPLATES = ["sign-in-code", "password-reset", "email-verification"] as const;
export type TransactionalMailTemplate = (typeof SITE_TRANSACTIONAL_MAIL_TEMPLATES)[number];

const messageIdSchema = z.string().regex(/^[A-Za-z0-9_-]{8,64}$/);
const emailSchema = z.string().trim().min(3).max(254).email();

const signInDataSchema = z.strictObject({
  code: z.string().regex(/^\d{6,8}$/),
  expiresInMinutes: z.number().int().min(1).max(60),
});
const passwordResetDataSchema = z.strictObject({
  resetUrl: z.string().max(2048),
  expiresInMinutes: z.number().int().min(1).max(1440),
});
const emailVerificationDataSchema = z.strictObject({
  verifyUrl: z.string().max(2048),
  expiresInMinutes: z.number().int().min(1).max(10_080),
});

export const transactionalMailDataSchemas = {
  "sign-in-code": signInDataSchema,
  "password-reset": passwordResetDataSchema,
  "email-verification": emailVerificationDataSchema,
} as const;

export const transactionalMailRequestSchema = z.strictObject({
  contract: z.literal(SITE_TRANSACTIONAL_MAIL_CONTRACT),
  messageId: messageIdSchema,
  to: emailSchema,
  template: z.enum(SITE_TRANSACTIONAL_MAIL_TEMPLATES),
  data: z.record(z.string(), z.unknown()),
});

export function siteTransactionalMailEnabled(
  env: NodeJS.ProcessEnv | Record<string, string | undefined> = process.env,
): boolean {
  return flagEnabled(SITE_TRANSACTIONAL_MAIL_FLAG, env);
}

export function newMailMessageId(): string {
  return randomBytes(18).toString("base64url");
}

export function buildTransactionalMailBody(input: {
  messageId: string;
  to: string;
  template: TransactionalMailTemplate;
  data: Record<string, unknown>;
}): string {
  const payload = {
    contract: SITE_TRANSACTIONAL_MAIL_CONTRACT,
    messageId: input.messageId,
    to: input.to,
    template: input.template,
    data: input.data,
  };
  const parsed = transactionalMailRequestSchema.safeParse(payload);
  if (!parsed.success) {
    throw new Error("invalid transactional mail request");
  }
  const dataParsed = transactionalMailDataSchemas[input.template].safeParse(input.data);
  if (!dataParsed.success) {
    throw new Error("invalid transactional mail data");
  }
  return JSON.stringify({
    contract: SITE_TRANSACTIONAL_MAIL_CONTRACT,
    messageId: parsed.data.messageId,
    to: parsed.data.to,
    template: parsed.data.template,
    data: dataParsed.data,
  });
}

export type TransactionalMailSuccess = {
  ok: true;
  status: "accepted";
  messageId: string;
  httpStatus: number;
};

export type TransactionalMailFailure = {
  ok: false;
  kind:
    | "disabled"
    | "not_configured"
    | "blocked"
    | "invalid"
    | "suppressed"
    | "conflict"
    | "in_progress"
    | "rate_limited"
    | "unavailable"
    | "unauthorized"
    | "network";
  status?: string;
  messageId?: string;
  httpStatus?: number | null;
  retryAfterMs?: number | null;
  error?: string;
};

export type TransactionalMailResult = TransactionalMailSuccess | TransactionalMailFailure;

export interface TransactionalMailDeps {
  fetchImpl?: typeof fetch;
  resolveOrigin?: () => string | null;
  resolveSecret?: () => string;
  now?: () => Date;
  timeoutMs?: number;
  env?: NodeJS.ProcessEnv | Record<string, string | undefined>;
}

const RETRYABLE_STATUS = new Set(["unavailable", "in_progress", "rate_limited"]);
const INLINE_RETRY_CAP_MS = 3_000;
const INLINE_RETRIES = 2;

function kindFromHttp(httpStatus: number, status: string | undefined): TransactionalMailFailure["kind"] {
  if (status === "invalid") return "invalid";
  if (status === "suppressed") return "suppressed";
  if (status === "conflict") return "conflict";
  if (status === "in_progress") return "in_progress";
  if (status === "rate_limited") return "rate_limited";
  if (status === "unavailable") return "unavailable";
  if (httpStatus === 401) return "unauthorized";
  if (httpStatus === 400) return "invalid";
  if (httpStatus === 403) return "suppressed";
  if (httpStatus === 409) return "conflict";
  if (httpStatus === 429) return "rate_limited";
  if (httpStatus === 503) return "unavailable";
  return "unavailable";
}

async function sleep(ms: number): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, ms));
}

export async function sendTransactionalMail(
  input: {
    to: string;
    template: TransactionalMailTemplate;
    data: Record<string, unknown>;
    messageId?: string;
  },
  deps: TransactionalMailDeps = {},
): Promise<TransactionalMailResult> {
  const env = deps.env ?? process.env;
  if (!siteTransactionalMailEnabled(env)) return { ok: false, kind: "disabled" };
  if (shouldBlockMutation(`Hub transactional mail: ${input.template}`)) {
    return { ok: false, kind: "blocked" };
  }

  const origin = (deps.resolveOrigin ?? hubOrigin)();
  const secret = (deps.resolveSecret ?? (() => outboundSecret("website_to_hub", SITE_TRANSACTIONAL_MAIL_PATH)))();
  if (!origin || !secret) {
    return { ok: false, kind: "not_configured", error: "Hub transactional mail is not configured" };
  }

  const messageId = input.messageId ?? newMailMessageId();
  let body: string;
  try {
    body = buildTransactionalMailBody({
      messageId,
      to: input.to,
      template: input.template,
      data: input.data,
    });
  } catch (error) {
    return { ok: false, kind: "invalid", messageId, error: error instanceof Error ? error.message : String(error) };
  }

  let last: TransactionalMailResult = { ok: false, kind: "network", messageId };
  for (let attempt = 0; attempt <= INLINE_RETRIES; attempt += 1) {
    last = await deliverOnce({ origin, secret, body, messageId, deps });
    if (last.ok) return last;
    if (!RETRYABLE_STATUS.has(last.kind) || attempt === INLINE_RETRIES) return last;
    const wait = Math.min(last.retryAfterMs ?? 250, INLINE_RETRY_CAP_MS);
    await sleep(wait);
  }
  return last;
}

async function deliverOnce(input: {
  origin: string;
  secret: string;
  body: string;
  messageId: string;
  deps: TransactionalMailDeps;
}): Promise<TransactionalMailResult> {
  const headers = siteRequestHeaders({
    secret: input.secret,
    rawBody: input.body,
    now: input.deps.now?.(),
  });
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), input.deps.timeoutMs ?? 15_000);
  try {
    const response = await (input.deps.fetchImpl ?? fetch)(`${input.origin}${SITE_TRANSACTIONAL_MAIL_PATH}`, {
      method: "POST",
      headers,
      body: input.body,
      signal: controller.signal,
    });
    const raw = await response.text().catch(() => "");
    let parsed: { status?: unknown; messageId?: unknown; ok?: unknown; code?: unknown; error?: unknown } = {};
    try {
      parsed = raw ? (JSON.parse(raw) as typeof parsed) : {};
    } catch {
      parsed = {};
    }
    const status = typeof parsed.status === "string" ? parsed.status : undefined;
    const messageId = typeof parsed.messageId === "string" ? parsed.messageId : input.messageId;
    if (response.status === 202 && status === "accepted") {
      return { ok: true, status: "accepted", messageId, httpStatus: 202 };
    }
    return {
      ok: false,
      kind: kindFromHttp(response.status, status),
      status,
      messageId,
      httpStatus: response.status,
      retryAfterMs: retryAfterMs(response.headers?.get?.("retry-after")),
      error: typeof parsed.error === "string" ? parsed.error : typeof parsed.code === "string" ? parsed.code : raw.slice(0, 200),
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    logger.warn("Hub transactional mail request failed", { template: "request", error: message });
    return { ok: false, kind: "network", messageId: input.messageId, httpStatus: null, error: message };
  } finally {
    clearTimeout(timer);
  }
}

export function sendSignInCodeMail(
  input: { to: string; code: string; expiresInMinutes: number; messageId?: string },
  deps?: TransactionalMailDeps,
): Promise<TransactionalMailResult> {
  return sendTransactionalMail(
    {
      to: input.to,
      template: "sign-in-code",
      data: { code: input.code, expiresInMinutes: input.expiresInMinutes },
      messageId: input.messageId,
    },
    deps,
  );
}

export function sendPasswordResetMail(
  input: { to: string; resetUrl: string; expiresInMinutes: number; messageId?: string },
  deps?: TransactionalMailDeps,
): Promise<TransactionalMailResult> {
  return sendTransactionalMail(
    {
      to: input.to,
      template: "password-reset",
      data: { resetUrl: input.resetUrl, expiresInMinutes: input.expiresInMinutes },
      messageId: input.messageId,
    },
    deps,
  );
}

export function sendEmailVerificationMail(
  input: { to: string; verifyUrl: string; expiresInMinutes: number; messageId?: string },
  deps?: TransactionalMailDeps,
): Promise<TransactionalMailResult> {
  return sendTransactionalMail(
    {
      to: input.to,
      template: "email-verification",
      data: { verifyUrl: input.verifyUrl, expiresInMinutes: input.expiresInMinutes },
      messageId: input.messageId,
    },
    deps,
  );
}
