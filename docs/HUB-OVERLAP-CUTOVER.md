# Site and Hub overlap cutover (website)

These switches stay off until they are set. A deploy of this change does not alter live behaviour on its own.

## Public Zoho widgets

Set `VITE_RETIRE_ZOHO_PUBLIC_WIDGETS=1` at build time to:

- skip loading the Desk ASAP script on marketing pages
- use `VITE_HUB_BOOKING_URL` for the booking calendar, or `/contact` if that is unset
- hide the Assist links, or point them at `VITE_REMOTE_SUPPORT_URL` when that is set

Do not put secrets in any `VITE_*` value. Booking and remote-support URLs must be a site path or `https`.

## Zoho CRM writes

Website forms already queue leads, quote requests and solution requests to the Hub outbox. After that receipt is confirmed, set `ZOHO_CRM_WRITES=false` so the site stops the extra Zoho CRM calls. Unset keeps the current soft-fail Zoho writes.

## Shared database guard

The website and the Hub must not use the same database. On the Hub host, with that app's `DATABASE_URL` in the environment, run:

```
node scripts/database-fingerprint.mjs
```

Set the printed hash as `HUB_DATABASE_FINGERPRINT` on the website. The website then refuses to start if its own URL fingerprints to the same host and database name. The hash is host plus database name only; the URL and password are never logged. Unset, the guard does nothing. The same script and comparison belong on the Hub as `SITE_DATABASE_FINGERPRINT`.

## Not in this change

Tickets, paid-order handoff, Stripe checkout, portal sign-in, and the store catalog already have their own drafts. Site email still uses the current sender until the Hub offers a send and unsubscribe API the site can call.
