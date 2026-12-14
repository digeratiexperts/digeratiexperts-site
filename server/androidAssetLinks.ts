import { Router, type IRouter, type Request, type Response } from "express";

/**
 * /.well-known/assetlinks.json for the Portal host, so the DE Hub Android app
 * can claim Portal links (App Links) the same way it does on the Hub host.
 * The Hub serves the same file from the same two settings:
 *
 *   HUB_ANDROID_APP_ENABLED=1     turns it on; anything else answers 404
 *   HUB_ANDROID_CERT_SHA256       signing certificate fingerprints, comma
 *                                 separated, in the AA:BB:... form keytool
 *                                 prints. They are public; the signing key
 *                                 never comes near this server.
 *
 * With no valid fingerprint the file answers 404 rather than an empty list.
 */
export const ANDROID_PACKAGE = "com.digeratiexperts.hub";

const FINGERPRINT = /^([0-9A-F]{2}:){31}[0-9A-F]{2}$/;

export function parseFingerprints(raw: string | undefined): string[] {
  return (raw ?? "")
    .split(",")
    .map((f) => f.trim().toUpperCase())
    .filter((f) => FINGERPRINT.test(f));
}

export function assetLinks(fingerprints: string[]): unknown[] {
  if (!fingerprints.length) return [];
  return [
    {
      relation: ["delegate_permission/common.handle_all_urls"],
      target: { namespace: "android_app", package_name: ANDROID_PACKAGE, sha256_cert_fingerprints: fingerprints },
    },
  ];
}

export function createAndroidAssetLinksRouter(env: NodeJS.ProcessEnv = process.env): IRouter {
  const router = Router();
  router.get("/.well-known/assetlinks.json", (_req: Request, res: Response) => {
    if (env.HUB_ANDROID_APP_ENABLED !== "1") return void res.status(404).end();
    const body = assetLinks(parseFingerprints(env.HUB_ANDROID_CERT_SHA256));
    if (!body.length) return void res.status(404).end();
    res.setHeader("Cache-Control", "public, max-age=3600");
    res.json(body);
  });
  return router;
}
