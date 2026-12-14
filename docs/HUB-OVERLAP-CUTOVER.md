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

Set `SITE_TRANSACTIONAL_MAIL_ENABLED=1` (and the matching Hub flag) to send welcome, portal-invite, ticket-update, lead-acknowledgement, sign-in, reset, verification and newsletter mail through `POST /api/integrations/site/mail/transactional`. The Hub writes the subject and HTML. When this flag is on, those methods never go to another sender: a 403, 503 or a missing secret is a failed send, not a fallback. A 503 also covers a placeholder phone or postal address still in the Hub copy, and a newsletter whose compliance header is not configured. Failures are logged with the template, messageId and HTTP status only — never an address, URL or token.

The website does not invent newsletter content. `sendNewsletterWelcome` (the list-signup note) stays on the current sender; `notificationService.sendNewsletterMail` is the typed helper for the Hub newsletter template.

Needs `WEBSITE_TO_HUB_SECRET` and a Hub origin (`TECHSALES_HUB_URL`). A 503 is retried briefly with the same `messageId`; a new message gets a new id. Config 503s will not be fixed by retry.

Ticket updates leave `ticketNumber` out for now and link to `https://portal.digeratiexperts.com/portal/tickets/<uuid>` when the ticket id is a UUID. The solution request acknowledgement uses the lead topic `quote`. Site statuses `open` and `pending_client` map to `opened` and `waiting_on_you`. A 503 answered as `{ ok: false, code }` (for example `route_disabled` while the Hub flag is off) is logged with that code and is not retried inline.

## Marketing opt-outs and suppression

- `SITE_SUPPRESSION_CHECK_ENABLED=1` checks the Hub before a marketing send (`scope: "marketing"`). A 503, a network error, or a missing secret is treated as "do not send". A marketing response may include `unsubscribeUrls` (a URL or null per address, in input order); use a https URL when it is present.
- `SITE_UNSUBSCRIBE_LINKS_ENABLED=1` asks the Hub for one-click unsubscribe URLs (`POST /api/integrations/site/mail/unsubscribe-links`, contract `de.site.unsubscribe-links/v1`) and puts them on a single-recipient marketing message. The website never holds `MAIL_UNSUBSCRIBE_SECRET` and never mints tokens. A 503 (`unsubscribe_not_configured`) means do not send. More than one recipient with this flag on is also do-not-send. Treat tokens and URLs as PII: never log them.
- `SITE_OPT_OUT_IMPORT_ENABLED=1` allows `node scripts/import-hub-marketing-opt-outs.mjs entries.json` to push the local list in batches of 500. The file is `{ email, optedOutAt }[]`. Safe to run again. A 200 lists per-entry rejections as `rejected: [{ index, reason }]`. A 400 means the whole request was malformed. The script reports index and reason only, never an address.

## Portal CSAT, roadmap and purchase approvals

Clients for the Hub routes are in `server/integrations/hubPortalReads.ts`, signed with `PORTAL_TO_HUB_SECRET`. The portal pages stay on the local stores until `PORTAL_HUB_READS_SOURCE=hub` and the company has a Hub account id. Writes that the Hub fixture does not list were not added.

## Not in this change

Tickets, paid-order handoff, Stripe checkout, portal sign-in, and the store catalog already have their own drafts. No flag is turned on here, and no environment value was set on a live host.
