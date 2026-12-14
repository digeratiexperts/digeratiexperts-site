import { describe, expect, it } from "vitest";
import {
  checkDatabaseIdentityGuard,
  databaseIdentityFingerprint,
  isRefusedDatabaseFingerprint,
} from "./databaseFingerprint";

describe("databaseIdentityFingerprint", () => {
  it("hashes only the host and database name", () => {
    const a = databaseIdentityFingerprint("postgres://site:secret@db.example.com:5432/website");
    const b = databaseIdentityFingerprint("postgres://other:otherpass@db.example.com/website?sslmode=require");
    const c = databaseIdentityFingerprint("postgres://site:secret@hub.example.com:5432/website");
    const d = databaseIdentityFingerprint("postgres://site:secret@db.example.com:5432/hub");
    expect(a).toMatch(/^[a-f0-9]{64}$/);
    expect(a).toEqual(b);
    expect(a).not.toEqual(c);
    expect(a).not.toEqual(d);
  });

  it("returns null for an unparsable value", () => {
    expect(databaseIdentityFingerprint("not-a-url")).toBeNull();
  });

  it("does not put the password or user into the digest input, so changing them keeps the same fingerprint", () => {
    const left = databaseIdentityFingerprint("postgres://alice:alpha@db.example.com/website");
    const right = databaseIdentityFingerprint("postgres://bob:beta@db.example.com/website");
    expect(left).toEqual(right);
  });
});

describe("checkDatabaseIdentityGuard", () => {
  const url = "postgres://site:secret@db.example.com/website";
  const fingerprint = databaseIdentityFingerprint(url)!;

  it("allows a URL when no refused fingerprints are set", () => {
    expect(checkDatabaseIdentityGuard(url, "")).toEqual({ ok: true, fingerprint });
    expect(checkDatabaseIdentityGuard(undefined, fingerprint)).toEqual({ ok: true, fingerprint: null });
  });

  it("refuses a URL whose fingerprint is listed", () => {
    expect(checkDatabaseIdentityGuard(url, fingerprint)).toEqual({
      ok: false,
      fingerprint,
      reason: "refused",
    });
    expect(isRefusedDatabaseFingerprint(fingerprint, `other, ${fingerprint.toUpperCase()}`)).toBe(true);
  });
});
