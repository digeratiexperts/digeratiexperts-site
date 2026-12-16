# Portal demo: Alamo Industries (Example)

A fictional company for showing the Client Portal. Every record is made up and
lives only in memory. No real Alamo Industries records are read or loaded.

## Start it

Run the site locally in memory mode (no `DATABASE_URL`) with the demo flag and
the dev portal sign-in turned on:

```
PORTAL_DEMO_MODE=1 ENABLE_DEV_PORTAL_BOOTSTRAP=true \
DEV_PORTAL_ADMIN_PASSWORD_HASH=<bcrypt hash of the local demo password> \
PORT=3392 npm run dev
```

The log shows `[portal-demo] Seeded Alamo Industries (Example) with example data.`
when the demo company loaded.

The demo stays off unless all of these hold:

- `PORTAL_DEMO_MODE=1` is set.
- `NODE_ENV` is not `production`. Production refuses it even with the flag.
- No `DATABASE_URL` is set, so the server runs in memory mode.

Sign in at `/portal/login` as `dana.whitfield@example.com` with the password that
matches the hash above. Sign-in is rate limited, so sign in once per session.

Without a hash, the demo user gets a random password and cannot sign in.

## What is seeded

- Company "Alamo Industries (Example)" with the IT contact Dana Whitfield and
  the employee Morgan Hale. Both use example.com addresses.
- Six example tickets (four open or in progress, two resolved).
- Two example invoices, EXAMPLE-1001 (paid) and EXAMPLE-1002 (sent). Amounts
  show "Example" because no prices are made up.
- Four services with DE names and no prices.
- Two example agreements, both fully executed, and two example orders.
- A four-item roadmap with no estimates, and one published business review.
- One loaner request from Morgan Hale waiting for Dana in Approvals.

Every portal page shows an "Example data" note at the top while signed in as
the demo company.

## Click path

1. Sign in. The dashboard opens with the "Example data" note.
2. Support Tickets: open "Example: laptop will not connect to the office
   printer" and send a reply.
3. New ticket: fill in subject, category and description, then Create ticket.
4. My requests, Request Loaner Computer: fill in the form and choose Order Now.
   The request number shows on the confirmation.
5. Approvals: "Service requests waiting for you" lists Morgan Hale's loaner
   request. Open Decide to approve or reject it.
6. How-to guides: search "password".
7. Billing and contracts: open Contracts, then Invoices. Amounts read "Example".
8. IT plan and reviews: show the roadmap, then Business Reviews.
9. My profile (Settings).
10. Get help: send a message in Portal live chat.
11. Account menu, Sign out.

## What to avoid showing

- Invoice amounts and order totals read "Example". Do not present them as
  prices.
- The invoice Pay screen says card checkout is not connected. Do not try a
  payment.
- Invoice PDF downloads and contract downloads are not available yet.
- A loaner request that Dana files herself is marked Submitted, not waiting
  for approval, because she is the approver. Use Morgan Hale's request to show
  Approvals.
- Service names use DE names. Do not mention vendors or remote-access product
  names during the demo.
- Do not turn the demo flag on in any deployed environment.

## What was merged and deployed

The portal auth screens, cookie session, Hub sign-in, shell polish and
Hub-only tickets changes were merged into main, followed by the portal demo
readiness branch. Production now runs that main from the server's own local
backup copy of the repository, which is fed from a git bundle and used as a
fallback source when the usual remote is not reachable.

The demo company only exists in local or demo mode. Production does not set
the demo flag, and demo mode refuses to load when NODE_ENV is production.
