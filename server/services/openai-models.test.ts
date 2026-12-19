import { describe, expect, it } from "vitest";
import {
  DEFAULT_OPENAI_CHAT_MODEL,
  advisorModel,
  RETIRED_OPENAI_CHAT_MODELS,
  isOpenAiReasoningModel,
  openAiChatLimits,
  resolveOpenAiChatModel,
} from "./openai-models";

describe("resolveOpenAiChatModel", () => {
  it("defaults to GPT-6 Luna when nothing is set", () => {
    expect(DEFAULT_OPENAI_CHAT_MODEL).toBe("gpt-6-luna");
    expect(resolveOpenAiChatModel(undefined)).toBe("gpt-6-luna");
    expect(resolveOpenAiChatModel(null)).toBe("gpt-6-luna");
    expect(resolveOpenAiChatModel("   ")).toBe("gpt-6-luna");
  });

  it("swaps every model OpenAI retires on 2027-01-14 for GPT-6 Luna", () => {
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

  it("keeps any other model, OpenAI or not", () => {
    expect(resolveOpenAiChatModel("gpt-6.1-terra")).toBe("gpt-6.1-terra");
    expect(resolveOpenAiChatModel("gpt-oss-20b")).toBe("gpt-oss-20b");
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

  it("keeps a current model chosen in the env", () => {
    expect(advisorModel({ MSP_ADVISOR_MODEL: "gpt-6.1-terra" })).toBe("gpt-6.1-terra");
  });
});

describe("isOpenAiReasoningModel", () => {
  it("treats GPT-5 and later and the o-series as reasoning models", () => {
    for (const m of ["gpt-6-luna", "gpt-6.1-terra", "gpt-5.4", "o3", "o4-mini", "openai/gpt-6-luna"]) {
      expect(isOpenAiReasoningModel(m)).toBe(true);
    }
  });

  it("does not treat older or local models as reasoning models", () => {
    for (const m of ["gpt-4o-mini", "gpt-oss-20b", "llama3.1"]) {
      expect(isOpenAiReasoningModel(m)).toBe(false);
    }
  });
});

describe("openAiChatLimits", () => {
  it("sends GPT-6 Luna max_completion_tokens at reasoning effort none, with no temperature", () => {
    expect(openAiChatLimits("gpt-6-luna", 900, 0.4)).toEqual({
      max_completion_tokens: 900,
      reasoning_effort: "none",
    });
  });

  it("sends other reasoning models max_completion_tokens and leaves their effort alone", () => {
    expect(openAiChatLimits("o4-mini", 500, 0.2)).toEqual({ max_completion_tokens: 500 });
  });

  it("keeps max_tokens and the temperature for any other model", () => {
    expect(openAiChatLimits("llama3.1", 1500, 0.3)).toEqual({ max_tokens: 1500, temperature: 0.3 });
    expect(openAiChatLimits("llama3.1", 1500)).toEqual({ max_tokens: 1500 });
  });
});
