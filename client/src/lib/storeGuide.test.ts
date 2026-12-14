import { afterEach, describe, expect, it } from "vitest";
import { monthlyForSeats, pricing } from "@/data/pricing";
import { storeProducts } from "@/data/storeProducts";
import { solutionScenarios } from "@/data/solutionScenarios";
import { CANONICAL_CSRA_ONE_TIME, CANONICAL_CSRA_STORE_SKU } from "@shared/canonicalCsra";
import {
  ACKNOWLEDGEMENTS_VERSION,
  COVERAGE_SKUS,
  EQUIPMENT_SKUS,
  FAMILY_SERVICE_SKUS,
  MDR_ADDON_LABEL,
  NONE_VALUE,
  QUOTED_AFTER_REVIEW,
  acknowledgementsFor,
  answerQuestion,
  applyCartEdits,
  buildStoreGuideCart,
  cartFamilies,
  cartTotals,
  catalogItem,
  confirmCounts,
  emptyGuideState,
  firstOpenQuestion,
  getQuestion,
  guideEnvironmentPatch,
  handoffNotes,
  isPricedItem,
  itemCostLabel,
  parseGuideState,
  questionOrder,
  readGuideHandoffNotes,
  recommendedGuideTier,
  recommendedTier,
  selectedValues,
  storeGuideEnabled,
  visibleGuideTiers,
  type GuideAnswers,
} from "@/lib/storeGuide";
import { applyHubCatalog, resetHubCatalog } from "@/lib/guideCatalog";

const counts = (users: number, sites = 1) => ({ users, computers: users, mobile: 0, sites });

function managed(users: number, extra: GuideAnswers = {}): GuideAnswers {
  return { path: "managed", counts: counts(users), countsConfirmed: true, remote: "no", frameworks: [], mdr: "none", ...extra };
}

afterEach(() => resetHubCatalog());

describe("store guide flag", () => {
  it("is off unless the build turns it on", () => {
    expect(storeGuideEnabled(undefined)).toBe(false);
    expect(storeGuideEnabled({})).toBe(false);
    expect(storeGuideEnabled({ VITE_STORE_GUIDE: "0" })).toBe(false);
    expect(storeGuideEnabled({ VITE_STORE_GUIDE: "1" })).toBe(true);
    expect(storeGuideEnabled({ VITE_STORE_GUIDE: "true" })).toBe(true);
  });
});

describe("store guide catalog references", () => {
  it("only names catalog items that exist", () => {
    const skus = new Set(storeProducts.map((product) => product.sku));
    const referenced = [...COVERAGE_SKUS, ...EQUIPMENT_SKUS, ...Object.values(FAMILY_SERVICE_SKUS).flat(), CANONICAL_CSRA_STORE_SKU];
    for (const sku of referenced) expect(skus.has(sku), sku).toBe(true);
  });

  it("offers only priced items as one-problem services and co-managed areas", () => {
    for (const sku of [...COVERAGE_SKUS, ...EQUIPMENT_SKUS, ...Object.values(FAMILY_SERVICE_SKUS).flat()]) {
      expect(isPricedItem(catalogItem(sku)), sku).toBe(true);
    }
  });

  it("prints catalog prices and never a price for a contract-only or unpriced item", () => {
    expect(itemCostLabel(catalogItem("DE-SVC-CM-ENDPOINT-CORE-MO"))).toBe("$39 / endpoint / mo");
    expect(itemCostLabel(catalogItem("DE-DIG-TRN-AWARE-BASIC-YR"))).toBe("$24 / user / yr");
    expect(itemCostLabel(catalogItem("DE-SVC-UC-SEAT-STD-MO"))).toBe("$24.95 / user / mo");
    expect(itemCostLabel(catalogItem("DE-HW-PROV-ENDPOINT-OT"))).toBe("$149 / device, one-time");
    expect(itemCostLabel(catalogItem("DE-SVC-CONSULT-VCIO-HR"))).toBe("$250 / hour");
    expect(itemCostLabel(catalogItem("DE-SVC-MGD-CYBER-MO"))).toBe(QUOTED_AFTER_REVIEW);
    expect(itemCostLabel(catalogItem("DE-SVC-UC-PORT-OT"))).toBe(QUOTED_AFTER_REVIEW);
  });

  it("keeps the Snapshot and its $249 out of every guide line", () => {
    const answerSets: GuideAnswers[] = [
      managed(8),
      managed(40, { frameworks: ["cmmc"], mdr: "yes" }),
      { path: "co_managed", counts: counts(20), coverage: [...COVERAGE_SKUS], mdr: "yes" },
      { path: "ready", counts: counts(6), equipment: [...EQUIPMENT_SKUS] },
      ...solutionScenarios.map((scenario) => ({ path: "standalone" as const, situation: scenario.id, services: [] })),
    ];
    for (const answers of answerSets) {
      for (const line of buildStoreGuideCart(answers).lines) {
        expect(line.label.toLowerCase()).not.toContain("snapshot");
        expect(line.costLabel).not.toContain("249 value");
      }
    }
  });
});

