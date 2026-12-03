// Read-only engineering review. Never authorizes a user, runs customer actions or submits evidence.
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { CISSP_DOMAINS, CISSP_POLICY_EDITION } from "../../shared/cisspSecurityPolicy.ts";

const surfaces = [
  ["identity", /auth|passkeys?|session|(?:^|[./_-])iam|portalaccess|portalorg|mfa|userinvite|login|roles?|tenantaccess|permission|membership|delegat/i,
   "Who can act for which organization after this change? Where are session expiry, revoked access and delegated roles enforced on the server?",
   "Reference the authorization handler and tests for allowed access, expired or revoked sessions and a different tenant."],
  ["tickets", /ticket|zohodesk|deskchat|hubdesk|deskroute|portaldesk|publicsupport/i,
   "Can the client read, alter or attach only to tickets they are allowed to access? Do internal comments and failed upstream writes stay private?",
   "Reference ticket ownership tests for two tenants, private-note filtering, and a redacted failed-write or retry check."],
  ["billing", /invoice|billing|payments?|checkout|refund|creditnote|stripe|zohobooks|taxquote/i,
   "Who can see balances or initiate a charge? Which server-owned invoice, currency, amount and tenant bind the transaction? What prevents duplicate settlement?",
   "Reference a sandbox payment test for wrong-tenant ownership, duplicate callback or submission, and reconciliation without a real charge."],
  ["files", /files?|uploads?|download|workdrive|attachment|object.storage|vault|signedurl|document/i,
   "How are tenant ownership, upload validation, download authorization, link expiry, deletion and file classification enforced?",
   "Reference a safe upload and download test, a denied cross-tenant read and a retention or expired-link check. Include reference IDs only."],
  ["suppliers", /(?:^|\/)(?:integrations?|vendors?|suppliers?|providers?|zoho)(?:\/|\.)|zoho|msgraph|workdrive|shippo|timus|twingate|perimeter81|openai|webhooks?|crossservice|hubticket/i,
   "Which supplier receives which scoped data under which agreement? What happens when consent is absent, a token expires or the provider is unavailable?",
   "Reference the approved destination and scopes, a redacted payload schema and a mocked rejection or timeout. Confirm no fallback broadens access."],
  ["releases", /^(?:deploy\/|\.github\/workflows\/|migrations?\/)|(?:^|\/)(?:dockerfile|package(?:-lock)?\.json|pnpm-lock\.yaml|yarn\.lock)|release|deploy|production\.config|vite\.config|nginx/i,
   "Which reviewed artifact and configuration ship? Who approves rollback? Is a schema, dependency or routing change compatible during rollback?",
   "Reference build and dependency results, release SHA or artifact provenance, rollback rehearsal or rehearsal plan, and monitoring owner."],
] as const;
const general = {area:"portal",question:"What client data or service boundary could this change reach, including shared routes and utilities?",
  evidence:"Reference the affected callers, server-side access guard and a focused success and denial test. Record rationale if the change is isolated."};
