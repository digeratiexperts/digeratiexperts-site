import { describe, expect, it } from "vitest";
import {
  assertNotPeerDatabase,
  fingerprintDatabaseTarget,
  PeerDatabaseCollisionError,
} from "./peerDatabaseGuard";

const siteUrl = "postgres://site:secret@db.example.com:5432/digeratiexperts_site";
const sameTarget = "postgresql://other:otherpass@DB.EXAMPLE.COM/digeratiexperts_site";
const hubUrl = "postgres://hub:secret@db.example.com:5432/intelligence_hub";

describe("fingerprintDatabaseTarget", () => {
  it("matches the Hub website reference vectors, so the two fingerprints cannot drift", () => {
    const vectors: Array<[string, string]> = [
      ["postgres://u:p@db.example.com:5432/digeratiexperts_site", "a7fb04cdb68ec3d77917176b0cbcbebb2f88046b5aff8e0efa4594400f514b65"],
      ["postgres://hub:s@db.example.com:5432/intelligence_hub", "fbe3a6dbb019a2305c22389c77536b999fb1aa299d072f6358fd0cbaeba22d0e"],
      ["postgres://a:b@10.0.0.5:6543/hub%5Fprod?sslmode=require", "c6e6959fd49160ce91f0acf1bf5bd5e3932cdf5ec0afa6f605b4e083cc8c30b1"],
    ];
    for (const [url, expected] of vectors) {
      expect(fingerprintDatabaseTarget(url), url).toBe(expected);
    }
  });

  it("is the same for two URLs that share host and database, and ignores user and password", () => {
    expect(fingerprintDatabaseTarget(siteUrl)).toBe(fingerprintDatabaseTarget(sameTarget));
    expect(fingerprintDatabaseTarget(siteUrl)).toMatch(/^[0-9a-f]{64}$/);
    expect(fingerprintDatabaseTarget(siteUrl)).not.toBe(fingerprintDatabaseTarget(hubUrl));
  });

  it("does not put the password or user into the hash material", () => {
    const hash = fingerprintDatabaseTarget(siteUrl);
    expect(hash).not.toMatch(/secret/i);
    expect(JSON.stringify(hash)).not.toContain("site");
  });
});

describe("assertNotPeerDatabase", () => {
  it("does nothing when the peer fingerprint is unset", () => {
    expect(() => assertNotPeerDatabase(siteUrl, undefined)).not.toThrow();
    expect(() => assertNotPeerDatabase(siteUrl, "  ")).not.toThrow();
  });

  it("refuses to start when the fingerprint matches, without using the raw URL in the error", () => {
    const peer = fingerprintDatabaseTarget(hubUrl);
    // Same host and database as the "hub" URL would mean a shared database.
    const collision = "postgres://site:super-secret@db.example.com/intelligence_hub";
    try {
      assertNotPeerDatabase(collision, peer);
      throw new Error("expected a collision");
    } catch (error) {
      expect(error).toBeInstanceOf(PeerDatabaseCollisionError);
      expect((error as Error).message).not.toMatch(/super-secret|postgres:\/\//i);
    }
  });

  it("allows a different database on the same host", () => {
    expect(() => assertNotPeerDatabase(siteUrl, fingerprintDatabaseTarget(hubUrl))).not.toThrow();
  });

  it("fails closed when the guard is set but the URL or the fingerprint is unusable", () => {
    expect(() => assertNotPeerDatabase(siteUrl, "not-a-hash")).toThrow(PeerDatabaseCollisionError);
    expect(() => assertNotPeerDatabase("not-a-url", fingerprintDatabaseTarget(hubUrl))).toThrow(
      PeerDatabaseCollisionError,
    );
  });
});
