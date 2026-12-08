import { describe, expect, it } from "vitest";
import { QUESTION_NONE, indexForKey, isTypingTarget, letterFor, nextSelection } from "@/lib/questionCard";

describe("QuestionCard selection rules", () => {
  it("letters options A to E in order", () => {
    expect([0, 1, 2, 3, 4].map(letterFor)).toEqual(["A", "B", "C", "D", "E"]);
  });

  it("maps plain letter keys to options and ignores the rest", () => {
    expect(indexForKey({ key: "a" }, 5)).toBe(0);
    expect(indexForKey({ key: "E" }, 5)).toBe(4);
    expect(indexForKey({ key: "f" }, 5)).toBe(-1);
    expect(indexForKey({ key: "c", ctrlKey: true }, 5)).toBe(-1);
    expect(indexForKey({ key: "c", metaKey: true }, 5)).toBe(-1);
    expect(indexForKey({ key: "Enter" }, 5)).toBe(-1);
    expect(indexForKey({ key: "1" }, 5)).toBe(-1);
  });

  it("replaces the pick in single mode and never advances by itself", () => {
    expect(nextSelection("single", [], "a")).toEqual(["a"]);
    expect(nextSelection("single", ["a"], "b")).toEqual(["b"]);
  });

  it("toggles in multi mode, and None for now excludes the rest", () => {
    let picked = nextSelection("multi", [], "a");
    picked = nextSelection("multi", picked, "b");
    expect(picked).toEqual(["a", "b"]);
    expect(nextSelection("multi", picked, "a")).toEqual(["b"]);
    expect(nextSelection("multi", picked, QUESTION_NONE)).toEqual([QUESTION_NONE]);
    expect(nextSelection("multi", [QUESTION_NONE], "c")).toEqual(["c"]);
    expect(nextSelection("multi", [QUESTION_NONE], QUESTION_NONE)).toEqual([]);
  });

  it("leaves typing alone", () => {
    expect(isTypingTarget({ tagName: "input" } as unknown as EventTarget)).toBe(true);
    expect(isTypingTarget({ tagName: "BUTTON" } as unknown as EventTarget)).toBe(false);
    expect(isTypingTarget({ tagName: "DIV", isContentEditable: true } as unknown as EventTarget)).toBe(true);
    expect(isTypingTarget(null)).toBe(false);
  });

});
