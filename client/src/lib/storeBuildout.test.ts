import { afterEach, describe, expect, it } from "vitest";
import { CANONICAL_CSRA_ONE_TIME, CANONICAL_CSRA_STORE_SKU } from "@shared/canonicalCsra";
import { storeProducts } from "@/data/storeProducts";
import { applyHubCatalog, resetHubCatalog } from "@/lib/guideCatalog";
import { storeBuildoutEnabled } from "@/lib/storeGuideFlag";
import {
  BUILD_NONE,
  BUILD_NOT_SURE,
  CHECKOUT_EMPTY_REASON,
  COVERAGE_NOTE,
  ESTIMATE_NOTE,
  KITS,
  MDR_ADDON_LABEL,
  NOT_SURE_NOTE,
  QUOTED_AFTER_REVIEW,
  REQUIRED_LINE_NOTE,
  SWAPS,
  addedQuestionReason,
  answerBuild,
  answerIntro,
  applyBuildEdits,
  assumptionNotes,
  buildCart,
  buildHandoffNotes,
  buildTitle,
  canSeeBuild,
  coreOrder,
  coverageFor,
  emptyBuildState,
  fineTuneOrder,
  lowerFirst,
  getBuildQuestion,
  introProblem,
  isRequiredLine,
  nextCoreStep,
  notSureHint,
  parseBuildState,
  questionsLeft,
  questionsLeftLabel,
  stageFor,
  suggestedCoverage,
  suggestionsFor,
  whyFor,
  type BuildAnswers,
  type BuildQuestionId,
} from "@/lib/storeBuildout";

afterEach(() => resetHubCatalog());

/** Walk the core path, answering each question with the first matching pick, and return the screens seen. */
function walk(picks: Partial<Record<BuildQuestionId, string[] | "notSure">>): { seen: BuildQuestionId[]; answers: BuildAnswers } {
  let answers: BuildAnswers = {};
  const seen: BuildQuestionId[] = [];
  let step: string = "intro";
  for (let guard = 0; guard < 20 && step !== "reveal"; guard++) {
    const id = step as BuildQuestionId;
    seen.push(id);
    if (id === "intro") answers = answerIntro(answers, "Sam", "Acme Dental");
    else {
      const pick = picks[id];
      answers = pick === "notSure" ? answerBuild(answers, id, [], { notSure: true }) : answerBuild(answers, id, pick ?? [BUILD_NONE]);
    }
    step = nextCoreStep(id, answers);
  }
  return { seen, answers };
}

describe("store build-out flag", () => {
  it("is off unless VITE_STORE_BUILDOUT is set", () => {
    expect(storeBuildoutEnabled({})).toBe(false);
    expect(storeBuildoutEnabled(undefined)).toBe(false);
    expect(storeBuildoutEnabled({ VITE_STORE_BUILDOUT: "0" })).toBe(false);
    expect(storeBuildoutEnabled({ VITE_STORE_BUILDOUT: "1" })).toBe(true);
    expect(storeBuildoutEnabled({ VITE_STORE_BUILDOUT: "true" })).toBe(true);
  });
});

