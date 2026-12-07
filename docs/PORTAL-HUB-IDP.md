# Hub sign-in for the Client Portal

The site can use the Hub as the portal identity provider, behind `PORTAL_HUB_IDP_ENABLED` (off by default). The contract is Hub `docs/architecture/PORTAL-IDENTITY-PROVIDER.md` (PR #1908). Environment variables are listed in `docs/SECRETS-REQUIRED.md`.

This note records the import mapping and invoice request shape as confirmed with Hub Builder.

## Work-account buttons

When the flag is on, sign-in and sign-up show Continue with Microsoft, Continue with Google, and Sign in with SSO. The authorize request sends `idp_hint` as `entra`, `google`, or `oidc` respectively. Those values stay as they are; the Hub honours the hint.

## Account import (`de.portal-idp.import/v1`)

`scripts/hub-idp-import.ts` (dry run by default; `--send` only to a staging, test or local issuer, never from a production process) builds batches of at most 200 items and signs them with `WEBSITE_TO_HUB_SECRET`.

| Import field | What the site sends |
|---|---|
| `siteUserId` | `portal_users.id` |
| `email` | `email`, lower-cased |
| `fullName` | `full_name` |
| `emailVerified` | `email_verified` |
| `portalClientId` | `client_id`, or null |
| `hubAccountId` | `portal_clients.hub_account_id` as a number, **only when it is already known**. Omitted when it is missing or not numeric. `GET /invoices` needs this id plus the `invoices:read` scope, so the import must send it whenever the site has it. |
| `roles` | `client_roles` plus `role` (distinct) |
| `billingAccess` | An **explicit boolean**: whether this portal user may see invoices. Always sent. The Hub does not derive it from roles, and an omitted value is stored as false. This is not the staff `users.billing_access` field (`none` / `view` / `control`). The site sets it true for a portal administrator, a company or department IT contact (`is_company_it_contact` or `org_role`), or a user with the `billing` or `owner` client role. |
| `active` | `is_active` |
| `sessionsValidAfter` | `sessions_valid_after` as ISO-8601, **only when the site has a real cutoff**. Null or omitted means no cutoff; the Hub keeps only later timestamps, so the site does not send a null. |
| TOTP `secret` | decrypted `mfa_totp_secret`, only when TOTP is enabled |
| passkey fields | stored passkeys converted from SPKI to COSE |

A field inventory (names and types only, no values) lives with the handoff notes: `site-portal-identity-inventory.md`.

## Read-only invoices

After Hub sign-in, `GET /api/portal/hub/invoices` calls `{issuer}/invoices?hubAccountId=…` with the session access token (`invoices:read`). If the session has no Hub account id, the site returns an empty list with `code: "no_hub_account"` and does not call the Hub.
