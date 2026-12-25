import { createHash } from "node:crypto";

export class PeerDatabaseCollisionError extends Error {
  constructor() {
    super("HUB_DATABASE_FINGERPRINT check failed; refusing to start");
    this.name = "PeerDatabaseCollisionError";
  }
}

/**
 * SHA-256 of host (and port when it is not the default) plus the database
 * name. Never includes the user, password, or the raw URL.
 */
export function fingerprintDatabaseTarget(databaseUrl: string): string {
  const parsed = parsePostgresUrl(databaseUrl);
  const port = parsed.port && parsed.port !== "5432" ? `:${parsed.port}` : "";
  const material = `${parsed.host.toLowerCase()}${port}|${parsed.database}`;
  return createHash("sha256").update(material, "utf8").digest("hex");
}

export function assertNotPeerDatabase(
  databaseUrl: string,
  peerFingerprint: string | undefined = process.env.HUB_DATABASE_FINGERPRINT,
): void {
  const expected = peerFingerprint?.trim().toLowerCase();
  if (!expected) return;
  if (!/^[0-9a-f]{64}$/.test(expected)) {
    throw new PeerDatabaseCollisionError();
  }
  let actual: string;
  try {
    actual = fingerprintDatabaseTarget(databaseUrl);
  } catch {
    // The guard is on, but the URL cannot be parsed, so we cannot prove this
    // is a different database. Fail closed without printing the URL.
    throw new PeerDatabaseCollisionError();
  }
  if (actual === expected) throw new PeerDatabaseCollisionError();
}

function parsePostgresUrl(databaseUrl: string): { host: string; port: string; database: string } {
  const url = new URL(databaseUrl);
  if (url.protocol !== "postgres:" && url.protocol !== "postgresql:") {
    throw new Error("unsupported");
  }
  const database = decodeURIComponent(url.pathname.replace(/^\//, "")).split("/")[0]?.trim();
  if (!url.hostname || !database) throw new Error("unsupported");
  return { host: url.hostname, port: url.port || "5432", database };
}