describe("store guide question tree", () => {
  it("asks one question at a time and branches on the first answer", () => {
    expect(questionOrder({})).toEqual(["path"]);
    expect(questionOrder({ path: "managed" })).toEqual(["path", "itToday", "people", "counts", "ownership", "remote", "frameworks", "governmentSkus", "mdr"]);
    expect(questionOrder({ path: "co_managed" })).toEqual(["path", "itToday", "people", "counts", "ownership", "coverage", "mdr"]);
    expect(questionOrder({ path: "ready" })).toEqual(["path", "itToday", "people", "counts", "ownership", "equipment"]);
    expect(questionOrder({ path: "standalone" })).toEqual(["path", "situationGroup", "situation", "services", "itToday", "people", "counts", "ownership"]);
  });

  it("keeps every choice card to the A to E letters", () => {
    const answers: GuideAnswers = { path: "standalone" };
    for (const group of ["now", "change", "prove"] as const) {
      const withGroup = answerQuestion(answers, "situationGroup", [group]);
      expect(getQuestion("situation", withGroup).options.length).toBeLessThanOrEqual(5);
      for (const scenario of solutionScenarios.filter((entry) => entry.group === group)) {
        const question = getQuestion("services", { ...withGroup, situation: scenario.id });
        expect(question.options.length + (question.noneLabel ? 1 : 0), scenario.id).toBeLessThanOrEqual(6);
      }
    }
    for (const path of ["managed", "co_managed", "ready"] as const) {
      for (const id of questionOrder({ path })) {
        const question = getQuestion(id, { path });
        expect(question.options.length + (question.noneLabel ? 1 : 0), id).toBeLessThanOrEqual(6);
      }
    }
  });

  it("treats the numbers card as open until the buyer confirms it", () => {
    let answers = answerQuestion({ path: "managed", itToday: "nobody" }, "people", ["11-30"]);
    expect(answers.counts).toEqual({ users: 20, computers: 20, mobile: 0, sites: 1 });
    expect(firstOpenQuestion(answers)).toBe("counts");
    answers = confirmCounts(answers, { users: 14, computers: 16, mobile: 5, sites: 2 });
    expect(firstOpenQuestion(answers)).toBe("ownership");
  });

  it("records None for now as an answer, not a skip", () => {
    const answers = answerQuestion({ path: "managed" }, "frameworks", [NONE_VALUE]);
    expect(answers.frameworks).toEqual([]);
    expect(selectedValues("frameworks", answers)).toEqual([NONE_VALUE]);
    const mdr = answerQuestion(answers, "mdr", [NONE_VALUE]);
    expect(mdr.mdr).toBe("none");
    expect(selectedValues("mdr", mdr)).toEqual([NONE_VALUE]);
  });

  it("drops a stale situation and its services when the group changes", () => {
    const answers: GuideAnswers = { path: "standalone", situationGroup: "now", situation: "phishing-close-call", services: ["DE-DIG-ASMT-DMARC-OT"] };
    const next = answerQuestion(answers, "situationGroup", ["change"]);
    expect(next.situation).toBeUndefined();
    expect(next.services).toBeUndefined();
  });

  it("labels MDR as included only for Enterprise, and as a quoted add-on otherwise", () => {
    const small = getQuestion("mdr", managed(8));
    expect(small.options[0].costLabel).toBe(MDR_ADDON_LABEL);
    const large = getQuestion("mdr", managed(40));
    expect(large.options[0].costLabel).toBe("Included in ProActive Enterprise");
    const gcch = getQuestion("mdr", managed(40, { governmentSkus: "yes" }));
    expect(gcch.options[0].costLabel).toBe("Included in ProActive Enterprise GCCH");
    const businessGcch = getQuestion("mdr", managed(20, { remote: "yes", governmentSkus: "yes" }));
    expect(businessGcch.options[0].costLabel).toBe(MDR_ADDON_LABEL);
    const coManaged = getQuestion("mdr", { path: "co_managed", counts: counts(40) });
    expect(coManaged.options[0].costLabel).toBe(MDR_ADDON_LABEL);
  });
});

