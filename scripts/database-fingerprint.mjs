#!/usr/bin/env node
/**
 * Print the SHA-256 fingerprint of DATABASE_URL (host and database name only).
 * Use the value as HUB_DATABASE_FINGERPRINT on the website, or
 * SITE_DATABASE_FINGERPRINT on the Hub. Never prints the URL or password.
 */
import { createHash } from "node:crypto";

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  console.error("DATABASE_URL is not set");
  process.exit(2);
}

try {
  const url = new URL(databaseUrl);
  if (url.protocol !== "postgres:" && url.protocol !== "postgresql:") {
    throw new Error("unsupported");
  }
  const database = decodeURIComponent(url.pathname.replace(/^\//, "")).split("/")[0]?.trim();
  if (!url.hostname || !database) throw new Error("unsupported");
  const port = url.port && url.port !== "5432" ? `:${url.port}` : "";
  const material = `${url.hostname.toLowerCase()}${port}|${database}`;
  process.stdout.write(`${createHash("sha256").update(material, "utf8").digest("hex")}\n`);
} catch {
  console.error("DATABASE_URL could not be parsed; no fingerprint printed");
  process.exit(1);
}
