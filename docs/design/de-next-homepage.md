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

## Art direction and visual review

The glass server belongs on the homepage. Keep the original pair of wordmarks. The sample report and founder portrait are useful because visitors can open the report or read about the person they see. Give other artwork a specific home. A city, service or article can lead with a decision, checklist or document when that will teach more than an illustration.

- Keep industry photos inside their individual guides. The industry index is a directory. The case studies fallback is a discussion guide.
- Use the Store to help a visitor choose and size a service. Use the standalone page for a worked order. The decorative tile series, including `close-white.jpg`, interrupted both journeys. Keep it out of public chapters.
- Check nearby sections for duplicate questions, consecutive icon grids and repeated calls to action. Preserve familiar navigation, accessibility, consistent controls and the link between each publication and its cover.
- For new visuals, compare an example from the approved gallery with two structurally different approaches. When using an external reference, take the interaction idea and implement it with DE's own content and assets. Keep client documents, account screens and visitor data out of third-party tools.

For side-by-side review, run against a local production build with Playwright Chromium available. Use the port of that build.

```sh
STUDIO_REVIEW=1 STUDIO_LOCAL=http://127.0.0.1:4861 node scripts/qa/studio-responsive.mjs
```

Open `artifacts/studio-check/review.html` to compare full pages by width and route. Add `STUDIO_ALL=1` for desktop sitemap coverage. The local `repeated-artwork.json` identifies repeated asset paths in main content and CSS backgrounds. Review each match in context. A legitimate book cover or portrait may recur. Manually check similar compositions with different filenames. The report omits site navigation and the DE wordmarks.

## Earlier verification for PR 1105

On the isolated production client build, 129 routes were checked at 1440 px and 36 routes at 390, 768 and 1024 px. The 237 checks covered missing or fallback headings, horizontal overflow, visible failed images and header clearance. The audit found a description mismatch on Standalone Services. The correction was verified against the final source, server metadata and review HTML. A second browser batch was blocked by a frame restriction. The browser pass used the artwork collector in a temporary local test page. The separate Playwright full-page gallery still needs a browser-equipped run.

The owner review build blocks backend submissions, external calendars and transactions. A release still requires repository checks, authenticated and transaction testing, and confirmation of the deployed revision on the public domain.

## Page-by-page redesign

Give the visitor a useful first decision. On the homepage, let them identify their industry. On the industry guide, show a situation the reader recognizes. On a service page, show what the provider will do. In a buying flow, let the reader compare scope, estimate costs or start an order. Preserve the shared route navigation, focus affordances, logo files, footer, typography and action colors.

- Keep the glass server on the homepage and the founder portrait on the team page. The seven photos in the homepage gallery have independent sources from the industry guides. These are illustrations of workplaces and sectors. They do not identify DE clients, staff or offices.
- The service area index uses an illustrative map. Each city has a separate example, from Mesa restore points to Phoenix support responsibilities.
- Guide readers to the actual PDF through the Reports or Checklists directory. Redirect old shopping links to a usable start when no order reference is supplied. Never create a confirmation for a missing order.
- For structural references, see the [Cohere gallery](https://mobbin.com/sites/sections/67216acf-375e-430d-b218-a463f7a2613d?utm_source=chatgpt&utm_medium=ai-assistant&utm_source_platform=mcp) and [Craft Agency directory](https://mobbin.com/sites/sections/b9f10246-c8f9-47a1-9b5b-777dd981534e?utm_source=chatgpt&utm_medium=ai-assistant&utm_source_platform=mcp). The layouts use DE content and controls.

### Gallery source images

The optimized WebP copies live in `client/public/de-studio/practices/`.

- [finance.webp](https://images.unsplash.com/photo-1554224155-6726b3ff858f)
- [health.webp](https://images.unsplash.com/photo-1576091160399-112ba8d25d1d)
- [law.webp](https://images.unsplash.com/photo-1505664194779-8beaceb93744)
- [office.webp](https://images.unsplash.com/photo-1497366811353-6870744d04b2)
- [realty.webp](https://images.unsplash.com/photo-1600585154340-be6161a56a0c)
- [veterinary.webp](https://images.unsplash.com/photo-1552053831-71594a27632d)
- [volunteers.webp](https://images.unsplash.com/photo-1559027615-cd4628902d4a)

### Review coverage

The static review included 178 paths at widths of 390, 768 and 1440 pixels. Browser checks looked for a page heading, horizontal overflow and visible failed images. After six routes needed attention, a second pass checked those six at each width. For a full document redirect, check the destination document directly. The initial document can disappear before its heading loads. Checks at all three widths verified the resulting Store page for `/solutions/business-needs`.

This pass covers public pages and public entry points. It excludes authenticated tools, private records, the design system, earlier concepts and live submissions. Test transactions, scheduling and authenticated workflows separately before production.