describe("core path length (short on purpose)", () => {
  const paths: [string, Partial<Record<BuildQuestionId, string[] | "notSure">>, BuildQuestionId[]][] = [
    ["ready", { path: ["ready"], people: ["1-10"], equipment: ["DE-HW-ENDPOINT-LT-BASE-OT"] }, ["intro", "path", "people", "equipment"]],
    ["managed, small healthcare", { path: ["managed"], people: ["1-10"], industry: ["healthcare"], goals: ["threats"] }, ["intro", "path", "people", "industry", "goals"]],
    ["managed, 11-30 asks remote", { path: ["managed"], people: ["11-30"], industry: ["professional"], remote: ["yes"], goals: [] }, ["intro", "path", "people", "industry", "remote", "goals"]],
    ["managed, defense asks GCC High not remote", { path: ["managed"], people: ["11-30"], industry: ["defense"], governmentSkus: ["yes"], goals: [] }, ["intro", "path", "people", "industry", "governmentSkus", "goals"]],
    ["co-managed", { path: ["co_managed"], people: ["11-30"], industry: ["other"], tools: ["m365"], coverage: ["DE-SVC-CM-ENDPOINT-CORE-MO"] }, ["intro", "path", "people", "industry", "tools", "coverage"]],
    ["not sure, internal team, resolves to co-managed", { path: "notSure", itToday: ["internal_team"], people: ["31-100"], industry: ["other"], tools: [], coverage: "notSure" }, ["intro", "path", "itToday", "people", "industry", "tools", "coverage"]],
    ["not sure, nobody, resolves to managed", { path: "notSure", itToday: ["nobody"], people: ["11-30"], industry: ["retail"], remote: ["no"], goals: ["cost"] }, ["intro", "path", "itToday", "people", "industry", "remote", "goals"]],
    ["one problem, per-user service asks head count", { path: ["standalone"], situationGroup: ["now"], situation: ["phishing-close-call"], services: ["DE-SVC-CM-EMAIL-SEC-MO"], people: ["1-10"] }, ["intro", "path", "situationGroup", "situation", "services", "people"]],
    ["one problem, not sure where to start", { path: ["standalone"], situationGroup: "notSure" }, ["intro", "path", "situationGroup"]],
  ];
  it.each(paths)("%s", (_name, picks, expected) => {
    expect(walk(picks).seen).toEqual(expected);
  });

  it("never asks more than seven screens before the first recommendation", () => {
    for (const [, picks] of paths) expect(walk(picks).seen.length).toBeLessThanOrEqual(7);
  });

  it("counts questions left honestly and shows See my build from the third screen", () => {
    let answers: BuildAnswers = {};
    expect(canSeeBuild(answers)).toBe(false);
    expect(questionsLeftLabel(answers)).toBe("A few short questions to your recommendation");
    answers = answerIntro(answers, "", "");
    answers = answerBuild(answers, "path", ["managed"]);
    expect(canSeeBuild(answers)).toBe(true);
    expect(questionsLeft(answers)).toBe(3); // people, industry, goals
    expect(questionsLeftLabel(answers)).toBe("3 questions left for your recommendation");
    answers = answerBuild(answers, "people", ["11-30"]);
    expect(questionsLeft(answers)).toBe(3); // industry, remote, goals
  });

  it("names the four stages", () => {
    expect(stageFor("intro")).toBe("you");
    expect(stageFor("people")).toBe("setup");
    expect(stageFor("goals")).toBe("needs");
    expect(stageFor("build")).toBe("build");
  });

  it("offers fine-tuning only after the recommendation, and only questions not already asked", () => {
    const { answers } = walk({ path: ["co_managed"], people: ["1-10"], industry: ["other"], tools: [], coverage: [] });
    const fine = fineTuneOrder(answers);
    expect(fine).toEqual(["counts", "ownership", "frameworks", "goals"]);
    expect(coreOrder(answers)).not.toContain("counts");
  });
});

describe("Not sure", () => {
  it("picks the default every question states, and says DE confirms it", () => {
    const { answers } = walk({ path: ["managed"], people: "notSure", industry: "notSure", goals: "notSure" });
    expect(answers.people).toBe("1-10");
    expect(answers.industry).toBe("other");
    expect(answers.goals).toEqual([]);
    const notes = assumptionNotes(answers);
    expect(notes.length).toBe(3);
    for (const note of notes) expect(note.endsWith(NOT_SURE_NOTE)).toBe(true);
  });

  it("drops the assumption once the buyer answers for real", () => {
    let answers = answerBuild({}, "people", [], { notSure: true });
    expect(answers.assumed).toEqual(["people"]);
    answers = answerBuild(answers, "people", ["11-30"]);
    expect(answers.assumed).toBeUndefined();
  });

  it("on co-managed coverage, picks the suggested areas, which are never pre-selected on the card", () => {
    const answers: BuildAnswers = { path: "co_managed", tools: ["endpoint"] };
    const question = getBuildQuestion("coverage", answers);
    expect(question.notSure).toEqual(suggestedCoverage(answers));
    expect(question.notSure).not.toContain("DE-SVC-CM-ENDPOINT-EDR-MO");
    expect(question.options.filter((o) => o.badge === "Suggested").map((o) => o.value)).toEqual(question.notSure);
  });
});

