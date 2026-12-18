# Digerati Experts website redesign

The approved homepage lives in `client/src/approved/Homepage.tsx` at `/`. It uses warm ivory, graphite, magenta actions and glass artwork. The header uses the supplied filled WebP. The assessment cover and footer use the supplied white-outline WebP. Keep the originals in `client/public/de-studio/` and use the bindings in `client/src/lib/brandAssets.ts`.

## Interior pages

`client/src/approved/studioFor.ts` assigns presentation by route. Service and industry pages explain scope, resource and legal pages prioritize reading, pricing and store pages prioritize comparison, and booking, support and portal pages prioritize completing the task. The route classifier controls presentation only. Existing application code owns eligibility, prices, sign-in, permissions, forms and checkout. Archived concepts and staff warehouse routes retain their separate presentation.

## Old preview links

The nine original `/de-next/*.html` links now contain immediate, noindex HTML redirects and a visible fallback link. No script is required. Each destination is fixed, and the old query string is discarded. These are compatibility pages, not HTTP 301 responses. Change the mapping in `scripts/qa/build-de-next.cjs` and run `node scripts/qa/build-de-next.cjs` to refresh them.

## Review

Run `node --test scripts/qa/de-next.test.cjs` with project dependencies installed. The tests check the old links, artwork hashes, homepage actions and route classification. They do not verify rendered appearance, deployment, external integrations or authenticated workflows.

Review the homepage and interior routes at 390, 768 and 1440 pixels. Check menu focus and Escape, in-page anchors, long text, forms, mobile tables, the report viewer and the support launcher. Verify signed-in and payment flows in an authorized test environment before release.

## Public journeys

The same navigation and site search serve the homepage, services, industry guides and help pages. The search registry includes the sitemap and additional public destinations. It excludes portal records and internal tools. Search text, field values, estimate amounts and itemized checklist responses stay out of the new engagement events.

- The homepage links to the supplied brand artwork, DE's approved founder photo, the sample assessment, client rights and support. Visitors can choose their role and compare three ways of getting IT support.
- Six industry pages each have an illustrative scenario, decisions, example records and printable checks. The service examples explain 14 workflows. Examples and generated illustrations do not represent client testimonials. Only publish client results with evidence and permission.
- The six service area pages use a schematic map, local examples and links into consultation requests. The map does not establish a coverage guarantee.
- The estimator uses the existing plan rates and minimums. A visitor may opt to save one estimate locally. A link can carry the plan, counts, coverage, compliance preference and service or industry to booking. The summary is a base estimate. It excludes setup, hardware, add-ons and paid assessments.
- The Help Desk and ticket routes distinguish incidents from routine support. The public site should never request passwords, payment details or confidential client documents in a support description.

Route-specific styles load with the relevant page through PageStyles. Keep the bundle checks in place. The default 1200 × 630 link preview is rendered by running `node scripts/qa/build-de-social.cjs` with Inter installed. The six industry images have their own social metadata.

## Verification for PR 1105

On the isolated production client build, 129 routes were checked at 1440 px. A 25-route subset was repeated at 390, 768 and 1024 px. These 204 checks cover missing or fallback headings, horizontal overflow, visible failed images and header action clearance. They are separate from manually exercised menu, search, role comparison, checklist, estimate, booking and help interactions. The owner review build blocks backend submissions, external calendars and transactions.

A release still requires the repository checks and review, authenticated and transaction testing, and confirmation of the deployed revision on the public domain.