describe("buildStoreGuideCart", () => {
  it("matches the plan with the quote wizard rules and prices it from pricing.ts", () => {
    expect(recommendedTier(managed(8))).toBe("it");
    expect(recommendedTier(managed(20))).toBe("office");
    expect(recommendedTier(managed(20, { remote: "yes" }))).toBe("business");
    expect(recommendedTier(managed(31))).toBe("enterprise");
    expect(recommendedTier(managed(5, { frameworks: ["cmmc"] }))).toBe("enterprise");

    const cart = buildStoreGuideCart(managed(20, { remote: "yes" }));
    const lines = applyCartEdits(cart, {});
    const plan = lines.find((line) => line.id === "plan")!;
    expect(plan.label).toBe(pricing.business.label);
    expect(plan.unitPrice).toBe(pricing.business.user);
    expect(cartTotals(lines).monthly).toBe(monthlyForSeats("business", 20));
  });

  it("applies the monthly minimum for a small team", () => {
    const lines = applyCartEdits(buildStoreGuideCart(managed(3)), {});
    expect(cartTotals(lines).monthly).toBe(pricing.it.monthlyMinimum);
  });

  it("adds the assessment at the canonical one-time price to managed and co-managed carts only", () => {
    for (const answers of [managed(12), { path: "co_managed", counts: counts(12) } as GuideAnswers]) {
      const csra = buildStoreGuideCart(answers).lines.find((line) => line.sku === CANONICAL_CSRA_STORE_SKU)!;
      expect(csra.unitPrice).toBe(CANONICAL_CSRA_ONE_TIME);
      expect(csra.unitPrice).toBe(2500);
      expect(csra.cadence).toBe("one_time");
      expect(csra.detail).toContain("not credited toward a later agreement");
    }
    expect(buildStoreGuideCart({ path: "ready", counts: counts(5) }).lines.some((line) => line.sku === CANONICAL_CSRA_STORE_SKU)).toBe(false);
    expect(buildStoreGuideCart({ path: "standalone", situation: "phishing-close-call" }).lines.some((line) => line.sku === CANONICAL_CSRA_STORE_SKU)).toBe(false);
  });

  it("never prices MDR off Enterprise and includes it on Enterprise", () => {
    const office = buildStoreGuideCart(managed(20, { mdr: "yes" })).lines.find((line) => line.id === "mdr")!;
    expect(office.unitPrice).toBeNull();
    expect(office.costLabel).toBe(MDR_ADDON_LABEL);

    const enterprise = buildStoreGuideCart(managed(40, { mdr: "none" })).lines.find((line) => line.id === "mdr")!;
    expect(enterprise.unitPrice).toBe(0);
    expect(enterprise.costLabel).toBe("Included in ProActive Enterprise");
    expect(enterprise.removable).toBe(false);

    const coManaged = buildStoreGuideCart({ path: "co_managed", counts: counts(40), mdr: "yes" }).lines.find((line) => line.id === "mdr")!;
    expect(coManaged.unitPrice).toBeNull();
    expect(coManaged.costLabel).toBe(MDR_ADDON_LABEL);

    expect(buildStoreGuideCart(managed(20, { mdr: "none" })).lines.some((line) => line.id === "mdr")).toBe(false);
  });

  it("hides GCC High plans until the buyer asks for government licensing", () => {
    expect(visibleGuideTiers(managed(40))).toEqual(["it", "office", "business", "enterprise"]);
    expect(recommendedGuideTier(managed(40, { frameworks: ["cmmc"] }))).toBe("enterprise");
    const hidden = buildStoreGuideCart(managed(40, { frameworks: ["cmmc"] }));
    expect(hidden.tier).toBe("enterprise");
    expect(hidden.notes.join(" ")).toContain("Microsoft GCC High licensing");
    expect(hidden.notes.join(" ")).not.toMatch(/\$[0-9]/);
  });

  it("switches the recommendation to the GCC High equivalent when government licensing is needed", () => {
    expect(recommendedTier(managed(20, { remote: "yes", governmentSkus: "yes" }))).toBe("business");
    expect(recommendedGuideTier(managed(20, { remote: "yes", governmentSkus: "yes" }))).toBe("business_gcch");
    expect(recommendedGuideTier(managed(40, { governmentSkus: "yes" }))).toBe("enterprise_gcch");
    expect(visibleGuideTiers(managed(8, { governmentSkus: "yes" }))).toEqual([
      "it",
      "office",
      "business",
      "enterprise",
      "it_gcch",
      "office_gcch",
      "business_gcch",
      "enterprise_gcch",
    ]);

    const question = getQuestion("governmentSkus", managed(8));
    expect(question.title).toBe("Do you need Microsoft government (GCC High) licensing?");

    // A leftover GCC High pick is ignored once the buyer says they do not need it.
    const dropped = buildStoreGuideCart(managed(40, { governmentSkus: "no" }), "enterprise_gcch");
    expect(dropped.tier).toBe("enterprise");
  });

  it("quotes a GCC High plan after review when the Hub has no price, and uses the Hub price when it does", () => {
    const cart = buildStoreGuideCart(managed(40, { governmentSkus: "yes" }));
    const plan = cart.lines.find((line) => line.id === "plan")!;
    expect(plan.label).toBe("ProActive Enterprise GCCH");
    expect(plan.unitPrice).toBeNull();
    expect(plan.costLabel).toBe(QUOTED_AFTER_REVIEW);
    expect(cart.lines.find((line) => line.id === "mdr")!.costLabel).toBe("Included in ProActive Enterprise GCCH");
    expect(cartTotals(applyCartEdits(cart, {})).monthly).toBe(0);

    applyHubCatalog({
      source: "hub",
      tiers: [
        { key: "ENT-GCCH", id: "enterprise-gcch", label: "ProActive Enterprise GCCH", aliases: ["Enterprise GCCH"], perUserMonthly: 410, monthlyMinimum: 5000, gcch: true },
        { key: "Business-GCCH", perUserMonthly: 280, gcch: true },
      ],
    });
    const priced = buildStoreGuideCart(managed(40, { governmentSkus: "yes" }));
    const pricedPlan = priced.lines.find((line) => line.id === "plan")!;
    expect(pricedPlan.unitPrice).toBe(410);
    expect(pricedPlan.minimum).toBe(5000);
    expect(pricedPlan.costLabel).toBe("$410 / user / mo, $5,000 / mo minimum");
    expect(cartTotals(applyCartEdits(priced, {})).monthly).toBe(40 * 410);

    const business = buildStoreGuideCart(managed(20, { remote: "yes", governmentSkus: "yes", mdr: "yes" }));
    const businessPlan = business.lines.find((line) => line.id === "plan")!;
    expect(businessPlan.label).toBe("Business-GCCH");
    expect(businessPlan.unitPrice).toBe(280);
    expect(businessPlan.minimum).toBeUndefined();
    expect(business.lines.find((line) => line.id === "mdr")!.costLabel).toBe(MDR_ADDON_LABEL);
    resetHubCatalog();
  });

  it("prices co-managed areas per endpoint, user and site from the numbers card", () => {
    const answers: GuideAnswers = {
      path: "co_managed",
      counts: { users: 18, computers: 22, mobile: 4, sites: 2 },
      countsConfirmed: true,
      coverage: ["DE-SVC-CM-ENDPOINT-CORE-MO", "DE-SVC-CM-EMAIL-SEC-MO"],
      mdr: "none",
    };
    const lines = applyCartEdits(buildStoreGuideCart(answers), {});
    expect(lines.map((line) => [line.id, line.qty])).toEqual([
      ["DE-SVC-CM-ENDPOINT-CORE-MO", 22],
      ["DE-SVC-CM-EMAIL-SEC-MO", 18],
      ["DE-SVC-CM-ONBOARD-M-OT", 1],
      [CANONICAL_CSRA_STORE_SKU, 1],
    ]);
    expect(cartTotals(lines)).toEqual({ monthly: 22 * 39 + 18 * 6, yearly: 0, oneTime: 1500 + 2500, quoted: 0 });
  });

  it("quotes co-managed onboarding above 75 users", () => {
    const lines = buildStoreGuideCart({ path: "co_managed", counts: counts(90) }).lines;
    const onboarding = lines.find((line) => line.id === "onboarding")!;
    expect(onboarding.unitPrice).toBeNull();
    expect(onboarding.costLabel).toBe(QUOTED_AFTER_REVIEW);
  });

  it("builds a Ready-to-Work cart with provisioning that follows the devices", () => {
    const answers: GuideAnswers = { path: "ready", counts: counts(6), countsConfirmed: true, equipment: ["DE-HW-ENDPOINT-LT-BASE-OT", "DE-HW-UC-PHONE-STD-OT"] };
    const cart = buildStoreGuideCart(answers);
    let lines = applyCartEdits(cart, {});
    expect(lines.find((line) => line.id === "DE-HW-PROV-ENDPOINT-OT")!.qty).toBe(6);
    expect(lines.find((line) => line.id === "DE-HW-PROV-VOIP-OT")!.qty).toBe(6);
    lines = applyCartEdits(cart, { qty: { "DE-HW-ENDPOINT-LT-BASE-OT": 4 }, removed: ["DE-HW-UC-PHONE-STD-OT"] });
    expect(lines.find((line) => line.id === "DE-HW-PROV-ENDPOINT-OT")!.qty).toBe(4);
    expect(lines.some((line) => line.id === "DE-HW-PROV-VOIP-OT")).toBe(false);
    expect(cartTotals(lines).oneTime).toBe(4 * 1199 + 4 * 149 + 25);
  });

  it("builds a one-problem cart from the services picked", () => {
    const answers: GuideAnswers = {
      path: "standalone",
      situationGroup: "now",
      situation: "phishing-close-call",
      services: ["DE-DIG-TRN-AWARE-BASIC-YR", "DE-DIG-ASMT-DMARC-OT"],
      counts: counts(12),
      countsConfirmed: true,
    };
    const cart = buildStoreGuideCart(answers);
    const lines = applyCartEdits(cart, {});
    expect(cartTotals(lines)).toEqual({ monthly: 0, yearly: 12 * 24, oneTime: 249, quoted: 0 });
    expect(cart.deliveryPreference).toBe("standalone");
    expect(cart.notes.join(" ")).toContain("call DE");
    expect(cartFamilies(lines, answers)).toEqual(expect.arrayContaining(["security_awareness", "email_collaboration", "identity_access"]));
  });

  it("works from Skip to cart with only the first answer", () => {
    const cart = buildStoreGuideCart({ path: "managed" });
    expect(cart.lines.find((line) => line.id === "plan")!.qty).toBe(10);
    expect(buildStoreGuideCart({ path: "standalone" }).lines).toEqual([]);
  });

  it("routes Not sure by who handles IT today", () => {
    expect(buildStoreGuideCart({ path: "unsure", itToday: "internal_team" }).path).toBe("co_managed");
    expect(buildStoreGuideCart({ path: "unsure", itToday: "nobody" }).path).toBe("managed");
    expect(buildStoreGuideCart({ path: "unsure" }).deliveryPreference).toBe("unsure");
  });

  it("keeps the plan and included MDR in the cart when the buyer removes things", () => {
    const cart = buildStoreGuideCart(managed(40));
    const lines = applyCartEdits(cart, { removed: ["plan", "mdr", CANONICAL_CSRA_STORE_SKU] });
    expect(lines.map((line) => line.id)).toEqual(["plan", "mdr"]);
  });
});

