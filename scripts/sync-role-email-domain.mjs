#!/usr/bin/env node
// Points the role mailboxes in static files at ROLE_EMAIL_DOMAIN.
//
// These files are served as plain HTML or text and cannot import
// shared/companyContact.ts, so the domain is kept in line here instead.
//   npm run sync:role-email          rewrite the files
//   npm run sync:role-email -- --check   exit 1 if any file is out of line
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = join(import.meta.dirname, "..");

const source = readFileSync(join(ROOT, "shared/companyContact.ts"), "utf8");
const domain = /export const ROLE_EMAIL_DOMAIN\s*=\s*"([^"]+)"/.exec(source)?.[1];
if (!domain) {
  console.error("ROLE_EMAIL_DOMAIN not found in shared/companyContact.ts");
  process.exit(2);
}

export const STATIC_ROLE_EMAIL_FILES = [
  "public/llms.txt",
  "public/v2/index.html",
  "public/v2/pages/contact.html",
  "public/v2/pages/faq.html",
  "public/scrollcraft/quiet-pages/index.html",
  "public/scrollcraft/version-b/index.html",
  "scrollcraft/builds/de-v2/index.html",
  "scrollcraft/builds/de-v2/pages/contact.html",
  "scrollcraft/builds/de-v2/pages/faq.html",
];

const ROLE = /\b(support|billing|legal)@digerati(?:-)?experts\.com\b/g;
const check = process.argv.includes("--check");
let stale = 0;

for (const file of STATIC_ROLE_EMAIL_FILES) {
  const path = join(ROOT, file);
  const before = readFileSync(path, "utf8");
  const after = before.replace(ROLE, (_m, local) => `${local}@${domain}`);
  if (after === before) continue;
  stale += 1;
  if (check) console.error(`${file}: role addresses are not on ${domain}`);
  else writeFileSync(path, after);
}

if (check && stale) process.exit(1);
console.log(check ? `Role addresses match ${domain}.` : `Role addresses set to ${domain} (${stale} file(s) changed).`);