import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import express from "express";
import { afterEach, describe, expect, it } from "vitest";
import { assetLinks, createAndroidAssetLinksRouter, parseFingerprints } from "./androidAssetLinks";

const FP = Array.from({ length: 32 }, (_, i) => i.toString(16).padStart(2, "0").toUpperCase()).join(":");

let server: Server | undefined;
afterEach(() => new Promise<void>((done) => (server ? server.close(() => done()) : done())));

async function get(env: NodeJS.ProcessEnv): Promise<{ status: number; body: string; cache: string | null }> {
  const app = express();
  app.use(createAndroidAssetLinksRouter(env));
  server = createServer(app);
  await new Promise<void>((r) => server!.listen(0, "127.0.0.1", r));
  const { port } = server.address() as AddressInfo;
  const res = await fetch(`http://127.0.0.1:${port}/.well-known/assetlinks.json`);
  return { status: res.status, body: await res.text(), cache: res.headers.get("cache-control") };
}

describe("parseFingerprints", () => {
  it("keeps well-formed fingerprints, upper-cased, and drops the rest", () => {
    expect(parseFingerprints(`${FP.toLowerCase()}, nope ,${FP}`)).toEqual([FP, FP]);
    expect(parseFingerprints(undefined)).toEqual([]);
  });
});

describe("assetLinks", () => {
  it("is empty without fingerprints and names the Hub app with them", () => {
    expect(assetLinks([])).toEqual([]);
    expect(assetLinks([FP])).toEqual([
      {
        relation: ["delegate_permission/common.handle_all_urls"],
        target: { namespace: "android_app", package_name: "com.digeratiexperts.hub", sha256_cert_fingerprints: [FP] },
      },
    ]);
  });
});

describe("/.well-known/assetlinks.json", () => {
  it("is 404 unless the flag is exactly 1", async () => {
    expect((await get({ HUB_ANDROID_CERT_SHA256: FP })).status).toBe(404);
    expect((await get({ HUB_ANDROID_APP_ENABLED: "true", HUB_ANDROID_CERT_SHA256: FP })).status).toBe(404);
  });
  it("is 404 with no valid fingerprint", async () => {
    expect((await get({ HUB_ANDROID_APP_ENABLED: "1" })).status).toBe(404);
    expect((await get({ HUB_ANDROID_APP_ENABLED: "1", HUB_ANDROID_CERT_SHA256: "AA:BB" })).status).toBe(404);
  });
  it("serves the statement when on", async () => {
    const r = await get({ HUB_ANDROID_APP_ENABLED: "1", HUB_ANDROID_CERT_SHA256: FP });
    expect(r.status).toBe(200);
    expect(r.cache).toBe("public, max-age=3600");
    expect(JSON.parse(r.body)[0].target.sha256_cert_fingerprints).toEqual([FP]);
  });
});
