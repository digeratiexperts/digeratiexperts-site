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

/** The configured model, or the default when unset; a retired id becomes its replacement. */
export function resolveOpenAiChatModel(configured?: string | null): string {
  const model = configured?.trim();
  if (!model) return DEFAULT_OPENAI_CHAT_MODEL;
  return RETIRED_OPENAI_CHAT_MODELS[model.toLowerCase()] ?? model;
}

/** Model for the Ask DE advisor and portal assist: `MSP_ADVISOR_MODEL`, else GPT-6 Luna. */
export function advisorModel(env: NodeJS.ProcessEnv = process.env): string {
  return resolveOpenAiChatModel(env.MSP_ADVISOR_MODEL);
}

/** Strip a gateway prefix such as `openai/` so LiteLLM-style ids classify the same. */
function bareModelId(model: string): string {
  return model.trim().toLowerCase().replace(/^openai\//, "");
}

/** GPT-5 and later, and the o-series, are reasoning models on Chat Completions. */
export function isOpenAiReasoningModel(model: string): boolean {
  return /^(gpt-5|gpt-6|o\d)/.test(bareModelId(model));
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
 * Reasoning models take `max_completion_tokens`, not `max_tokens`, and the
 * temperature is left out because they reject it at most reasoning efforts.
 * GPT-6 models run at reasoning effort `none`: the closest match to how
 * GPT-4o mini answered (fast, no hidden reasoning tokens billed) and the only
 * effort at which Chat Completions allows function calling on `gpt-6-luna`.
 * Every other model keeps `max_tokens` and the caller's temperature, as before.
 */
export function openAiChatLimits(model: string, maxTokens: number, temperature?: number): OpenAiChatLimits {
  if (isOpenAiReasoningModel(model)) {
    return {
      max_completion_tokens: maxTokens,
      ...(bareModelId(model).startsWith("gpt-6") ? { reasoning_effort: "none" as const } : {}),
    };
  }
  return { max_tokens: maxTokens, ...(temperature !== undefined ? { temperature } : {}) };
}
