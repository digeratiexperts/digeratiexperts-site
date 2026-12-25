import assert from "node:assert/strict";
import test from "node:test";
import { reviewPlan, validateRecord } from "./portal-change-review.mts";

type Plan = ReturnType<typeof reviewPlan>;
type Disposition = "addressed" | "not-applicable";

function recordFor(plan: Plan, disposition: Disposition = "addressed") {
  return {
    paths: [...plan.paths],
    cases: plan.cases.map((c) => ({
      area: c.area,
      disposition,
      rationale: "Reviewed this portal surface using the configured test tenant.",
      evidence: disposition === "addressed" ? "review/portal-checks.md#surface-verification" : "",
    })),
    domains: plan.domains.map((domain) => ({
      name: domain.name,
      disposition,
      rationale: "The change was checked against this domain in the scoped environment.",
      evidence: disposition === "addressed" ? "review/portal-checks.md#control-verification" : "",
    })),
  };
}

test("the review plan asks a concrete question and seeks evidence in each of eight distinct domains", () => {
  const plan = reviewPlan(["server/routes.ts"]);
  assert.equal(plan.domains.length, 8);
  assert.equal(new Set(plan.domains.map((d) => d.name)).size, 8);
  for (const domain of plan.domains) {
    assert.ok(domain.name.trim());
    assert.ok(domain.question.trim());
    assert.ok(domain.evidence.trim());
  }
});

for (const [path, areaPatterns] of [
  ["server/portalPasskeys.ts", [/identity/i]],
  ["server/portalTicketUploads.ts", [/ticket/i, /file/i]],
  ["server/portalInvoicePayment.ts", [/bill/i]],
  ["server/integrations/vpn/timus.ts", [/supplier/i]],
  ["deploy/vps/x.sh", [/release/i]],
  ["server/routes.ts", [/portal/i]],
  ["unrecognized/future-feature.txt", [/portal/i]],
] as const) {
  test(`review coverage for ${path}`, () => {
    const plan = reviewPlan([path]);
    assert.deepEqual(plan.paths, [path]);
    for (const pattern of areaPatterns) {
      assert.ok(plan.areas.some((area) => pattern.test(area)), JSON.stringify(plan.areas));
      const example = plan.cases.find((c) => pattern.test(c.area));
      assert.ok(example, JSON.stringify(plan.cases.map((c) => c.area)));
      assert.ok(example.question.trim());
      assert.ok(example.evidence.trim());
    }
  });
}

test("a complete review with evidence for addressed domains passes structure validation", () => {
  const plan = reviewPlan(["server/portalPasskeys.ts", "server/portalInvoicePayment.ts"]);
  const record = recordFor(plan);
  assert.deepEqual(validateRecord(plan, record), []);
});

test("an explicitly reasoned not-applicable response does not require a proof reference", () => {
  const plan = reviewPlan(["server/routes.ts"]);
  const record = recordFor(plan, "not-applicable");
  assert.deepEqual(validateRecord(plan, record), []);
  record.domains[0]!.rationale = " ";
  assert.ok(validateRecord(plan, record).length);
});

test("addressed domains require both a rationale and an evidence reference", () => {
  const plan = reviewPlan(["server/portalPasskeys.ts"]);
  for (const field of ["rationale", "evidence"] as const) {
    const record = recordFor(plan);
    record.domains[0]![field] = " ";
    assert.ok(validateRecord(plan, record).length, field);
  }
});

test("duplicate domain entries cannot stand in for a missing domain", () => {
  const plan = reviewPlan(["server/routes.ts"]);
  const record = recordFor(plan);
  record.domains[0] = { ...record.domains[1]! };
  assert.ok(validateRecord(plan, record).length);
});

test("omitting a required domain is detectable", () => {
  const plan = reviewPlan(["server/routes.ts"]);
  const record = recordFor(plan);
  record.domains.pop();
  assert.ok(validateRecord(plan, record).length);
});

test("a review record cannot be reused for a different or expanded change set", () => {
  const path = "server/portalTicketUploads.ts";
  const record = recordFor(reviewPlan([path]));
  assert.ok(validateRecord(reviewPlan(["server/portalPasskeys.ts"]), record).length);
  assert.ok(validateRecord(reviewPlan([path, "deploy/vps/x.sh"]), record).length);
});

test("each affected surface needs its own review decision", () => {
  const plan = reviewPlan(["server/portalTicketUploads.ts"]);
  const record = recordFor(plan);
  record.cases = record.cases.filter(c => !/file/i.test(c.area));
  assert.ok(validateRecord(plan, record).length);
});

test("area decisions require a rationale and addressed decisions need evidence", () => {
  const plan = reviewPlan(["server/portalInvoicePayment.ts"]);
  for (const [disposition, field] of [
    ["addressed", "rationale"], ["addressed", "evidence"], ["not-applicable", "rationale"],
  ] as const) {
    const record = recordFor(plan, disposition);
    record.cases[0]![field] = "";
    assert.ok(validateRecord(plan, record).length, disposition + "/" + field);
  }
});

test("committed PR scope binds the record to file contents and both sides of a rename", async () => {
  const [{mkdtempSync, mkdirSync, writeFileSync, renameSync, rmSync},{tmpdir},{join},{execFileSync},{committedScope}]=await Promise.all([
    import("node:fs"),import("node:os"),import("node:path"),import("node:child_process"),import("./portal-change-review.mts")
  ]);
  const dir=mkdtempSync(join(tmpdir(),"de-security-review-"));
  const git=(...args:string[])=>execFileSync("git",args,{cwd:dir,stdio:"pipe"});
  try {
    git("init","-q");git("config","user.email","review@example.invalid");git("config","user.name","Review Test");
    mkdirSync(join(dir,"server"));
    writeFileSync(join(dir,"server","portalTicketUploads.ts"),"export const testValue = 1;\n");
    git("add","server");git("commit","-qm","initial fixture");
    const base=git("rev-parse","HEAD").toString().trim();
    renameSync(join(dir,"server","portalTicketUploads.ts"),join(dir,"server","portalInvoicePayment.ts"));
    git("add","-A");git("commit","-qm","renamed fixture");
    const moved=committedScope(base,dir);
    assert.deepEqual(moved.paths,["server/portalInvoicePayment.ts","server/portalTicketUploads.ts"]);
    assert.match(moved.scopeDigest,/^[a-f0-9]{64}$/);
    writeFileSync(join(dir,"server","portalInvoicePayment.ts"),"export const testValue = 2;\n");
    git("add","-A");git("commit","-qm","changed same file");
    const newer=committedScope(base,dir);
    assert.deepEqual(newer.paths,moved.paths);assert.notEqual(newer.scopeDigest,moved.scopeDigest);
    assert.throws(()=>committedScope("--help",dir));
  } finally {rmSync(dir,{recursive:true,force:true});}
});
