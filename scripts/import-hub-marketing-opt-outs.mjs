#!/usr/bin/env node
/**
 * Push the website's local marketing opt-out list to the Hub in batches of
 * 500. Does nothing unless SITE_OPT_OUT_IMPORT_ENABLED=1, and needs
 * WEBSITE_TO_HUB_SECRET plus a Hub origin (TECHSALES_HUB_URL).
 *
 * Usage: node scripts/import-hub-marketing-opt-outs.mjs entries.json
 * The file is an array of { "email": "...", "optedOutAt": "<ISO 8601>" }.
 */
import { readFileSync } from "node:fs";
import { createHmac } from "node:crypto";

const FLAG = "SITE_OPT_OUT_IMPORT_ENABLED";
const PATH = "/api/integrations/site/mail/opt-outs/import";
const CONTRACT = "de.site.opt-out-import/v1";
const BATCH = 500;

function originFromEnv() {
  const explicit = (process.env.TECHSALES_HUB_URL || process.env.TECHSALES_BASE_URL || "").trim();
  if (explicit) {
    try {
      return new URL(explicit).origin;
    } catch {
      return null;
    }
  }
  const syncUrl = (process.env.TECHSALES_SYNC_URL || "").trim();
  if (!syncUrl) return null;
  try {
    return new URL(syncUrl).origin;
  } catch {
    return null;
  }
}

function sign(secret, timestamp, body) {
  return createHmac("sha256", secret).update(`${timestamp}.${body}`, "utf8").digest("hex");
}

async function main() {
  if (process.env[FLAG] !== "1") {
    console.error(`${FLAG} is not 1; refusing to import`);
    process.exit(2);
  }
  const secret = (process.env.WEBSITE_TO_HUB_SECRET || "").trim();
  const origin = originFromEnv();
  if (!secret || !origin) {
    console.error("Hub origin or WEBSITE_TO_HUB_SECRET is not set");
    process.exit(2);
  }
  const file = process.argv[2];
  if (!file) {
    console.error("Usage: node scripts/import-hub-marketing-opt-outs.mjs entries.json");
    process.exit(2);
  }
  let entries;
  try {
    entries = JSON.parse(readFileSync(file, "utf8"));
  } catch {
    console.error("Could not read a JSON array from the file");
    process.exit(2);
  }
  if (!Array.isArray(entries) || entries.length === 0) {
    console.error("The file must be a non-empty array of { email, optedOutAt }");
    process.exit(2);
  }

  let added = 0;
  let alreadyListed = 0;
  let received = 0;
  let rejectedCount = 0;
  for (let i = 0; i < entries.length; i += BATCH) {
    const slice = entries.slice(i, i + BATCH);
    const body = JSON.stringify({ contract: CONTRACT, entries: slice });
    const timestamp = new Date().toISOString();
    const response = await fetch(`${origin}${PATH}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        "X-DE-Timestamp": timestamp,
        "X-DE-Signature": sign(secret, timestamp, body),
      },
      body,
    });
    const raw = await response.text();
    if (response.status === 400) {
      console.error("Hub rejected the request as malformed (400)");
      process.exit(1);
    }
    if (response.status !== 200) {
      console.error(`Hub returned ${response.status}`);
      process.exit(1);
    }
    let parsed;
    try {
      parsed = JSON.parse(raw);
    } catch {
      console.error("Hub returned a non-JSON body");
      process.exit(1);
    }
    added += Number(parsed.added) || 0;
    alreadyListed += Number(parsed.alreadyListed) || 0;
    received += Number(parsed.received) || slice.length;
    const rejected = Array.isArray(parsed.rejected) ? parsed.rejected : [];
    rejectedCount += rejected.length;
    for (const item of rejected) {
      const index = i + Number(item.index);
      const reason = typeof item.reason === "string" ? item.reason : "invalid_entry";
      console.log(`rejected[${index}]: ${reason}`);
    }
  }
  console.log(`Imported ${entries.length} entries (received ${received}, ${added} added, ${alreadyListed} already listed, ${rejectedCount} rejected)`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
});
