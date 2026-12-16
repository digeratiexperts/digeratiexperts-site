/**
 * Hub portal identity import (contract de.portal-idp.import/v1).
 *
 *   npx tsx scripts/hub-idp-import.ts           dry run: prints counts only
 *   npx tsx scripts/hub-idp-import.ts --send    posts to a staging/test/local issuer
 *
 * Sending needs PORTAL_IDP_ISSUER and WEBSITE_TO_HUB_SECRET, refuses production
 * processes and production-looking issuer hosts, and never prints account data.
 */
import { initPortalAuthStore, listClients, listUniqueUsers } from "../server/portalAuthStore";
import { buildImportPlan, importTargetAllowed, sendImport, summarizePlan } from "../server/hubIdp/importClient";

async function main() {
  const send = process.argv.includes("--send");
  await initPortalAuthStore();
  const plan = buildImportPlan(listUniqueUsers() as any, listClients() as any);
  console.log(JSON.stringify({ mode: send ? "send" : "dry-run", ...summarizePlan(plan) }, null, 2));
  if (!send) return;

  const issuer = (process.env.PORTAL_IDP_ISSUER ?? "").trim();
  const secret = (process.env.WEBSITE_TO_HUB_SECRET ?? "").trim();
  if (!issuer || !secret) throw new Error("PORTAL_IDP_ISSUER and WEBSITE_TO_HUB_SECRET are required to send");
  const target = importTargetAllowed(issuer);
  if (!target.ok) throw new Error(`not sending: ${target.reason}`);
  const report = await sendImport(issuer, plan, secret);
  console.log(JSON.stringify(report, null, 2));
}

main().then(
  () => process.exit(0),
  (error) => {
    console.error(error instanceof Error ? error.message : "import failed");
    process.exit(1);
  },
);
