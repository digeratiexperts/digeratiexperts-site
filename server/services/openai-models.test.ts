import { describe, expect, it } from "vitest";
import {
  DEFAULT_OPENAI_CHAT_MODEL,
  RETIRED_OPENAI_CHAT_MODELS,
  advisorModel,
  isOpenAiReasoningModel,
  openAiChatLimits,
  resolveOpenAiChatModel,
  supportsEffortNone,
} from "./openai-models";

describe("resolveOpenAiChatModel", () => {
  it("defaults to GPT-6 Luna when nothing is set", () => {
    expect(DEFAULT_OPENAI_CHAT_MODEL).toBe("gpt-6-luna");
    expect(resolveOpenAiChatModel(undefined)).toBe("gpt-6-luna");
    expect(resolveOpenAiChatModel(null)).toBe("gpt-6-luna");
    expect(resolveOpenAiChatModel("   ")).toBe("gpt-6-luna");
  });

  it("swaps every model and dated snapshot OpenAI retires on 2027-01-14 for GPT-6 Luna", () => {
    for (const retired of [
      "gpt-4o",
      "gpt-4o-2024-08-06",
      "gpt-4o-2024-11-20",
      "gpt-4o-mini",
      "gpt-4o-mini-2024-07-18",
      "gpt-4.1",
      "gpt-4.1-2025-04-14",
      "gpt-4.1-mini",
      "gpt-4.1-mini-2025-04-14",
    ]) {
      expect(resolveOpenAiChatModel(retired)).toBe("gpt-6-luna");
    }
    expect(Object.keys(RETIRED_OPENAI_CHAT_MODELS)).toHaveLength(9);
  });

  it("matches a retired id whatever its case or spacing", () => {
    expect(resolveOpenAiChatModel(" GPT-4o-Mini ")).toBe("gpt-6-luna");
  });

  it("keeps an openai/ gateway prefix on a swapped id", () => {
    expect(resolveOpenAiChatModel("openai/gpt-4o-mini")).toBe("openai/gpt-6-luna");
    expect(resolveOpenAiChatModel("openai/gpt-4o-2024-11-20")).toBe("openai/gpt-6-luna");
  });

  it("keeps any other model exactly as configured, including higher GPT-6 tiers", () => {
    for (const kept of ["gpt-6.1-terra", "gpt-6.2-sol", "gpt-6.3-astra", "openai/gpt-6.2-sol", "ibm/granite4.2:3b", "gpt-oss-20b"]) {
      expect(resolveOpenAiChatModel(kept)).toBe(kept);
    }
  });
});

describe("isOpenAiReasoningModel", () => {
  it("treats GPT-5 and later and the o-series as reasoning models", () => {
    for (const m of ["gpt-6-luna", "gpt-6.1-terra", "gpt-6.2-sol", "gpt-5.4", "o3", "o4-mini", "openai/gpt-6-luna"]) {
      expect(isOpenAiReasoningModel(m)).toBe(true);
    }
  });

  it("does not treat older or local models as reasoning models", () => {
    for (const m of ["gpt-4o-mini", "gpt-oss-20b", "ibm/granite4.2:3b", "llama3.1", "qwen2.5"]) {
      expect(isOpenAiReasoningModel(m)).toBe(false);
    }
  });
});

describe("openAiChatLimits", () => {
  it("runs Luna at effort none with max_completion_tokens and keeps the temperature", () => {
    expect(supportsEffortNone("gpt-6-luna")).toBe(true);
    expect(openAiChatLimits("gpt-6-luna", 900, 0.4)).toEqual({
      max_completion_tokens: 900,
      reasoning_effort: "none",
      temperature: 0.4,
    });
    expect(openAiChatLimits("openai/gpt-6-luna", 900)).toEqual({ max_completion_tokens: 900, reasoning_effort: "none" });
  });

  it("runs Terra at effort none too, as OpenAI documents", () => {
    expect(openAiChatLimits("gpt-6.1-terra", 300, 0.2)).toEqual({
      max_completion_tokens: 300,
      reasoning_effort: "none",
      temperature: 0.2,
    });
  });

  it("leaves Sol and Astra at their default effort with no temperature", () => {
    for (const m of ["gpt-6.2-sol", "gpt-6.2-astra", "gpt-6.3-astra", "openai/gpt-6.2-sol"]) {
      expect(supportsEffortNone(m)).toBe(false);
      expect(openAiChatLimits(m, 500, 0.4)).toEqual({ max_completion_tokens: 500 });
    }
  });

  it("sends other reasoning models max_completion_tokens and leaves their effort alone", () => {
    expect(openAiChatLimits("o4-mini", 500, 0.2)).toEqual({ max_completion_tokens: 500 });
  });

  it("keeps max_tokens and the temperature for local and gateway models", () => {
    expect(openAiChatLimits("ibm/granite4.2:3b", 1500, 0.3)).toEqual({ max_tokens: 1500, temperature: 0.3 });
    expect(openAiChatLimits("llama3.1", 1500)).toEqual({ max_tokens: 1500 });
  });
});

describe("advisorModel", () => {
  it("uses GPT-6 Luna when MSP_ADVISOR_MODEL is unset", () => {
    expect(advisorModel({})).toBe("gpt-6-luna");
  });

  it("swaps the old gpt-4o production setting for GPT-6 Luna", () => {
    expect(advisorModel({ MSP_ADVISOR_MODEL: "gpt-4o" })).toBe("gpt-6-luna");
    expect(advisorModel({ MSP_ADVISOR_MODEL: "gpt-4o-mini" })).toBe("gpt-6-luna");
  });

  it("keeps a higher tier chosen in the env, at its default effort", () => {
    expect(advisorModel({ MSP_ADVISOR_MODEL: "gpt-6.2-sol" })).toBe("gpt-6.2-sol");
    expect(openAiChatLimits(advisorModel({ MSP_ADVISOR_MODEL: "gpt-6.2-sol" }), 550, 0.4)).toEqual({ max_completion_tokens: 550 });
  });
});
