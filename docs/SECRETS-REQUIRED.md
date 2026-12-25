# Secrets and environment variables

Every environment variable and secret this repository reads, by **name only**. No values belong in this file, in commits, PR text or chat.

- Production values live in `/home/digeratiexperts.com/shared/.env` on the VPS (loaded by the systemd unit and by `deploy/vps/deploy.sh` before the build). The template is `deploy/vps/env.production.example`.
- GitHub Actions secrets are listed separately at the end; they are set under Settings → Secrets and variables → Actions.
- **Secret** means the value grants access or signs something: store it only in the env file or a secret store. **Config** is not sensitive but still lives in the env file.
- "Where used" names up to two files; search the name for the rest.

Generated 2026-10-10 from `process.env.*`, `import.meta.env.*`, `env.*` and named-lookup reads in `server/`, `shared/`, `client/src/`, `scripts/`, `vite.config.ts` and `drizzle.config.ts`, then checked by hand. Re-run the search when adding a variable and add it here in the same PR.

## Required in production

`server/production.config.ts` refuses to start without these (`enforceProductionConfig`).

| Name | Kind | Where used | Notes |
|---|---|---|---|
| `DATABASE_URL` | secret | `server/production.config.ts`, `server/index.ts` | Postgres connection string. Only CI's smoke run may omit it, with `DE_SMOKE_ALLOW_MEMORY_ONLY=1`. |
| `JWT_SECRET` | secret | `server/production.config.ts`, `server/index.ts` | Signs portal session tokens. Placeholder values are rejected. |
| `MFA_ENCRYPTION_KEY` | secret | `server/production.config.ts`, `server/portalAuthStore.ts` | Encrypts stored portal TOTP secrets. |

## Recommended

Startup logs a warning without these; the named feature degrades.

| Name | Kind | Where used | Notes |
|---|---|---|---|
| `SESSION_SECRET` | secret | `server/production.config.ts`, `server/portalZohoAuth.ts` | OAuth state-signing fallback. |
| `TURNSTILE_SECRET_KEY` | secret | `server/production.config.ts`, `server/middleware/security.ts` | Server-side Turnstile verification. **Required in production:** without it, production fails closed and refuses portal sign-in, registration, password reset, verification resend and the public solution request (503 `TURNSTILE_UNCONFIGURED`), logged once at boot, and `deploy/vps/deploy.sh` refuses to deploy staging or production without it (or with it but no `VITE_TURNSTILE_SITE_KEY`). Development stays permissive; CI's memory-only smoke (`DE_SMOKE_ALLOW_MEMORY_ONLY=1` with no `DATABASE_URL`) is the only production-mode exception. Pair with `VITE_TURNSTILE_SITE_KEY` at build time. |
| `ZOHO_PAYMENTS_ACCOUNT_ID` | config | `server/production.config.ts`, `server/index.ts` | Online card checkout. Without it and the signing key, checkout and webhook verification are off. |
| `ZOHO_PAYMENTS_SIGNING_KEY` | secret | `server/production.config.ts`, `server/index.ts` | Zoho Payments webhook signature. |

## Zoho (CRM, Desk, OAuth, Payments, Books)

Optional per feature. Since PR #562 one token manager (`server/zoho/oauth/`) serves CRM, Desk, Books and Payments; `docs/ZOHO-OAUTH-INVENTORY.md` is the authority on which client and token each service uses and in what order the fallbacks below apply.

