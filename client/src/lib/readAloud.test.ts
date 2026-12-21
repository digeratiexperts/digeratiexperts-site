import { describe, it, expect } from "vitest";
import {
  computeWordSpans,
  estimateWordDurationMs,
  findSentenceRange,
  findWordIndexAtChar,
  pickBestVoice,
  rankVoices,
  wordIndexForRatio,
} from "./readAloud";

describe("readAloud voice ranking and word tracking", () => {
  it("ranks natural English voices above robotic and non-English voices", () => {
    const voices = [
      { name: "espeak English", lang: "en-US" },
      { name: "Zarvox", lang: "en-US" },
      { name: "French Standard", lang: "fr-FR" },
      { name: "Microsoft Aria Online (Natural) - English (United States)", lang: "en-US" },
      { name: "Google US English", lang: "en-US" },
      { name: "Samantha (Enhanced)", lang: "en-US" },
    ];
    const best = pickBestVoice(voices);
    expect(best?.name).toContain("Aria");
    const ranked = rankVoices(voices);
    expect(ranked[ranked.length - 1].name).toBe("Zarvox");
    expect(ranked.some((v) => v.lang === "fr-FR")).toBe(false);
  });

  it("tracks exact word spans, character offsets, and sentence bounds", () => {
    const text = "Backups run nightly. Nobody tests restores! Fix that first.";
    const spans = computeWordSpans(text);
    expect(spans.map((s) => s.word)).toEqual([
      "Backups", "run", "nightly.", "Nobody", "tests", "restores!", "Fix", "that", "first.",
    ]);
    expect(findWordIndexAtChar(spans, text.indexOf("tests"))).toBe(4);
    expect(findSentenceRange(spans, 4)).toEqual([3, 5]);
    expect(findSentenceRange(spans, 0)).toEqual([0, 2]);
    expect(findSentenceRange(spans, 8)).toEqual([6, 8]);
  });

  it("calibrates fallback word durations for punctuation and speed", () => {
    const plain = estimateWordDurationMs("email", 1);
    const sentenceEnd = estimateWordDurationMs("email.", 1);
    const faster = estimateWordDurationMs("email", 1.25);
    expect(sentenceEnd).toBeGreaterThan(plain);
    expect(faster).toBeLessThan(plain);
    const spans = computeWordSpans("Short. Much longer cybersecurity sentence here.");
    expect(wordIndexForRatio(spans, 0)).toBe(0);
    expect(wordIndexForRatio(spans, 0.99)).toBe(spans.length - 1);
  });
});
