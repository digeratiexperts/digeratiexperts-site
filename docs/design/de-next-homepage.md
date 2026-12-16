# Digerati Experts homepage exploration

This isolated public homepage proposal uses warm paper, graphite typography, magenta actions and an illustrative infrastructure hero. The refreshed mark retains the four gold signal bars and introduces an angular D outline.

## Review

Serve the repository with its normal server and open `/de-next/index.html`. The page is noindex. Its service, industry, contact, support and portal links point to existing site routes. It contains no automatic exit popup.

Eight matching service and industry pages are included. Rebuild them after editing the homepage shell with `node scripts/qa/build-de-next.cjs`.

The logo assets are `public/de-next/logo-light.svg`, `logo-dark.svg` and `mark.svg`. The wordmark remains editable SVG text. Convert it to approved outlined lettering before external production use if exact cross-platform typography is required.

## Verification

Run `node --test scripts/qa/de-next.test.cjs`. Review the page at 390, 768 and 1440 pixels before integration. Browser rendering and accessibility review remain required.

## Integration

Reconcile the current homepage and navigation work before promoting this design to `/`. Preserve existing portal, store, support, assessment submission and legal routes. Disable the exit-intent popup on the new public homepage. Retain the existing homepage as a rollback option. No production deployment is included in this proposal.
