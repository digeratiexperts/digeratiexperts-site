# DE system integration

**Systems:** Replit-Site (website + Client Portal, `:3300`) and Intelligence-Hub / TechSales (`techsales.digerati-experts.com`, `:3100`).  
**Not used:** legacy `digeratiexperts/TechSales`.  
**Do not rotate** live `TECHSALES_SYNC_TOKEN` / `WEBSITE_LEAD_WEBHOOK_SECRET` in this change.

## Ownership

| System | Owns |
|--------|------|
| TechSales (Hub) | Canonical account, deals, catalog, pricing, quotes, agreements, signatures, handoff, entitlements, commercial onboarding, **client organization structure and representation** (sites, departments, representatives and backups, delegation, approval authority — see `docs/PORTAL-REPRESENTATION-CONTRACT.md`) |
| Client Portal | Users, roles, Portal departments, Portal request approvals (leaders in `shared/orgDirectory.ts`), support interactions, pending commands, UI/session, group-level requests filed by Hub-defined representatives |
| Website | Anonymous session, attribution, public forms, pre-client cart |

Once an object is an account, deal, quote, agreement, client, or managed order, **canonical ID = Hub `accounts.id`**.

## Integration matrix (as of this document)

| Direction | Object | Endpoint | Auth | SoR | Status | Retry | Dedupe | Identity |
|-----------|--------|----------|------|-----|--------|-------|--------|----------|
| Website → TechSales | Leads / contact / newsletter / assessment / quote wizard | `POST TECHSALES_SYNC_URL` (`/api/webhooks/website-lead`) and `POST /api/integrations/v1/website/*` | Legacy Bearer + `x-de-sync-token`; HMAC when scoped secrets set | Hub SDR + account | LIVE (legacy) / PARTIAL (durable outbox) | Outbox exponential | Email + `eventId` | email, then `canonicalAccountId` |
| Portal → TechSales | Documents / orders (read) | `GET /api/webhooks/portal/company-documents` `company-orders` | Same legacy secret; `PORTAL_TO_HUB_SECRET` preferred | Hub | READ ONLY / LIVE | none on pull | n/a | `accountId` if mapped, else one-time `companyName` |
| Portal → TechSales | Representation (read): the groups each Portal user represents | `GET /api/webhooks/portal/representation?accountId=` | HMAC `PORTAL_TO_HUB_SECRET`, signature covers the query; canonical `accountId` required | Hub | BUILT (not released) | 60 s cache; fail closed on error | n/a | `hubAccountId` → Portal user id, else email |
| Portal → TechSales | Commands (profile, quote response, approvals, onboarding) | `POST /api/integrations/v1/portal/commands` | HMAC + scoped secret | Hub applies | PARTIAL | Outbox | `eventId` | `canonicalAccountId` |
| TechSales → Portal/Website | Commercial events | `POST {WEBSITE_BASE_URL}/api/integrations/v1/hub/events` | HMAC `HUB_TO_WEBSITE_SECRET` / `HUB_TO_PORTAL_SECRET` | Hub | PARTIAL | Outbox | inbox `eventId` UNIQUE | `canonicalAccountId` |
| TechSales → Website | Public catalog snapshot | `GET /api/integrations/v1/public-catalog` | HMAC or legacy | Hub catalog | PARTIAL | last-known-good cache | snapshot version | n/a |
| Website ↔ Portal | Auth, cart, entitlements | Same Express app | Portal JWT | Portal users / website session | LIVE | n/a | portal user id | `portalClients.id` + `hubAccountId` |
| Zoho → TechSales | Deal stage | `POST /api/webhooks/zoho/deal-stage` | `ZOHO_HUB_WEBHOOK_SECRET` | Hub (conflicts recorded) | LIVE | Hub Zoho rules | `deals.zoho_id` | Zoho deal/account ids |
| TechSales → Zoho | Deal push | none | — | Hub | MISSING / LEGACY outbound | — | — | — |
| DE Tech Tool → TechSales | Device record, warranty, boot-rescue handoff, email migration record (`device.observed`, `device.warranty`, `device.rescue_handoff`, `email_migration.recorded`) | `POST /api/integrations/v1/techconsole/events` | HMAC: `TECHCONSOLE_TO_HUB_SECRET` on the Hub = `DE_HUB_SIGNING_SECRET` on the technician PC (runtime only) | Hub | BUILT | Saved for manual upload on failure | `eventId` | `canonicalAccountId` (the client's Hub account number) |
| DE Tech Tool ↔ TechSales | Licence activation, revocation list | `POST /api/techtool/license/device-code`, `POST /api/techtool/license/token`, `GET /api/techtool/license/jwks`, `GET /api/techtool/license/revocations` | Device code approved in the Hub by technical / owner_admin; RS256 token, key held by the Hub (`TECHTOOL_LICENSE_SIGNING_KEY`) | Hub | BUILT | Poll; last saved revocation list kept offline | token `jti` | Tool profile id on the Hub account |
| DE Microsoft Admin worker ↔ TechSales | Microsoft 365 / Entra / Intune / Exchange / Azure jobs and their results | `POST /api/msadmin/worker/v1/jobs/claim`, `POST /api/msadmin/worker/v1/jobs/:jobId/result` | Worker calls HMAC `MSADMIN_WORKER_SECRET`; each job signed by the Hub with `MSADMIN_JOB_SIGNING_SECRET` when claimed | Hub queue, approvals | BUILT | Unposted results kept on the worker and posted next run | `jobId` + worker replay ledger | Entra tenant id on the job |

Status key: **LIVE** working in production · **PARTIAL** new durable path alongside live · **BUILT** merged and deployed, waiting for its production secrets and migrations (see the Tech Tool section below) · **READ ONLY** pull · **MISSING** not built · **LEGACY** keep until fallback removed.

## DE Tech Tool and DE Microsoft Admin

The technician tools live in the private repository `digeratiexperts/de-tech-tool` under `windows/` (moved from `.claude/skills/msp-ai-kit/windows/` in this repository on 2026-11-05) and ship as a release zip (`packaging/New-DEReleasePackage.ps1`); nothing in them deploys with the website. They talk to TechSales only, never to the website or portal.

- **Contract.** The Tool's events use the same de-sync envelope as the website and portal: source `techconsole`, signed with the canonical string `POST\n<path>\n<timestamp>\n<eventId>\n<sha256 of the body>`, with `X-DE-Event-ID` equal to the body's `eventId`. The event list is shared: `server/integrations/deSyncContract.fixture.json` here and `artifacts/api-server/src/lib/de-sync-contract.fixture.json` in Intelligence-Hub must stay identical (each side's parity test checks its own copy; compare the two when either changes).
- **Never sent.** No password, token, MFA seed, BitLocker recovery password, Guardz or SentinelOne key or other secret: the Hub refuses a payload with a secret-named key or a recovery-password-shaped value, and the Tool leaves secret-named keys out of device records and fails closed on migration records and rescue handoffs.
- **Going live.** Every production step (Hub secrets and migrations, licence key, signed release, technician PC, worker PC with its Entra app and certificate, boot rescue media, the real-laptop test) is in `windows/GO-LIVE.md` in `digeratiexperts/de-tech-tool`. The Hub side is documented in Intelligence-Hub `docs/TECHTOOL-LICENSING.md`, `docs/MSADMIN-JOBS.md` and `docs/integrations-v1-openapi.yaml`.
- **Where staff see it.** Tech Tool devices and their warranty: Hub Customers > account > Environment > Devices from DE Tech Tool (`GET /api/it-operations/techtool-devices`). Email migrations: Hub IT Operations. Licences and Microsoft Admin jobs: Hub Tech Center.
- **Unattended jobs.** The DE Microsoft Admin worker (`Invoke-DEHubJobLoop`) signs in to Graph, and when a verified job needs them Exchange Online and Azure, app-only with one certificate from the Windows store; no client secret.

## Identity

```
portal_client_id  ↔  canonicalAccountId (Hub accounts.id)  ↔  zoho_account_id
```

Company name is display/search only after the first successful match is persisted (`portal_clients.hub_account_id`). Hub `sync_identities` is still a documented hole (not a table yet).

### Tenant IDs

| System | Client/tenant id | Notes |
|--------|------------------|-------|
| Website Client Portal | `portal_clients.id` | JWT `clientId`. Org users scoped to this. |
| Hub / TechSales | `accounts.id` | Canonical commercial id. Survives suspect → former. |
| Zoho CRM | Accounts.id (`accounts.zoho_id` / payload `zohoAccountId`) | Never use Deal id to merge accounts. |
| Zoho Desk | ticket/contact/account ids | **Superseded (Dec 2026): the website no longer writes or reads Desk tickets. Every ticket goes to the Hub ticket API (`server/hubTicketOutbox.ts`); a miss is queued under `hub-tickets` and replayed, and `/api/health` shows `hubTicketSpool.pending`.** Former behaviour: Portal tickets sync Desk; list is local + email scoped. A ticket the Desk API cannot take (refused token, outage, rejection) is never lost and never shown to the client as an outage: `server/deskTicketFallback.ts` spools it on disk, emails it to Desk's own incoming address (`DESK_FALLBACK_EMAIL`, default support@thatsmytech.zohosupport.com, which always becomes a Desk ticket; reply-to the client) and acknowledges the client with a reference; `server/deskTicketReplayWorker.ts` creates the spooled ones by API once the token works. `/api/health` shows `deskTicketSpool.pending`; staff get one alert email per 6 hours while the API is failing. |
| Zoho Books/Billing | customer_id resolved by email at invoice read | Not persisted on `portal_clients`. |
| Zoho Payments | checkout metadata | Store/portal checkout. |
| Zoho WorkDrive | Hub `zoho-workdrive` | Hub-only today. |

### Tenant-join gaps

Portal service type, sales stages and the internal Account Lifecycle Status are separate domains. No lifecycle-to-portal maturity mapper is used at runtime; the unused legacy mapper has been removed. The canonical 13-value lifecycle remains Hub-owned and absent from client responses.

| Portal stage | Join gap |
| --- | --- |
| prospect | Registration does not yet write both portal client and Hub account identifiers. |
| quoted | Mapping arrives through a successful orders/documents pull or an event carrying the verified portal client identifier. |
| onboarded | Hub lifecycle does not automatically rewrite portal service type. |
| active | Books customer identifiers are resolved by email and are not persisted on portal clients. |
| co-managed | Portal service type is local; Hub service relationship is not projected back. |

Portal commands fail closed on disabled users, viewer role, and claimed Hub/portal id mismatch. Hub order/document bridges fail closed on unknown `accountId` (no name fallback) and no longer substring-match company names.

## Canonical CSRA

`$2,500` one-time everywhere: store `DE-DIG-ASMT-CSRA-OT`, portal order form, Hub `OT-ASSESSMENT`. `$999` is retired, not a second SKU. Do not auto-credit toward a later ProActive package. ProActive packages stay mutually exclusive.

## Zoho Agents readiness

Existing surface only — not Zoho Agent Studio. Hub `POST /api/webhooks/zoho/events` (`agent.response`) now requires at least one tenant id. Website documents the same scopes/ids in `server/integrations/zohoAgentsReadiness.ts`. Missing: Hub `/api/integrations/v1/*` receivers (website still falls back to legacy lead webhook), Hub `sync_identities` table, Zoho Books customer id on portal clients, Marketing Automation / SEO product (no existing integration — do not invent).

## Secrets

```
WEBSITE_TO_HUB_SECRET   PORTAL_TO_HUB_SECRET
HUB_TO_WEBSITE_SECRET   HUB_TO_PORTAL_SECRET
```

One scoped secret per direction, the same value on the site and the Hub, all
required. The legacy `TECHSALES_SYNC_TOKEN` / `WEBSITE_LEAD_WEBHOOK_SECRET`
fallback was removed (2026-11, after 7 days at zero legacy uses on both sides):
a direction without its scoped secret answers 503 "Integration not configured"
inbound and is not sent outbound, and the log names the missing variable once
per direction per hour (`de_sync.scoped_secret_missing`). A legacy secret
presented on any direction gets 401. Fix by setting the scoped secret, never by
putting the legacy secret back. Admin view: `GET /api/integrations/legacy-credential-health`.

## Reliability

Transactional outbox → worker claim → signed POST → inbox unique `eventId` → 2xx delivered / retry / DLQ. Loop guard: `source` + `originEventId`; Hub events update projections only.

## Deploy sequence

1. Hub accepts legacy + new auth  
2. Website/Portal accepts legacy + new auth  
3. Deploy Hub  
4. Deploy Website/Portal  
5. Add new production secrets  
6. Verify both directions  
7. Switch clients to scoped secrets  
8. Leave legacy fallback  
9. Remove fallback later  

Never rotate the current production token first.