describe("acknowledgements and handoff", () => {
  it("asks for the assessment acknowledgement on managed and co-managed carts, and the quote one when a line is quoted", () => {
    const managedCart = buildStoreGuideCart(managed(20, { mdr: "yes" }));
    const ids = acknowledgementsFor(managedCart, applyCartEdits(managedCart, {})).map((ack) => ack.id);
    expect(ids).toEqual(["request", "terms", "assessment", "quoted"]);
    const text = acknowledgementsFor(managedCart, managedCart.lines).find((ack) => ack.id === "assessment")!.text;
    expect(text).toContain("$2,500 one-time");
    expect(text).toContain("not credited toward a later agreement");

    const ready = buildStoreGuideCart({ path: "ready", counts: counts(5), equipment: ["DE-HW-ENDPOINT-LT-BASE-OT"] });
    expect(acknowledgementsFor(ready, ready.lines).map((ack) => ack.id)).toEqual(["request", "terms"]);
  });

  it("drops a stored acceptance when the wording version changes", () => {
    const state = { ...emptyGuideState(), acknowledgements: { version: "old", accepted: ["request" as const], acceptedAt: "x" } };
    expect(parseGuideState(JSON.parse(JSON.stringify(state)))!.acknowledgements).toBeNull();
    const current = { ...state, acknowledgements: { ...state.acknowledgements, version: ACKNOWLEDGEMENTS_VERSION } };
    expect(parseGuideState(JSON.parse(JSON.stringify(current)))!.acknowledgements).not.toBeNull();
    expect(parseGuideState({ version: 2 })).toBeNull();
  });

  it("summarizes the cart and the acceptance for the request notes within 2,000 characters", () => {
    const answers = managed(20, { remote: "yes", mdr: "yes", frameworks: ["hipaa"], governmentSkus: "yes" });
    const cart = buildStoreGuideCart(answers);
    const lines = applyCartEdits(cart, {});
    const state = { ...emptyGuideState(), answers, acknowledgements: { version: ACKNOWLEDGEMENTS_VERSION, accepted: ["request" as const, "terms" as const], acceptedAt: "2026-12-03T17:00:00.000Z" } };
    const notes = handoffNotes(state, cart, lines);
    expect(notes).toContain("ProActive Business GCCH");
    expect(notes).toContain("Government licensing: Microsoft GCC High");
    expect(notes).toContain(MDR_ADDON_LABEL);
    expect(notes).toContain(`Acknowledged (${ACKNOWLEDGEMENTS_VERSION})`);
    expect(notes.length).toBeLessThanOrEqual(2000);
  });

  it("only reads a handoff from the last day", () => {
    const now = Date.parse("2026-12-03T12:00:00Z");
    const store = (createdAt: string) => ({ getItem: () => JSON.stringify({ notes: "n", createdAt }) });
    expect(readGuideHandoffNotes(store("2026-12-03T00:00:00Z"), now)).toBe("n");
    expect(readGuideHandoffNotes(store("2026-12-01T00:00:00Z"), now)).toBeUndefined();
  });

  it("fills only the profile fields the buyer answered", () => {
    expect(guideEnvironmentPatch({ path: "managed" })).toEqual({});
    expect(guideEnvironmentPatch({ itToday: "provider", ownership: "hybrid", counts: counts(9, 2), countsConfirmed: true })).toEqual({
      userCount: "9",
      workstationCount: "9",
      mobileDeviceCount: "0",
      siteCount: "2",
      deviceOwnership: "hybrid",
      internalIt: "no",
    });
  });
});
