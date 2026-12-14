import { describe, expect, it } from "vitest";
import { isQuizRoomPath } from "@/lib/quizRoom";

describe("quiz rooms", () => {
  it("covers the guided store routes", () => {
    for (const path of ["/quote-wizard", "/store/guide", "/store/build", "/store/build/", "/store/build?x=1"]) {
      expect(isQuizRoomPath(path, false), path).toBe(true);
    }
  });

  it("leaves /store alone until the build-out is the store", () => {
    expect(isQuizRoomPath("/store", false)).toBe(false);
    expect(isQuizRoomPath("/store", true)).toBe(true);
    expect(isQuizRoomPath("/store/", true)).toBe(true);
    expect(isQuizRoomPath("/store/checkout", true)).toBe(false);
    expect(isQuizRoomPath("/pricing", true)).toBe(false);
  });
});
