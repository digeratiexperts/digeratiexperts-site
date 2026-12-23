import { describe, expect, it } from "vitest";
import { defaultStoreAppState, type StoreQuoteContact } from "@/lib/storeAppModel";
import {
  choiceIndexForKey,
  interviewBlocker,
  interviewOrder,
  interviewProgress,
  nextScreen,
  previousScreen,
  recommendationReason,
  type PickedQuestion,
} from "./storeInterview";

const contact: StoreQuoteContact = {
  fullName: "",
  email: "",
  company: "",
  phone: "",
  serviceState: "AZ",
  notes: "",
};

describe("store interview order", () => {
  it("asks about 24/7 MDR on plans that do not include it, and skips it on Enterprise", () => {
    expect(interviewOrder({ planId: "business" })).toContain("mdr");
    expect(interviewOrder({ planId: "enterprise" })).not.toContain("mdr");
    expect(interviewOrder({ planId: "enterprise_gcch" })).not.toContain("mdr");
  });

  it("walks from the welcome screen to review and back", () => {
    const s = { planId: "office" as const };
    expect(nextScreen(s, "welcome")).toBe("goals");
    expect(nextScreen(s, "plan")).toBe("mdr");
    expect(nextScreen(s, "phone")).toBe("review");
    expect(previousScreen(s, "goals")).toBe("welcome");
    expect(previousScreen(s, "welcome")).toBeNull();
    expect(nextScreen({ planId: "enterprise" }, "plan")).toBe("name");
  });

  it("counts questions but not the review screen", () => {
    const p = interviewProgress({ planId: "business" }, "goals");
    expect(p.index).toBe(1);
    expect(p.total).toBe(11);
    expect(interviewProgress({ planId: "enterprise" }, "review").total).toBe(10);
  });
});

describe("store interview answers", () => {
  const none = new Set<PickedQuestion>();

  it("needs at least one goal and a tapped answer on choice questions", () => {
    const state = { ...defaultStoreAppState(), goals: [] };
    expect(interviewBlocker("goals", state, contact, none)).not.toBeNull();
    expect(interviewBlocker("industry", state, contact, none)).not.toBeNull();
    expect(interviewBlocker("industry", state, contact, new Set<PickedQuestion>(["industry"]))).toBeNull();
    expect(interviewBlocker("users", state, contact, none)).toBeNull();
  });

  it("checks contact answers the same way the quote form does", () => {
    const state = defaultStoreAppState();
    expect(interviewBlocker("email", state, { ...contact, email: "nope" }, none)).not.toBeNull();
    expect(interviewBlocker("email", state, { ...contact, email: "a@b.co" }, none)).toBeNull();
    expect(interviewBlocker("phone", state, { ...contact, phone: "480 555 01" }, none)).toBeNull();
    expect(interviewBlocker("name", state, { ...contact, fullName: "J" }, none)).not.toBeNull();
  });

  it("maps letter and number keys to choices", () => {
    expect(choiceIndexForKey("a", 4)).toBe(0);
    expect(choiceIndexForKey("D", 4)).toBe(3);
    expect(choiceIndexForKey("3", 4)).toBe(2);
    expect(choiceIndexForKey("E", 4)).toBe(-1);
    expect(choiceIndexForKey("Enter", 4)).toBe(-1);
  });

  it("explains the recommendation with the same rule the estimate uses", () => {
    expect(recommendationReason({ users: 50, sites: 1, regulated: false, wantsCompliance: false })).toMatch(/40 or more/);
    expect(recommendationReason({ users: 5, sites: 1, regulated: true, wantsCompliance: false })).toMatch(/industry/);
    expect(recommendationReason({ users: 5, sites: 1, regulated: false, wantsCompliance: false })).toMatch(/smaller team/);
  });
});
