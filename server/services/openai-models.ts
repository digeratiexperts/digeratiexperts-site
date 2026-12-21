/**
 * OpenAI chat model ids and request limits, in one place.
 *
 * OpenAI shuts down GPT-4o, GPT-4o mini, GPT-4.1 and GPT-4.1 mini on
 * 2027-01-14 (notice 2026-10-14) and names `gpt-6-luna` as the replacement
 * for all of them: https://developers.openai.com/api/docs/deprecations
 *
 * `MSP_ADVISOR_MODEL` may still pin a retired id in the production env, so a
 * retired id is swapped for its replacement at call time instead of failing
 * after the shutdown.
 *
 * Per-model rules below follow OpenAI's GPT-6 deployment checklist
 * (https://developers.openai.com/api/docs/guides/deployment-checklist) and the
 * gpt-6-luna model page, read 2026-12-21.
 */

export const DEFAULT_OPENAI_CHAT_MODEL = "gpt-6-luna";

/** Retired id (lower case) to the replacement OpenAI names for it. */
export const RETIRED_OPENAI_CHAT_MODELS: Readonly<Record<string, string>> = {
  "gpt-4o": "gpt-6-luna",
  "gpt-4o-2024-08-06": "gpt-6-luna",
  "gpt-4o-2024-11-20": "gpt-6-luna",
  "gpt-4o-mini": "gpt-6-luna",
  "gpt-4o-mini-2024-07-18": "gpt-6-luna",
  "gpt-4.1": "gpt-6-luna",
  "gpt-4.1-2025-04-14": "gpt-6-luna",
  "gpt-4.1-mini": "gpt-6-luna",
  "gpt-4.1-mini-2025-04-14": "gpt-6-luna",
};

/** Models OpenAI documents as accepting `reasoning_effort: "none"`. Astra and Sol need at least `low`. */
const EFFORT_NONE_MODELS: ReadonlySet<string> = new Set(["gpt-6-luna", "gpt-6.1-terra"]);

const GATEWAY_PREFIX = /^openai\//i;

/** Lower-case id without a gateway prefix such as `openai/` (LiteLLM-style). */
function bareModelId(model: string): string {
  return model.trim().toLowerCase().replace(GATEWAY_PREFIX, "");
}

/**
 * The configured model, or the default when unset. A retired id becomes its
 * replacement, keeping an `openai/` gateway prefix if one was given.
 */
export function resolveOpenAiChatModel(configured?: string | null): string {
  const model = configured?.trim();
  if (!model) return DEFAULT_OPENAI_CHAT_MODEL;
  const replacement = RETIRED_OPENAI_CHAT_MODELS[bareModelId(model)];
  if (!replacement) return model;
  const prefix = model.match(GATEWAY_PREFIX)?.[0] ?? "";
  return `${prefix}${replacement}`;
}

/** Model for the Ask DE advisor and portal assist: `MSP_ADVISOR_MODEL`, else GPT-6 Luna. */
export function advisorModel(env: NodeJS.ProcessEnv = process.env): string {
  return resolveOpenAiChatModel(env.MSP_ADVISOR_MODEL);
}

/** GPT-5 and later, and the o-series, are reasoning models on Chat Completions. */
export function isOpenAiReasoningModel(model: string): boolean {
  return /^(gpt-5|gpt-6|o\d)/.test(bareModelId(model));
}

/** True when this model runs at effort `none`, where temperature is still accepted. */
export function supportsEffortNone(model: string): boolean {
  return EFFORT_NONE_MODELS.has(bareModelId(model));
}

export interface OpenAiChatLimits {
  max_tokens?: number;
  max_completion_tokens?: number;
  temperature?: number;
  reasoning_effort?: "none";
}

/**
 * Length and sampling fields for one Chat Completions request.
 *
 * - Luna and Terra run at reasoning effort `none`: closest to how GPT-4o
 *   answered, no hidden reasoning tokens billed, and the caller's temperature
 *   is still accepted.
 * - Any other reasoning model (Sol, Astra, the o-series) keeps its default
 *   effort, so a higher tier set in the env works as configured; temperature is
 *   left out because OpenAI rejects it above effort `none`.
 * - Reasoning models take `max_completion_tokens`, not `max_tokens`.
 * - Every other model keeps `max_tokens` and the temperature, as before.
 */
export function openAiChatLimits(model: string, maxTokens: number, temperature?: number): OpenAiChatLimits {
  const withTemperature = temperature !== undefined ? { temperature } : {};
  if (!isOpenAiReasoningModel(model)) return { max_tokens: maxTokens, ...withTemperature };
  if (supportsEffortNone(model)) {
    return { max_completion_tokens: maxTokens, reasoning_effort: "none", ...withTemperature };
  }
  return { max_completion_tokens: maxTokens };
}