describe("the build", () => {
  it("managed: plan, CSRA at the canonical price, and MDR only as an optional quoted add-on", () => {
    const { answers } = walk({ path: ["managed"], people: ["1-10"], industry: ["healthcare"], goals: ["threats"] });
    const cart = buildCart(answers, []);
    expect(cart.tier).toBe("it");
    const csra = cart.lines.find((line) => line.sku === CANONICAL_CSRA_STORE_SKU)!;
    expect(csra.unitPrice).toBe(CANONICAL_CSRA_ONE_TIME);
    expect(CANONICAL_CSRA_ONE_TIME).toBe(2500);
    expect(cart.lines.some((line) => line.id === "mdr")).toBe(false);
    const suggestions = suggestionsFor(answers, cart, []);
    const mdr = suggestions.find((s) => s.id === "mdr")!;
    expect(mdr.costLabel).toBe(MDR_ADDON_LABEL);
    const added = buildCart(answers, ["mdr"]);
    const line = added.lines.find((l) => l.id === "mdr")!;
    expect(line.unitPrice).toBeNull();
    expect(line.costLabel).toBe(MDR_ADDON_LABEL);
  });

  it("Enterprise and Enterprise GCCH include MDR and never suggest it", () => {
    const { answers } = walk({ path: ["managed"], people: ["11-30"], industry: ["defense"], governmentSkus: ["yes"], goals: [] });
    const cart = buildCart(answers, []);
    expect(cart.tier).toBe("enterprise_gcch");
    const mdr = cart.lines.find((line) => line.id === "mdr")!;
    expect(mdr.costLabel).toMatch(/^Included in /);
    expect(suggestionsFor(answers, cart, []).some((s) => s.id === "mdr")).toBe(false);
    // No Hub GCC High price: quoted, never the commercial price.
    expect(cart.lines.find((line) => line.id === "plan")!.unitPrice).toBeNull();
  });

  it("uses the Hub's GCC High price when it publishes one", () => {
    applyHubCatalog({ source: "hub", tiers: [{ key: "ENT-GCCH", id: "enterprise-gcch", label: "Enterprise GCCH", aliases: ["Enterprise GCCH"], perUserMonthly: 400, monthlyMinimum: 10000, gcch: true }] });
    const { answers } = walk({ path: ["managed"], people: ["11-30"], industry: ["defense"], governmentSkus: ["yes"], goals: [] });
    const plan = buildCart(answers, []).lines.find((line) => line.id === "plan")!;
    expect(plan.unitPrice).toBe(400);
  });

  it("never adds an optional extra on its own", () => {
    const { answers } = walk({ path: ["standalone"], situationGroup: ["prove"], situation: ["auditor-evidence"], services: [] });
    const cart = buildCart(answers, []);
    expect(cart.lines).toHaveLength(0);
    expect(suggestionsFor(answers, cart, []).map((s) => s.id)).toContain("kit:audit_ready");
  });

  it("kits are real catalog items priced as the sum of their parts", () => {
    for (const kit of Object.values(KITS)) {
      for (const part of kit.skus) expect(storeProducts.some((p) => p.sku === part.sku)).toBe(true);
    }
    const answers: BuildAnswers = { path: "standalone", situationGroup: "unsure" };
    const cart = buildCart(answers, ["kit:security_starter"]);
    expect(cart.lines.map((l) => l.sku)).toEqual(KITS.security_starter.skus.map((p) => p.sku));
    expect(cart.lines.every((l) => l.unitPrice !== null)).toBe(true);
  });

  it("swaps keep the place and quantity, and removals can be undone by restoring the edit", () => {
    const answers: BuildAnswers = { path: "ready", people: "11-30", equipment: ["DE-HW-ENDPOINT-LT-BASE-OT"] };
    const cart = buildCart(answers, []);
    const swapped = applyBuildEdits(cart, { swaps: { "DE-HW-ENDPOINT-LT-BASE-OT": "DE-HW-ENDPOINT-PC-BASE-OT" } });
    const line = swapped.find((l) => l.id === "DE-HW-ENDPOINT-LT-BASE-OT")!;
    expect(line.sku).toBe("DE-HW-ENDPOINT-PC-BASE-OT");
    expect(line.qty).toBe(20);
    // A swap to something that isn't an alternative is ignored.
    const bad = applyBuildEdits(cart, { swaps: { "DE-HW-ENDPOINT-LT-BASE-OT": "DE-SVC-BLK-5HR-OT" } });
    expect(bad.find((l) => l.id === "DE-HW-ENDPOINT-LT-BASE-OT")!.sku).toBe("DE-HW-ENDPOINT-LT-BASE-OT");
    for (const [from, tos] of Object.entries(SWAPS)) {
      expect(storeProducts.some((p) => p.sku === from)).toBe(true);
      for (const to of tos) expect(storeProducts.some((p) => p.sku === to)).toBe(true);
    }
  });

  it("gives every line a one-line why tied to the answers", () => {
    const { answers } = walk({ path: ["co_managed"], people: ["11-30"], industry: ["other"], tools: ["endpoint"], coverage: "notSure" });
    const cart = buildCart(answers, []);
    for (const line of cart.lines) expect(whyFor(line, answers, cart).length).toBeGreaterThan(5);
    const email = cart.lines.find((l) => l.sku === "DE-SVC-CM-EMAIL-SEC-MO")!;
    expect(whyFor(email, answers, cart)).toMatch(/don't filter email/);
  });

  it("personalizes with name and company", () => {
    expect(buildTitle({ firstName: "Sam", company: "Acme" })).toBe("Sam's DE build for Acme");
    expect(buildTitle({})).toBe("Your DE build");
    expect(getBuildQuestion("people", { company: "Acme" }).title).toBe("How many people work at Acme?");
    expect(getBuildQuestion("path", { firstName: "Sam" }).title.startsWith("Sam, what")).toBe(true);
  });

  it("validates the intro fields inline and keeps names plain", () => {
    expect(introProblem("firstName", "")).toBeNull();
    expect(introProblem("firstName", "123")).toMatch(/letter/);
    expect(introProblem("company", "<script>")).toMatch(/simple punctuation/);
    expect(answerIntro({}, "  Sam  ", " Acme   Co ").company).toBe("Acme Co");
  });
});

describe("coverage in your build", () => {
  it("fills as services are added and is never a score", () => {
    const empty = coverageFor([], null);
    expect(Object.values(empty).every((list) => list.length === 0)).toBe(true);
    const answers: BuildAnswers = { path: "standalone", situationGroup: "unsure" };
    const lines = buildCart(answers, ["kit:audit_ready"]).lines;
    const coverage = coverageFor(lines, null);
    expect(coverage.know.length).toBeGreaterThan(0);
    expect(coverage.respond.length).toBeGreaterThan(0);
    expect(coverage.recover.length).toBeGreaterThan(0);
    expect(coverage.watch).toEqual([]);
    expect(COVERAGE_NOTE).toMatch(/not a security score/);
  });

  it("only Enterprise plans or added MDR cover Watch and Respond around the clock", () => {
    const business = buildCart({ path: "managed", people: "11-30", remote: "yes", industry: "other" }, []);
    expect(business.tier).toBe("business");
    const cov = coverageFor(business.lines, business.tier);
    expect(cov.respond.join(" ")).toMatch(/business-hours triage/);
  });
});

describe("copy rules", () => {
  const everything = () => {
    const out: string[] = [ESTIMATE_NOTE, NOT_SURE_NOTE, COVERAGE_NOTE, CHECKOUT_EMPTY_REASON, REQUIRED_LINE_NOTE];
    const samples: BuildAnswers[] = [
      {},
      { path: "managed", firstName: "Sam", company: "Acme" },
      { path: "co_managed", tools: [] },
      { path: "ready" },
      { path: "standalone", situationGroup: "now", situation: "phishing-close-call" },
    ];
    const ids: BuildQuestionId[] = ["intro", "path", "itToday", "people", "industry", "governmentSkus", "remote", "goals", "tools", "coverage", "equipment", "situationGroup", "situation", "services", "counts", "ownership", "frameworks"];
    for (const answers of samples) {
      for (const id of ids) {
        const q = getBuildQuestion(id, answers);
        out.push(q.title, q.subline, q.assumedLabel, ...(q.noneLabel ? [q.noneLabel] : []));
        for (const option of q.options) out.push(option.label, option.hint ?? "", option.costLabel ?? "", option.badge ?? "");
      }
      const cart = buildCart({ ...answers, goals: ["threats", "audit", "help", "onboarding"] }, []);
      for (const s of suggestionsFor({ ...answers, goals: ["threats", "audit", "help", "onboarding"] }, cart, [])) out.push(s.title, s.why, s.costLabel);
      for (const line of cart.lines) out.push(whyFor(line, answers, cart));
    }
    for (const kit of Object.values(KITS)) out.push(kit.name);
    return out.join("\n");
  };

  it("uses DE names, never a delivery vendor, never VPN, never Digerati alone", () => {
    const text = everything();
    expect(text).not.toMatch(/\bVPN\b/i);
    expect(text).not.toMatch(/\bDigerati\b(?! Experts)/);
    for (const vendor of ["Blackpoint", "JumpCloud", "Coro", "Todyl", "Zoho", "Pax8", "SentinelOne", "Huntress", "Datto", "Ninja"]) {
      expect(text).not.toContain(vendor);
    }
  });

  it("has no urgency, scarcity or shaming copy", () => {
    const text = everything();
    expect(text).not.toMatch(/hurry|limited time|only \d+ left|act now|don't miss|you'll lose|!|\d+% secure|security score:/i);
  });

  it("never shows $0 as a price", () => {
    expect(everything()).not.toMatch(/\$0\b/);
    expect(QUOTED_AFTER_REVIEW).toBe("Quoted after review");
  });
});

describe("saved progress", () => {
  it("round-trips and lands a reload mid-reveal on the build", () => {
    const state = { ...emptyBuildState(), step: "reveal" as const, answers: { path: "managed" as const }, added: ["mdr"] };
    const parsed = parseBuildState(JSON.parse(JSON.stringify(state)))!;
    expect(parsed.step).toBe("build");
    expect(parsed.added).toEqual(["mdr"]);
    expect(parseBuildState({ version: 2 })).toBeNull();
  });

  it("hands off answers, extras and the cart without contact details", () => {
    const { answers } = walk({ path: ["managed"], people: ["1-10"], industry: ["healthcare"], goals: ["threats"] });
    const state = { ...emptyBuildState(), answers, added: ["mdr"] };
    const cart = buildCart(answers, state.added);
    const notes = buildHandoffNotes(state, cart, cart.lines);
    expect(notes.startsWith("Built with the store build-out.")).toBe(true);
    expect(notes).toContain("Industry: Healthcare or dental");
    expect(notes).toContain("Optional extras added: mdr");
    expect(notes.length).toBeLessThanOrEqual(2000);
    expect(notes).not.toMatch(/@/);
  });
});

describe("design-spec pass", () => {
  it("never mentions the Snapshot until the Hub has a SKU for it", () => {
    expect(NOT_SURE_NOTE).not.toMatch(/snapshot/i);
    const ids: BuildQuestionId[] = ["path", "itToday", "people", "industry", "governmentSkus", "remote", "goals", "tools", "coverage", "equipment", "situationGroup"];
    for (const id of ids) expect(notSureHint(id, { path: "managed" })).not.toMatch(/snapshot/i);
  });

  it("says the Not sure default aloud", () => {
    expect(notSureHint("people", { path: "managed" })).toMatch(/^We'll assume: about 10 people\./);
  });

  it("skipping applies the Not sure default and is recorded as skipped", () => {
    const skipped = answerBuild({ path: "managed" }, "people", [], { skipped: true });
    const notSure = answerBuild({ path: "managed" }, "people", [], { notSure: true });
    expect(skipped.people).toBe(notSure.people);
    expect(skipped.skipped).toEqual(["people"]);
    expect(skipped.assumed).toEqual(["people"]);
    expect(notSure.skipped).toBeUndefined();
    // Answering for real clears both.
    const answered = answerBuild(skipped, "people", ["11-30"]);
    expect(answered.skipped).toBeUndefined();
    expect(answered.assumed).toBeUndefined();
  });

  it("ignores the lettered Not sure value as a real pick", () => {
    const answers = answerBuild({ path: "managed" }, "goals", [BUILD_NOT_SURE]);
    expect(answers.goals).toEqual([]);
  });

  it("says why the count went up, and only when a question was added", () => {
    const before: BuildAnswers = { introDone: true, path: "managed", people: "1-10" };
    expect(addedQuestionReason(before, { ...before, industry: "defense" })).toMatch(/defense/);
    expect(addedQuestionReason(before, { ...before, industry: "healthcare" })).toBeNull();
    expect(addedQuestionReason({ introDone: true, path: "managed" }, { introDone: true, path: "managed", people: "11-30" })).toMatch(/11 to 30/);
    expect(addedQuestionReason({}, { path: "managed" })).toBeNull();
  });

  it("keeps the required assessment in a managed build, even if a remove edit says otherwise", () => {
    const cart = buildCart({ path: "managed", people: "11-30", industry: "other", remote: "yes", goals: [] }, []);
    const csra = cart.lines.find((line) => isRequiredLine(line, cart))!;
    expect(csra).toBeTruthy();
    const lines = applyBuildEdits(cart, { removed: [csra.id] });
    expect(lines.some((line) => line.id === csra.id)).toBe(true);
  });

  it("labels the empty-build checkout reason as visible text", () => {
    expect(CHECKOUT_EMPTY_REASON).toBe("Skip to checkout (add something first)");
  });

  it("restores a saved build with skipped answers", () => {
    const saved = parseBuildState({ ...emptyBuildState(), answers: { path: "managed", people: "1-10", skipped: ["people"], assumed: ["people"] }, step: "industry" });
    expect(saved?.answers.skipped).toEqual(["people"]);
    const handoff = buildHandoffNotes(saved!, buildCart(saved!.answers, []), applyBuildEdits(buildCart(saved!.answers, []), {}));
    expect(handoff).toContain("Skipped (default assumed): people");
    expect(handoff).not.toContain('Answered "Not sure": people');
  });
});

describe("joining a phrase into a sentence", () => {
  it("lower-cases an ordinary first word and keeps names and acronyms", () => {
    expect(lowerFirst("About 10 people")).toBe("about 10 people");
    expect(lowerFirst("DE suggests the kind of help")).toBe("DE suggests the kind of help");
    expect(lowerFirst("ProActive Business")).toBe("ProActive Business");
    expect(lowerFirst("")).toBe("");
  });

  it("does not turn DE into dE in the first question's Not sure hint", () => {
    expect(notSureHint("path", {})).toMatch(/^We'll assume: DE suggests the kind of help/);
  });
});
