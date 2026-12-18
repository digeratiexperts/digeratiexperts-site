# Digerati Experts website redesign

The approved homepage lives in `client/src/approved/Homepage.tsx` at `/`. It uses warm ivory, graphite, magenta actions and glass artwork. The header uses the supplied filled WebP. The assessment cover and footer use the supplied white-outline WebP. Keep the originals in `client/public/de-studio/` and use the bindings in `client/src/lib/brandAssets.ts`.

## Interior pages

`client/src/approved/studioFor.ts` assigns presentation by route. Service and industry pages explain scope, resource and legal pages prioritize reading, pricing and store pages prioritize comparison, and booking, support and portal pages prioritize completing the task. The route classifier controls presentation only. Existing application code owns eligibility, prices, sign-in, permissions, forms and checkout. Archived concepts and staff warehouse routes retain their separate presentation.

## Old preview links

The nine original `/de-next/*.html` links now contain immediate, noindex HTML redirects and a visible fallback link. No script is required. Each destination is fixed, and the old query string is discarded. These are compatibility pages, not HTTP 301 responses. Change the mapping in `scripts/qa/build-de-next.cjs` and run `node scripts/qa/build-de-next.cjs` to refresh them.

## Review

Run `node --test scripts/qa/de-next.test.cjs` with project dependencies installed. The tests check the old links, artwork hashes, homepage actions and route classification. They do not verify rendered appearance, deployment, external integrations or authenticated workflows.

Review the homepage and interior routes at 390, 768 and 1440 pixels. Check menu focus and Escape, in-page anchors, long text, forms, mobile tables, the report viewer and the support launcher. Verify signed-in and payment flows in an authorized test environment before release.