const domainEvidence = [
  "Reference the change owner, affected client obligation, accepted scope and residual risk decision.",
  "Reference field classifications, authorized data flows, retention and a redacted sample schema.",
  "Reference a trust-boundary diagram or design diff, isolation behavior and failure or restore check.",
  "Reference the approved endpoints, authenticated transport and handling of connection failure.",
  "Reference the server guard and allowed, denied and cross-tenant or revoked-access test results.",
  "Reference repeatable test IDs and results, including a negative case and independent verification.",
  "Reference the audit event, redaction, detection owner, incident handoff and rollback instructions.",
  "Reference the reviewed diff, input validation, dependencies and the tested artifact or commit.",
] as const;
type Plan = ReturnType<typeof reviewPlan>;
type Answer = {disposition?: unknown; rationale?: unknown; evidence?: unknown; [key:string]:unknown};
export function reviewPlan(input: readonly string[]) {
  const paths=[...new Set(input.map(p=>p.replace(/\\/g,"/").replace(/^\.\//,"")).filter(Boolean))].sort();
  const cases=surfaces.filter(([,pattern])=>paths.some(p=>pattern.test(p)))
    .map(([area,,question,evidence])=>({area:area as string,question:question as string,evidence:evidence as string}));
  // Unclassified paths also receive a review, including when mixed with recognized surfaces.
  if(paths.some(p=>!surfaces.some(([,pattern])=>pattern.test(p)))) cases.push(general);
  const domains=CISSP_DOMAINS.map(([name,question],i)=>({name,question,evidence:domainEvidence[i]!}));
  return {edition:CISSP_POLICY_EDITION,paths,areas:cases.map(c=>c.area),domains,cases};
}
function hasText(v:unknown):v is string {
  return typeof v==="string" && !!v.trim() && !/^(?:tbd|todo|n\/a|none|pending|\.\.\.|<[^>]*>|\[[^\]]*\])$/i.test(v.trim());
}
function object(v:unknown):v is Record<string,unknown> {return !!v && typeof v==="object" && !Array.isArray(v);}
export function validateRecord(plan:Plan, entry:unknown):string[] {
  if (!object(entry)) return ["Supply a JSON object."];
  const errors:string[]=[];
  if (!Array.isArray(entry.paths)||entry.paths.some(p=>typeof p!=="string")||
     JSON.stringify([...new Set(entry.paths)].sort())!==JSON.stringify(plan.paths)) errors.push("Changed paths do not match this review.");
  const group=(key:"cases"|"domains", index:"area"|"name", names:readonly string[])=>{
    const rows=entry[key];
    if(!Array.isArray(rows)) {errors.push("Missing "+key+".");return;}
    for(const name of names){
      const matches=rows.filter((r:unknown)=>object(r)&&r[index]===name) as Answer[];
      if(matches.length!==1){errors.push(name+" requires exactly one decision.");continue;}
      const a=matches[0]!;
      if(a.disposition!=="addressed"&&a.disposition!=="not-applicable")errors.push(name+" needs a disposition.");
      if(!hasText(a.rationale))errors.push(name+" needs a rationale.");
      if(a.disposition==="addressed"&&!hasText(a.evidence))errors.push(name+" needs an evidence reference.");
    }
    if(rows.some(r=>!object(r)||!names.includes(String(r[index]))))errors.push("Unexpected "+key+" entry.");
  };
  group("domains","name",plan.domains.map(d=>d.name));group("cases","area",plan.areas);
  return errors;
}
function template(plan:Plan,scopeDigest:string|null) {
  const empty={disposition:"",rationale:"",evidence:""};
  return {...plan,scopeDigest,domains:plan.domains.map(d=>({...d,...empty})),cases:plan.cases.map(c=>({...c,...empty}))};
}
function render(plan:Plan) {
  const safe=(s:string)=>JSON.stringify(s).replace(/[<&>*_`\[\]\\]/g,c=>"\\"+c);
  return ["# Portal engineering security review", "",
    plan.edition+" · Engineering evidence only. Existing authentication, tenant, authorization and release approvals remain in force.",
    "Use only redacted references. Do not paste client records, tokens, payment data or secrets.", "",
    "## Changed paths","",...plan.paths.map(p=>"- "+safe(p)),"",
    "## Affected surfaces","",...plan.cases.map(c=>"- **"+c.area+"** — "+c.question+" "+c.evidence),"",
    "## Eight-domain review","",...plan.domains.map(d=>"- **"+d.name+"** — "+d.question+" "+d.evidence),"",
    "Record an addressed decision with evidence or give the reason a domain or surface does not apply. This review provides no certification or runtime authority."].join("\n");
}
function git(args:string[],cwd=process.cwd()):Buffer {
  return execFileSync("git",args,{cwd,stdio:["ignore","pipe","pipe"],maxBuffer:24*1024*1024});
}
export function committedScope(base:string,cwd=process.cwd()) {
  if(!/^[a-z\d][a-z\d._/-]*$/i.test(base)||base.includes(".."))throw Error("Use a branch, tag or commit as --base.");
  const ancestor=git(["merge-base",base,"HEAD"],cwd).toString().trim();
  const raw=git(["diff","--no-ext-diff","--no-renames","--raw","--no-abbrev","-z",ancestor,"HEAD","--"],cwd);
  const names=git(["diff","--no-ext-diff","--no-renames","--name-only","-z",ancestor,"HEAD","--"],cwd);
  return {paths:names.toString("utf8").split("\0").filter(Boolean),scopeDigest:createHash("sha256").update(CISSP_POLICY_EDITION+"\0").update(raw).digest("hex")};
}
export function main(argv:string[]) {
  let base="origin/main",format="markdown",check:string|undefined,paths:string[]|undefined;
  const usage="Usage: portal-change-review.mts [--base origin/main] [--format json] [--check reviewed.json] [--paths path ...]. Default scope is committed PR changes.";
  for(let i=0;i<argv.length;i++){
    const arg=argv[i];
    if(arg==="--help"){console.log(usage);return 0;}
    if(arg==="--paths"){paths=argv.slice(i+1);if(!paths.length)throw Error(usage);break;}
    const value=argv[++i];if(!value||value.startsWith("--"))throw Error(usage);
    if(arg==="--base")base=value;
    else if(arg==="--format"&&value==="json")format=value;
    else if(arg==="--check")check=value;else throw Error(usage);
  }
  if(paths&&check)throw Error("Use a committed Git scope for --check. --paths is preview only.");
  const scope=paths?{paths,scopeDigest:null}:committedScope(base);
  const plan=reviewPlan(scope.paths);
  if(!plan.paths.length){console.log("No committed changes relative to the selected base. Review uncommitted examples with --paths.");return check?1:0;}
  if(check){
    const entry:unknown=JSON.parse(readFileSync(check,"utf8"));
    const errors=validateRecord(plan,entry);
    if(!object(entry)||entry.scopeDigest!==scope.scopeDigest||entry.edition!==plan.edition)errors.push("Changed file contents or policy edition differ from the reviewed scope.");
    if(errors.length){console.error(errors.join("\n"));return 1;}
    console.log("Review record is structurally complete for this change. A human reviewer must verify evidence and approvals.");return 0;
  }
  console.log(format==="json"?JSON.stringify(template(plan,scope.scopeDigest),null,2):render(plan));return 0;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
  try{process.exitCode=main(process.argv.slice(2));}catch(e){console.error(e instanceof Error?e.message:"Review failed.");process.exitCode=2;}
}
