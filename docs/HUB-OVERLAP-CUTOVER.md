# Site and Hub overlap cutover (website)

These switches stay off until they are set. A deploy of this change does not alter live behaviour on its own.

## Public Zoho widgets

Set `VITE_RETIRE_ZOHO_PUBLIC_WIDGETS=1` at build time to:

- skip loading the Desk ASAP script on marketing pages
- use `VITE_HUB_BOOKING_URL` for the booking calendar, or `/contact` if that is unset
- hide the Assist links, or point them at `VITE_REMOTE_SUPPORT_URL` when that is set

Do not put secrets in any `VITE_*` value. Booking and remote-support URLs must be a site path or `https`. Set `VITE_HUB_BOOKING_URL` to `<Hub origin>/book/open/discovery-call` (or `/book/open/security-assessment` for that booking type).

## Zoho CRM writes

Website forms already queue leads, quote requests and solution requests to the Hub outbox. After that receipt is confirmed, set `ZOHO_CRM_WRITES=false` so the site stops the extra Zoho CRM calls. Unset keeps the current soft-fail Zoho writes.

## Shared database guard

The website and the Hub must not use the same database. On the Hub host, with that app's `DATABASE_URL` in the environment, run:

```
node scripts/database-fingerprint.mjs
```

Set the printed hash as `HUB_DATABASE_FINGERPRINT` on the website. The website then refuses to start if its own URL fingerprints to the same host and database name. The hash is host plus database name only; the URL and password are never logged. Unset, the guard does nothing. The same script and comparison belong on the Hub as `SITE_DATABASE_FINGERPRINT`.

## Transactional mail

Set `SITE_TRANSACTIONAL_MAIL_ENABLED=1` (and the matching Hub flag) to send sign-in codes, password resets and email verification through `POST /api/integrations/site/mail/transactional`. The Hub writes the subject and HTML. When this flag is on, those three messages never go to another sender: a 403, 503 or a missing secret is a failed send, not a fallback. Other messages (welcome, portal invite, ticket and lead mail, newsletters) stay on the current sender until the Hub offers templates for them.

Needs `WEBSITE_TO_HUB_SECRET` and a Hub origin (`TECHSALES_HUB_URL`). A 503 is retried with the same `messageId`; a new message gets a new id.

## Marketing opt-outs and suppression

- `SITE_SUPPRESSION_CHECK_ENABLED=1` checks the Hub before a marketing send (`scope: "marketing"`). A 503, a network error, or a missing secret is treated as "do not send".
- `SITE_HUB_UNSUBSCRIBE_LINKS=1` puts `https://<hub>/api/mail/unsubscribe/<token>` in the List-Unsubscribe header of a single-recipient marketing message. Needs `MAIL_UNSUBSCRIBE_SECRET` (the same secret the Hub uses to mint tokens) and a Hub origin.
- `SITE_OPT_OUT_IMPORT_ENABLED=1` allows `node scripts/import-hub-marketing-opt-outs.mjs entries.json` to push the local list in batches of 500. The file is `{ email, optedOutAt }[]`. Safe to run again.

## Portal CSAT, roadmap and purchase approvals

Clients for the Hub routes are in `server/integrations/hubPortalReads.ts`, signed with `PORTAL_TO_HUB_SECRET`. The portal pages stay on the local stores until `PORTAL_HUB_READS_SOURCE=hub` and the company has a Hub account id. Writes that the Hub fixture does not list were not added.

## Not in this change

Tickets, paid-order handoff, Stripe checkout, portal sign-in, and the store catalog already have their own drafts. Welcome, invite, ticket and lead mail still use the current sender. No flag is turned on here, and no environment value was set on a live host.