| Name | Kind | Where used | Notes |
|---|---|---|---|
| `ZOHO_CLIENT_ID` | config | `server/production.config.ts`, `server/zohoPayments.ts` | Zoho OAuth client (portal sign-in with Zoho, legacy shared client). |
| `ZOHO_CLIENT_SECRET` | secret | `server/production.config.ts`, `server/zohoPayments.ts` | Secret for the above. |
| `ZOHO_CLIENT_ID_API` | config | `server/portalZohoAuth.ts` | Fallback client for portal sign-in only, when `ZOHO_CLIENT_ID` is unset. Never used for API tokens since 2026-11-06 (PR #978). |
| `ZOHO_CLIENT_SECRET_API` | secret | `server/portalZohoAuth.ts` | Secret for the above. |
| `ZOHO_DESK_SOURCE_FIELD` | config | `server/zoho/zohoDesk.ts`, `shared/deskTicketSource.ts` | Optional Desk custom-field name for the ticket source. |
| `ZOHO_OAUTH_STATE_SECRET` | secret | `server/portalZohoAuth.ts` | Signs the portal Zoho OAuth state; falls back to `SESSION_SECRET`. |
| `ZOHO_OAUTH_PORTAL_REDIRECT_URI` | config | `server/portalZohoAuth.ts` | Override for the portal OAuth callback URL. |
| `ZOHO_PORTAL_OIDC_REDIRECT_URI` | config | `server/routes.ts`, `server/portalZohoAuth.ts` | Override for the portal OIDC callback URL. |
| `ZOHO_OIDC_ISSUER` | config | `server/portalZohoAuth.ts` | Override for the Zoho OIDC issuer. |
| `PORTAL_OAUTH_EMAIL_ALLOWLIST` | config | `server/portalZohoAuth.ts` | Restricts which emails may sign in to the portal with Zoho. |
| `ZOHO_CRM_WEB_BASE` | config | `server/quoteLeadCrm.ts` | CRM web base URL for record links. |
| `ZOHO_LEAD_ASSIGNMENT_RULE_ID` | config | `server/quoteLeadCrm.ts`, `server/routes.ts` | CRM lead assignment rule for website leads. |
| `ZOHO_CHECKOUT_KEY` | secret | `server/zohoService.ts` | Legacy Zoho checkout (`server/zohoService.ts`). |
| `ZOHO_VERIFICATION_KEY` | secret | `server/zohoService.ts` | Legacy Zoho checkout verification (`server/zohoService.ts`). |
| `ZOHO_BOOKS_ORGANIZATION_ID` | config | `server/services/zohoBooksTax.ts` | Books organization. |
| `ZOHO_BOOKS_TAX_CONTACT_ID` | config | `server/services/zohoBooksTax.ts`, `server/services/salesTaxReadiness.ts` | Contact used for tax estimates. |
| `ZOHO_BOOKS_SERVICE_ITEM_ID` | config | `server/services/zohoBooksTax.ts`, `server/services/salesTaxReadiness.ts` | Item used for tax estimates. |
| `ZOHO_BOOKS_TAX_ITEMS` | config | `server/services/zohoBooksTax.ts`, `shared/storeTaxCodes.ts` | JSON map of tax-code items. |
| `HUB_PAID_ORDER_HANDOFF` | config | `server/integrations/hubPaidOrderHandoff.ts` | Flag, default off: send paid Store orders to the Hub (docs/PAID-ORDER-HUB-HANDOFF.md). Signed with `WEBSITE_TO_HUB_SECRET`. |
| `ZOHO_HUB_WEBHOOK_SECRET` | secret | `server/integrations/zohoAgentsReadiness.ts` | Read through `secretEnv` for Zoho agent readiness. |
| `ZOHO_CONNECT_ENABLED` | config | `server/routes.ts`, `server/zoho/oauth/manager.ts` | Must be `true`. Zoho Connect is the only credential for CRM, Desk, Books and Payments since 2026-11-06 (PR #978); off means those integrations are `not_configured`. |
| `ZOHO_CONNECT_CLIENT_ID` | config | `server/zoho/oauth/connect.ts`, `server/zoho/oauth/manager.ts` | Zoho Connect's own "Server-based Application" client; never the portal sign-in client. Required. |
| `ZOHO_CONNECT_CLIENT_SECRET` | secret | `server/zoho/oauth/connect.ts`, `server/zoho/oauth/manager.ts` | Secret for the above. |
| `ZOHO_CONNECT_REDIRECT_URI` | config | `server/zoho/oauth/connect.ts` | Override for the Connect callback URL; derived from the site origin otherwise. |
| `ZOHO_TOKEN_ENCRYPTION_KEY` | secret | `server/zoho/oauth/db-store.ts` | Encrypts stored Zoho refresh and access tokens; falls back to `MFA_ENCRYPTION_KEY`. |
| `ZOHO_ACCOUNTS_SERVER` | config | `server/portalZohoAuth.ts`, `server/services/zohoBooksTax.ts` | Zoho accounts host for the data center (US by default). |

## Intelligence Hub / TechSales sync

Optional; DE Sync is off without them.

| Name | Kind | Where used | Notes |
|---|---|---|---|
| `TECHSALES_HUB_URL` | config | `server/integrations/deSyncRoutes.ts`, `server/integrations/techSalesClient.ts` | Hub base URL. |
| `TECHSALES_BASE_URL` | config | `server/integrations/techSalesClient.ts` | Legacy alias of the Hub URL. |
| `TECHSALES_SYNC_URL` | config | `server/routes.ts`, `server/integrations/deSyncRoutes.ts` | Hub sync endpoint. |
| `TECHSALES_SYNC_TOKEN` | secret | (none on DE-Sync) | Retired as the DE-Sync fallback; no direction accepts or signs with it. Keep until the Hub's `/api/webhooks/website-lead` is retired. |
| `WEBSITE_LEAD_WEBHOOK_SECRET` | secret | (none on DE-Sync) | Same as above: retired as the DE-Sync fallback; the Hub's website-lead route still checks it. |
| `WEBSITE_TO_HUB_SECRET` | secret | `server/integrations/deSyncAuth.ts`, `scripts/hub-idp-import.ts` | Website → Hub signing secret, including the Hub sign-in account import (`de.portal-idp.import/v1`; mapping in `docs/PORTAL-HUB-IDP.md`). |
| `PORTAL_TO_HUB_SECRET` | secret | `server/serviceRequestHubSync.ts`, `server/integrations/deSyncAuth.ts`, `server/integrations/techSalesClient.ts` | Portal → Hub signing secret. The Hub licence read (`fetchHubLicenses`) uses only this; the legacy secret is refused there. |
| `HUB_TO_WEBSITE_SECRET` | secret | `server/integrations/deSyncAuth.ts`, `server/index.ts` | Verifies Hub → website calls, including the Hub sign-in legacy password check. |
| `HUB_TO_PORTAL_SECRET` | secret | `server/integrations/deSyncAuth.ts` | Verifies Hub → portal calls. |
| `DE_SYNC_REQUIRE_SIGNED` | config | `server/integrations/deSyncAuth.ts`, `server/integrations/techSalesClient.ts` | Flag: reject unsigned inbound sync. |
| `TICKETS_SOURCE` | retired | n/a | No longer read. The Hub is the only ticket system (`server/hubTicketOutbox.ts`); tickets are signed with `PORTAL_TO_HUB_SECRET` only, and a miss is queued and sent again. |
| `HUB_TICKETS_TIMEOUT_MS` | config | `server/integrations/hubTicketClient.ts` | Per-call timeout for the Hub ticket API (default 8000). |
| `PORTAL_HUB_IDP_ENABLED` | config | `server/hubIdp/config.ts`, `server/index.ts` | Flag: Hub sign-in for the Client Portal. Off unless `1` and the issuer and client secret are set. |
| `PORTAL_IDP_ISSUER` | config | `server/hubIdp/config.ts` | Hub identity-provider issuer URL (https). Also the base for `GET /invoices?hubAccountId=…` (needs the `invoices:read` scope) and the account import. See `docs/PORTAL-HUB-IDP.md`. |
| `HUB_OIDC_CLIENT_ID` | config | `server/hubIdp/config.ts` | OIDC client id registered on the Hub (default `de-site`). |
| `HUB_OIDC_CLIENT_SECRET` | secret | `server/hubIdp/config.ts`, `server/hubIdp/oidc.ts` | `client_secret_basic` secret for `de-site`; server only. Also keys the signed sign-in transaction cookie. |
| `PORTAL_HUB_IDP_SITE_URL` | config | `server/hubIdp/config.ts` | Portal origin for the callback and post-logout URLs (default `PORTAL_BASE_URL`). |
| `PORTAL_HUB_IDP_PROVIDERS` | config | `server/hubIdp/config.ts` | Work-account buttons to show: `microsoft,google,sso` (default all three). Keep in step with the Hub's configured upstreams. Authorize sends `idp_hint` as `entra`, `google`, or `oidc`. |
| `PORTAL_GOOGLE_SSO_ENABLED` | config | `server/portalSocialAuth.ts` | Flag: "Continue with Google" on `/portal/login`, straight to Google. Off unless `1` and `GOOGLE_OAUTH_CLIENT_ID`, `GOOGLE_OAUTH_CLIENT_SECRET` and `GOOGLE_PORTAL_OIDC_REDIRECT_URI` (`https://portal.digeratiexperts.com/api/portal/auth/google/callback`) are set. Signs in existing, active portal accounts only. |
| `PORTAL_MICROSOFT_SSO_ENABLED` | config | `server/portalSocialAuth.ts` | Flag: "Continue with Microsoft" on `/portal/login`, straight to Microsoft. Off unless `1` and `MICROSOFT_OAUTH_CLIENT_ID`, `MICROSOFT_OAUTH_CLIENT_SECRET` and `MICROSOFT_PORTAL_OIDC_REDIRECT_URI` (`https://portal.digeratiexperts.com/api/portal/auth/microsoft/callback`) are set. `MICROSOFT_OAUTH_TENANT_ID` picks the tenant (`common`, `organizations`, or one tenant id). Signs in existing, active portal accounts only. |
| `PORTAL_ZOHO_SSO_ENABLED` | config | `server/portalZohoAuth.ts` | Flag: "Continue with Zoho" on `/portal/login`. Off unless `1` and the Zoho client id and secret are set. |
| `PORTAL_CSRF_TRUSTED_ORIGINS` | config | `server/portalCsrfGuard.ts` | Optional extra origins allowed to send cookie-authenticated writes. |
| `TICKET_RECONCILIATION_SPOOL_DIR` | config | `server/publicSolutionSpool.ts` | Where tickets that missed the Hub are noted (default `<site>/shared/spool/ticket-reconciliation`). |
| `LICENSE_BOARD_SOURCE` | config | `server/licenseBoardHubSource.ts` | Where the licence board reads company seats: `portal` (default, unset), `shadow` (portal page, Hub differences logged), `hub` (Hub seats, portal fallback per company). Needs `portal_clients.hub_account_id`. |

## Portal integrations

Optional; each portal page shows "not connected" without its provider.

| Name | Kind | Where used | Notes |
|---|---|---|---|
| `JUMPCLOUD_API_KEY` | secret | `server/lifecycleOrchestrator.ts`, `server/integrations/jumpcloud.ts` | Identity lifecycle (`/portal/admin/lifecycle`). |
| `MS_GRAPH_CLIENT_ID` | config | `server/integrations/msGraph.ts` | License Patch Bay → Microsoft 365 licence push (Commercial and GCC). Multi-tenant app consented in each client tenant. |
| `MS_GRAPH_CERT_PATH` or `MS_GRAPH_CERT` | config | `server/integrations/msGraph.ts` | Certificate (public part) for Graph sign-in, as a file path or the PEM. Preferred over the secret; steps in `docs/runbooks/msgraph-certificate-auth.md`. |
| `MS_GRAPH_CERT_PRIVATE_KEY_PATH` or `MS_GRAPH_CERT_PRIVATE_KEY` | secret | `server/integrations/msGraph.ts` | The certificate's RSA private key, as a file path (mode 600) or the PEM. |
| `MS_GRAPH_CLIENT_SECRET` | secret | `server/integrations/msGraph.ts` | Fallback only, while no certificate is set; `/api/health` warns. Delete once the certificate works. |
| `MS_GRAPH_GOV_CLIENT_ID`, `MS_GRAPH_GOV_CERT_PATH` / `MS_GRAPH_GOV_CERT`, `MS_GRAPH_GOV_CERT_PRIVATE_KEY_PATH` / `MS_GRAPH_GOV_CERT_PRIVATE_KEY`, `MS_GRAPH_GOV_CLIENT_SECRET` | secret | `server/integrations/msGraph.ts` | Same four settings for GCC High tenants (app in Azure Government). |
| `GOOGLE_LICENSING_SERVICE_ACCOUNT` | secret | `server/integrations/googleLicensing.ts` | License Patch Bay → Google Workspace licence push. Service account JSON with domain-wide delegation per client. |
| `JUMPCLOUD_ORG_ID` | config | `server/integrations/jumpcloud.ts`, `client/src/pages/portal/AdminLifecycle.tsx` | JumpCloud organization. |
| `JUMPCLOUD_API_BASE` | config | `server/integrations/jumpcloud.ts` | API base override. |
| `BLACKPOINT_API_KEY` | secret | `server/lifecycleOrchestrator.ts`, `server/integrations/blackpoint.ts` | Blackpoint (also accepts `BLACKPOINT_API_TOKEN`). |
| `BLACKPOINT_API_TOKEN` | secret | `server/integrations/blackpoint.ts`, `client/src/pages/portal/AdminLifecycle.tsx` | Alias of the above. |
| `BLACKPOINT_API_BASE` | config | `server/integrations/blackpoint.ts` | API base override. |
| `BLACKPOINT_BASE_URL` | config | `server/integrations/blackpoint.ts` | Alias of the above. |
| `BLACKPOINT_INSTALLER_URL` | config | `server/integrations/blackpoint.ts`, `client/src/pages/portal/AdminLifecycle.tsx` | Agent installer link shown to admins. |
| `PORTAL_VPN_PROVIDER` | config | `server/portalDataSources.ts`, `server/integrations/vpn/index.ts` | `tailscale`, `twingate` or `timus`. |
| `PORTAL_VPN_CLIENT_MAP` | config | `server/portalDataSources.ts`, `server/integrations/vpn/index.ts` | JSON map of portal clients to VPN tenants. |
| `PORTAL_VPN_TAILSCALE_OAUTH_CLIENT_ID` | config | `server/portalDataSources.ts`, `server/integrations/vpn/tailscale.ts` | Tailscale OAuth client. |
| `PORTAL_VPN_TAILSCALE_OAUTH_CLIENT_SECRET` | secret | `server/portalDataSources.ts`, `server/integrations/vpn/tailscale.ts` | Secret for the above. |
| `PORTAL_VPN_TAILSCALE_API_KEY` | secret | `server/portalDataSources.ts`, `server/integrations/vpn/tailscale.ts` | Tailscale API key (alternative to OAuth). |
| `PORTAL_VPN_TAILSCALE_TAILNET` | config | `server/portalDataSources.ts`, `server/integrations/vpn/tailscale.ts` | Tailnet name. |
| `PORTAL_VPN_TWINGATE_NETWORK` | config | `server/portalDataSources.ts`, `server/integrations/vpn/twingate.ts` | Twingate network. |
| `PORTAL_VPN_TWINGATE_API_KEY` | secret | `server/portalDataSources.ts`, `server/integrations/vpn/twingate.ts` | Twingate admin API token. |
| `PORTAL_VPN_TIMUS_API_KEY` | secret | `server/portalDataSources.ts`, `server/integrations/vpn/timus.ts` | Timus credential (waiting on Timus API docs). |
| `PORTAL_VPN_TIMUS_BASE_URL` | config | `server/portalDataSources.ts`, `server/integrations/vpn/timus.ts` | Timus API base. |
| `PORTAL_PHONE_PROVIDER` | config | `server/portalDataSources.ts`, `server/integrations/phone/index.ts` | Phone provider (Cytracom). |
| `PORTAL_PHONE_CLIENT_MAP` | config | `server/integrations/phone/index.ts`, `server/integrations/phone/routes.ts` | JSON map of portal clients to phone tenants. |
| `PORTAL_PHONE_CYTRACOM_TOKEN_<CLIENT>` | secret | — | One Cytracom token per client; the suffix is the client key from the map (`server/integrations/phone/index.ts`). |
| `PORTAL_SHIPPING_PROVIDER` | config | `server/portalDataSources.ts`, `server/integrations/shipping/carriers/index.ts` | `shipstation`, `easypost` or `shippo`. |
| `PORTAL_SHIPPING_CLIENT_MAP` | config | `server/integrations/shipping/index.ts`, `server/integrations/shipping/easypost.ts` | JSON map of portal clients to shipping accounts. |
| `PORTAL_SHIPPING_SHIPSTATION_API_KEY` | secret | `server/portalDataSources.ts`, `server/integrations/shipping/shipstation.ts` | ShipStation key. |
| `PORTAL_SHIPPING_SHIPSTATION_API_SECRET` | secret | `server/portalDataSources.ts`, `server/integrations/shipping/shipstation.ts` | ShipStation secret. |
| `PORTAL_SHIPPING_EASYPOST_API_KEY` | secret | `server/portalDataSources.ts`, `server/integrations/shipping/easypost.ts` | EasyPost key. |
| `PORTAL_SHIPPING_SHIPPO_API_TOKEN` | secret | `server/portalDataSources.ts`, `server/integrations/shipping/shippo.ts` | Shippo token. |
| `PORTAL_CARRIER_TRACKING` | config | `server/portalDataSources.ts`, `server/integrations/shipping/carriers/index.ts` | Flag: direct carrier tracking. |
| `PORTAL_CARRIER_UPS_CLIENT_ID` | config | `server/portalDataSources.ts`, `server/integrations/shipping/carriers/ups.ts` | UPS OAuth client. |
| `PORTAL_CARRIER_UPS_CLIENT_SECRET` | secret | `server/portalDataSources.ts`, `server/integrations/shipping/carriers/ups.ts` | Secret for the above. |
| `PORTAL_CARRIER_UPS_ENV` | config | `server/integrations/shipping/carriers/ups.ts` | UPS sandbox/production. |
| `PORTAL_CARRIER_FEDEX_CLIENT_ID` | config | `server/portalDataSources.ts`, `server/integrations/shipping/carriers/fedex.ts` | FedEx OAuth client. |
| `PORTAL_CARRIER_FEDEX_CLIENT_SECRET` | secret | `server/portalDataSources.ts`, `server/integrations/shipping/carriers/fedex.ts` | Secret for the above. |
| `PORTAL_CARRIER_FEDEX_ENV` | config | `server/integrations/shipping/carriers/fedex.ts` | FedEx sandbox/production. |
| `PORTAL_CARRIER_USPS_CLIENT_ID` | config | `server/portalDataSources.ts`, `server/integrations/shipping/carriers/usps.ts` | USPS OAuth client. |
| `PORTAL_CARRIER_USPS_CLIENT_SECRET` | secret | `server/portalDataSources.ts`, `server/integrations/shipping/carriers/usps.ts` | Secret for the above. |
| `PORTAL_CARRIER_USPS_ENV` | config | `server/integrations/shipping/carriers/usps.ts` | USPS sandbox/production. |
| `DE_AGENT_RELEASE_MANIFEST` | config | `server/agentRelease.ts` | Path to the signed release envelope from the Hub's `de-release manifest` (the same file the Hub reads from `ENDPOINT_AGENT_RELEASE_MANIFEST`). Without it the Desktop agent page says no release is published. |
| `DE_AGENT_RELEASE_KEYS` | config | `server/agentRelease.ts` | Release public key(s), `kid=base64url` as printed by `de-release keygen`. Public half only; a release that doesn't verify against one is never offered. |
| `VAULT_ENCRYPTION_KEY` | secret | `server/portalClientVault.ts`, `client/src/pages/portal/AdminClientWorkspace.tsx` | Client file vault encryption (32+ characters). Vault stores nothing without it. |
| `VAULT_STORAGE_DIR` | config | `server/portalClientVault.ts` | Vault storage path. |
| `PORTAL_DESK_TICKET_SYNC_MS` | retired | n/a | No longer read: the portal no longer reads Zoho Desk tickets. |

## Other services

Optional per feature.

| Name | Kind | Where used | Notes |
|---|---|---|---|
| `OPENAI_API_KEY` | secret | `server/production.config.ts`, `server/index.ts` | DE Desk chat, MSP advisor, TTS. Also read as `OPENAI_API`. |
| `OPENAI_API` | secret | `server/index.ts`, `server/publicSupportChat.ts` | Legacy alias of the above. |
| `OPENAI_BASE_URL` | config | `server/production.config.ts` | API base override. |
| `AI_INTEGRATIONS_OPENAI_API_KEY` | secret | `server/production.config.ts`, `server/index.ts` | Replit-era alias; takes precedence when set. |
| `AI_INTEGRATIONS_OPENAI_BASE_URL` | config | `server/production.config.ts`, `server/index.ts` | Replit-era alias. |
| `ENABLE_OPENAI` | config | `server/production.config.ts` | Kill switch (`false` turns it off). |
| `ENABLE_OPENAI_INTEGRATION` | config | `server/services/openai-config.ts`, `server/routes.ts` | OpenAI integration on/off for the admin toggle (`server/services/openai-config.ts`). |
| `MSP_ADVISOR_MODEL` | config | `server/services/msp-advisor/advisor.ts`, `server/services/msp-advisor/portal-assist.ts` | Model id for the MSP advisor. |
| `STRIPE_SECRET_KEY` | secret | `server/payments/stripeApi.ts` | Stripe secret key for the store checkout. Test keys only (`sk_test_`/`rk_test_`); a live key is refused. Pasted by the owner, never committed. |
| `STRIPE_WEBHOOK_SECRET` | secret | `server/storeStripeCheckout.ts` | Signing secret (`whsec_`) for `POST /api/webhooks/stripe`. |
| `STORE_STRIPE_CHECKOUT` | config | `server/storeStripeCheckout.ts` | Flag, default off: open `/store/pay` checkout through Stripe (docs/STORE-STRIPE-CHECKOUT.md). The CA/NY/MA/HI blocklist is always on in code, so this flag alone decides whether checkout is open. |
| `DE_STORE_STATE_BLOCKLIST_ENABLED` | config | none | Retired. The CA/NY/MA/HI blocklist is always on in code (#1084) and this setting is no longer read. |
| `DE_STORE_STATE_BLOCKLIST` | config | none | Retired. The blocked states (CA, NY, MA, HI) are fixed in code and this setting is no longer read. |
| `STRIPE_SHIPPING_TAX_CODE` | config | `shared/stripeTaxCodes.ts` | Stripe tax code (`txcd_` + 8 digits) for the store shipping charge. Proposed, pending: `txcd_92010001`. Unset keeps hardware quote-only when `STORE_TAX_SOURCE` is Stripe Tax (the default). |
| `STRIPE_FEE_TAX_CODE` | config | `shared/stripeTaxCodes.ts` | Stripe tax code for the state delivery and recycling fee lines the Hub quotes (proposed/pending, not final). Unset keeps hardware quote-only when `STORE_TAX_SOURCE` is Stripe Tax. |
| `STORE_TAX_SOURCE` | config | `server/integrations/hubTaxQuote.ts` | `stripe` (default) uses Stripe Tax. `hub` uses the Hub tax quote (SST taxability matrix and state DOR guidance). Leave `stripe` until the Hub tax-quote service is on. |
| `STORE_CATALOG_MAX_AGE_MINUTES` | config | `server/storeHubCatalog.ts` | Oldest saved Hub catalog (minutes) online payment will use when the Hub is unreachable. Default 360. |
| `STORE_ACH_RECOMMENDED_FROM_CENTS` | config | `server/storeStripeCheckout.ts` | Order total (cents) from which bank payment is recommended. Default 100000. |
| `STORE_RECEIPT_EMAIL` | config | `server/services/orderFulfillment.ts` | Set to `hub` when the Hub's `SITE_ORDER_EMAILS_ENABLED` goes on; the site then sends none. Default `site`. |
| `VITE_STORE_PAY` | config (build) | `client/src/lib/storePay.ts` | Shows `/store/pay`. Off by default. |
| `STRIPE_LIVE_API_KEY` | secret | `server/production.config.ts` | Alias of the above. |
| `STRIPE_WEBHOOK_SECRET` | secret | `server/production.config.ts` | Stripe webhook signature. |
| `ENABLE_STRIPE` | config | `server/production.config.ts` | Kill switch. |
| `ENABLE_ZOHO` | config | `server/production.config.ts` | Kill switch. |
| `ZOHO_CRM_WRITES` | config | `server/zohoCrmWrites.ts` | Set to `false` to stop website forms writing to Zoho CRM after the Hub outbox receipt is confirmed. Unset keeps the current soft-fail Zoho calls. |
| `HUB_DATABASE_FINGERPRINT` | config | `server/peerDatabaseGuard.ts` | SHA-256 of the Hub database host and name from `node scripts/database-fingerprint.mjs`. When set, the website refuses to start if its own database fingerprints the same. Unset, the guard does nothing. Never log the DSN. |
| `ZEPTOMAIL_API_TOKEN` | secret | `server/services/notificationService.ts`, `server/routes.ts` | Transactional email. Without it notifications only log. |
| `ADMIN_EMAIL` | config | `server/hubTicketOutbox.ts`, `server/services/notificationService.ts` | Recipient of admin notifications. |
| `SALES_LEAD_EMAIL` | config | `server/services/notificationService.ts` | Recipient of lead notifications. |
| `DESK_FALLBACK_EMAIL` | retired | n/a | No longer read: tickets are never emailed into Zoho Desk. |
| `GOOGLE_PLACES_API_KEY` | secret | `server/googleReviews.ts` | Google reviews. Aliases: `GOOGLE_MAPS_API_KEY`, `GBP_API_KEY`, `PLACES_API_KEY`. |
| `GOOGLE_MAPS_API_KEY` | secret | `server/googleReviews.ts` | Alias. |
| `GBP_API_KEY` | secret | `server/googleReviews.ts` | Alias. |
| `PLACES_API_KEY` | secret | `server/googleReviews.ts` | Alias. |
| `GOOGLE_PLACE_ID` | config | `server/googleReviews.ts`, `client/src/data/reviewsCatalog.ts` | Place for reviews. Aliases: `GBP_PLACE_ID`, `PLACES_PLACE_ID`. |
| `GBP_PLACE_ID` | config | `server/googleReviews.ts` | Alias. |
| `PLACES_PLACE_ID` | config | `server/googleReviews.ts` | Alias. |
| `GOOGLE_MAPS_CID` | config | `server/googleReviews.ts` | Maps listing id for review links. |
| `YELP_API_KEY` | secret | `server/yelpReviews.ts` | Yelp reviews (also `YELP_FUSION_API_KEY`). |
| `YELP_FUSION_API_KEY` | secret | `server/yelpReviews.ts` | Alias. |
| `YELP_BUSINESS_ID` | config | `server/yelpReviews.ts` | Yelp listing. |
| `NVD_API_KEY` | secret | `server/services/threat-intel/sources.ts` | Higher NVD rate limit for the threat feed. |
| `AZ_TPT_RATE_TABLE_JSON` | config | `server/services/salesTax.ts` | Arizona TPT rate table override. |
| `MESHY_API_KEY` | secret | `client/src/data/productImages.ts`, `scripts/generate-meshy-store-icons.mjs` | Store icon generation script only. |
| `PRIVATE_OBJECT_DIR` | config | `server/replit_integrations/object_storage/objectStorage.ts`, `server/portalClientVault.ts` | Object storage (Replit-era) private dir. |
| `PUBLIC_OBJECT_SEARCH_PATHS` | config | `server/replit_integrations/object_storage/objectStorage.ts` | Object storage public paths. |

## Runtime settings (not secrets)

Safe defaults; set only to override.

| Name | Kind | Where used | Notes |
|---|---|---|---|
| `NODE_ENV` | config | `server/publicSolutionSpool.ts`, `server/warehouseRoutes.ts` | `production` turns on the startup gate. |
| `PORT` | config | `server/production.config.ts`, `server/index.ts` | Default 3300. |
| `MAIN_DOMAIN` | config | `server/production.config.ts` | Default `digeratiexperts.com`. |
| `PORTAL_DOMAIN` | config | `server/production.config.ts` | Default `portal.digeratiexperts.com`. |
| `APP_URL` | config | `server/services/notificationService.ts`, `server/portalUserInvite.ts` | Public base URL for links in email. |
| `PUBLIC_SITE_URL` | config | `server/zohoConnectRoutes.ts` | Public origin for the Zoho Connect callback; falls back to `https://$MAIN_DOMAIN`. |
| `ALLOWED_ORIGINS` | config | `server/production.config.ts` | Extra CORS origins, comma-separated. |
| `WEBAUTHN_RP_ID` | config | `server/portalPasskeys.ts` | Passkey relying-party id; defaults to the registrable domain. |
| `PORTAL_BREAK_GLASS_ALERT_EMAIL` | config | `server/portalAccess.ts`, `server/routes.ts` | Where break-glass login and audit-failure alerts go. **No default**: unset logs a warning and sends nothing (lane-a-update-3.md §2). Waiting on Joe for the real inbox. |
| `PORTAL_BREAK_GLASS_REQUIRE_STRONG_MFA` | config | `server/routes.ts` | Default off. `1` = the break-glass account (`role=admin`) may only sign in with an enrolled passkey / hardware key. Waiting on Joe (docs/lanes/lane-a-roles-nav.md). |
| `JWT_EXPIRY` | config | `server/production.config.ts` | Default `24h`. |
| `BCRYPT_ROUNDS` | config | `server/production.config.ts` | Default 12. |
| `RATE_LIMIT_WINDOW` | config | `server/production.config.ts` | Default 15 minutes. |
| `RATE_LIMIT_MAX` | config | `server/production.config.ts` | Default 100. |
| `DB_MAX_CONNECTIONS` | config | `server/production.config.ts` | Default 10. |
| `DB_IDLE_TIMEOUT` | config | `server/production.config.ts` | Default 30000 ms. |
| `DB_CONNECTION_TIMEOUT` | config | `server/production.config.ts` | Default 5000 ms. |
| `DE_PRODUCTION_DB_MARKERS` | config | `server/index.ts` | Hostnames that mark a production database. |
| `DE_STAGING_REVIEW` | config | `server/stagingReviewGuard.ts` | Staging review mode: locks outbound mutations. |
| `TURNSTILE_ENFORCE` | config | `server/middleware/security.ts` | `1` makes Turnstile fail closed when `TURNSTILE_SECRET_KEY` is missing in any environment, including development and the CI smoke. Production already fails closed without it. |
| `PDF_CHROMIUM_PATH` | config | `server/pdf/renderHtmlToPdf.ts` | Chromium for PDF rendering. |
| `PDF_MAX_CONCURRENT_RENDERS` | config | `server/pdf/renderHtmlToPdf.ts` | PDF render concurrency. |
| `PYTHON` | config | `server/pdf/renderHtmlToPdf.ts` | Python for the PDF pipeline (also `PYTHON_BIN`). |
| `PYTHON_BIN` | config | `server/pdf/renderHtmlToPdf.ts` | Alias. |
| `SOLUTION_SPOOL_DIR` | config | `server/publicSolutionSpool.ts` | Solution-request spool. |
| `QUOTE_SPOOL_DIR` | config | `server/publicSolutionSpool.ts` | Quote spool. |
| `DESK_TICKET_SPOOL_DIR` | config | `server/publicSolutionSpool.ts` | Old Desk failover folder; anything left in it is moved to the Hub queue. |
| `HUB_TICKET_SPOOL_DIR` | config | `server/publicSolutionSpool.ts` | Tickets waiting for the Hub ticket API. |
| `THREAT_FEED_PATH` | config | `server/services/threat-intel/ingest.ts` | Threat feed file. |
| `THREAT_FEED_STARTUP_DELAY_MS` | config | `server/services/threat-intel/ingest.ts` | Delay before the first feed refresh. |
| `AUTORENEW_CONTRACT_ENABLED` | config | `server/config/autoRenewContract.ts`, `server/autoRenewRoutes.ts` | Default off. `true`/`1`/`yes`/`on` enables the site side of the Hub auto-renew subscription contract (store consent checkout, confirmation terms, portal list and one-click cancel). Disabled by default behind AUTORENEW_CONTRACT_ENABLED. |
| `ENABLE_DEV_PORTAL_BOOTSTRAP` | config | `server/portalAuthStore.ts` | Development only: seed a portal admin. Never set in production. |
| `DEV_PORTAL_ADMIN_PASSWORD_HASH` | secret | `server/portalAuthStore.ts` | Development only: the seeded admin's hash. |
| `DE_SMOKE_ALLOW_MEMORY_ONLY` | config | `server/healthProbe.ts`, `server/production.config.ts`, `server/middleware/security.ts` | CI smoke only: allow no `DATABASE_URL`. With no `DATABASE_URL` it also skips Turnstile when no secret is set; with a database it does not. |
| `REPLIT_SERVER_PORT` | config | `server/index.ts` | Replit-era; unused on the VPS. |
| `REPL_ID` | config | `vite.config.ts` | Replit-era; unused on the VPS. |
| `REPL_OWNER` | config | `server/index.ts`, `server/vite.ts` | Replit-era; unused on the VPS. |
| `REPL_SLUG` | config | `server/index.ts`, `server/vite.ts` | Replit-era; unused on the VPS. |

## Build time (baked into the public bundle)

`VITE_*` values ship to every browser. Never put a secret in one; `deploy.sh` refuses a bundle containing the Turnstile secret.

| Name | Kind | Where used | Notes |
|---|---|---|---|
| `VITE_TURNSTILE_SITE_KEY` | config | `client/src/components/TurnstileWidget.tsx` | Turnstile widget site key (public by design). |
| `VITE_RETIRE_ZOHO_PUBLIC_WIDGETS` | config | `client/src/lib/publicZohoWidgets.ts` | Set to `1` at build time to stop loading the public Desk ASAP script, switch booking off the Zoho calendar, and hide Assist links. |
| `VITE_HUB_BOOKING_URL` | config | `client/src/lib/publicZohoWidgets.ts` | Public booking URL used when the widgets are retired. Site path or `https` only. Unset falls back to `/contact`. |
| `VITE_REMOTE_SUPPORT_URL` | config | `client/src/lib/publicZohoWidgets.ts` | Public remote-support URL used when the widgets are retired. Site path or `https` only. Unset hides the Assist links. |
| `VITE_CLARITY_ID` | config | `client/src/lib/analytics.ts` | Microsoft Clarity. |
| `VITE_META_PIXEL_ID` | config | `client/src/lib/analytics.ts` | Meta pixel. |
| `VITE_BING_UET_TAG_ID` | config | `client/src/lib/analytics.ts` | Bing UET. |
| `VITE_LINKEDIN_PARTNER_ID` | config | `client/src/lib/analytics.ts` | LinkedIn Insight. |
| `VITE_GOOGLE_SITE_VERIFICATION` | config | `client/src/lib/analytics.ts` | Search Console verification. |
| `VITE_BING_SITE_VERIFICATION` | config | `client/src/lib/analytics.ts` | Bing verification. |
| `VITE_DE_STAGING_REVIEW` | config | `client/src/components/StagingReviewBadge.tsx` | Staging banner. |
| `VITE_DE_REVIEW_LABEL` | config | `client/src/components/StagingReviewBadge.tsx` | Staging banner label. |
| `VITE_DE_REVIEW_SHA` | config | `client/src/components/StagingReviewBadge.tsx` | Staging banner commit. |
| `VITE_CACHE_DIR` | config | `vite.config.ts` | Vite cache location. |

## GitHub Actions secrets

| Name | Where used | Required? |
|---|---|---|
| `CLOUDFLARE_API_TOKEN` | `ci.yml` → Purge Cloudflare cache | Optional. Zone → Cache Purge → Purge, digeratiexperts.com only. Without it the purge warns and skips. |
| `CLOUDFLARE_ZONE_ID` | `ci.yml` → Purge Cloudflare cache | Optional, with the token. |
| `PORTAL_QA_EMAIL` | `portal-prod-check.yml` | Optional. Test client login; without it (and without the token) the check skips green. |
| `PORTAL_QA_PASSWORD` | `portal-prod-check.yml` | Optional, with the email. |
| `PORTAL_QA_TOKEN` | `portal-prod-check.yml` | Optional fallback: a `portalAuth` cookie value when Turnstile blocks the automated login. |

No workflow needs any other secret. `GITHUB_TOKEN` is provided by Actions.

## Local tooling and test scripts only

Read by QA, smoke and capture scripts or the test runner, never by the production server: `A11Y_BASE`, `A11Y_FAIL_ON`, `A11Y_OUT`, `AXE_PATH`, `BASE_URL`, `CHROME`, `CHROME_PATH`, `DE_CHROME_PATH`, `DE_FFMPEG_PATH`, `DE_CLAIM_CHECK_VERBOSE`, `DESK_BASE`, `DESK_OUT`, `DOOR2_BASE`, `DOOR2_OUT`, `DOOR2_SUBMIT`, `PLAYWRIGHT_CHROMIUM`, `PLAYWRIGHT_CHROMIUM_PATH`, `PORTAL_QA_BASE`, `QUIZ_BASE`, `PROD`, `VITEST`. `PORTAL_QA_EMAIL`, `PORTAL_QA_PASSWORD` and `PORTAL_QA_TOKEN` are also read by `scripts/qa/portal-prod-check.mjs` when run by hand.

## Listed in the env template but not read by any code

`CORO_CLIENT_ID`, `CORO_CLIENT_SECRET`, `WEBSITE_BASE_URL` and `PORTAL_BASE_URL` appear in `deploy/vps/env.production.example` but nothing in the repository reads them. They are harmless; DE can keep them for a planned integration or drop them from the template.

## Retired: no longer read

Removed from the code on 2026-11-06 (PR #978, Zoho Connect is the only Zoho API credential). Delete them from `/home/digeratiexperts.com/shared/.env` once `GET /api/zoho/connection` shows crm, desk, books and payments `connected` with source `unified`, then restore the file's owner and mode (`diger7051:diger7051`, `600`).

`ZOHO_REFRESH_TOKEN`, `ZOHO_DESK_REFRESH_TOKEN`, `ZOHO_DESK_CLIENT_ID`, `ZOHO_DESK_CLIENT_SECRET`, `ZOHO_FORM_OAUTH`, `ZOHO_PAYMENTS_REFRESH_TOKEN`, `ZOHO_PAYMENTS_CLIENT_ID`, `ZOHO_PAYMENTS_CLIENT_SECRET`, `ZOHO_BOOKS_REFRESH_TOKEN`, `ZOHO_BOOKS_CLIENT_ID`, `ZOHO_BOOKS_CLIENT_SECRET`.

Revoke the matching Self Client refresh tokens in the Zoho API Console at the same time, so the old clients hold no live tokens.
