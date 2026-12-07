/**
 * Site side of the Hub portal identity provider (contract de.portal-idp, the
 * Hub's PORTAL-IDENTITY-PROVIDER.md). Everything here is off unless
 * PORTAL_HUB_IDP_ENABLED=1 and the issuer, client secret and site URL are set.
 */

export const HUB_IDP_SCOPES = "openid profile email offline_access portal invoices:read";
export const HUB_IDP_DEFAULT_CLIENT_ID = "de-site";
export const HUB_IDP_CALLBACK_PATH = "/api/portal/auth/callback";
export const HUB_IDP_SIGNED_OUT_PATH = "/portal/signed-out";
export const HUB_IDP_LEGACY_VERIFY_PATH = "/api/portal/idp/legacy-password";

export const HUB_IDP_PROVIDERS = ["microsoft", "google", "sso"] as const;
export type HubIdpProvider = (typeof HUB_IDP_PROVIDERS)[number];

export interface HubIdpConfig {
  enabled: boolean;
  issuer: string;
  clientId: string;
  clientSecret: string;
  siteUrl: string;
  redirectUri: string;
  postLogoutRedirectUri: string;
  providers: HubIdpProvider[];
  /** __Host- cookies need Secure; only production serves https end to end. */
  secureCookies: boolean;
}

function trimUrl(value: string | undefined): string {
  return (value ?? "").trim().replace(/\/+$/, "");
}

function isAllowedUrl(value: string, production: boolean): boolean {
  try {
    const url = new URL(value);
    if (url.protocol === "https:") return true;
    return !production && url.protocol === "http:" && ["localhost", "127.0.0.1"].includes(url.hostname);
  } catch {
    return false;
  }
}

export function parseProviders(raw: string | undefined): HubIdpProvider[] {
  const wanted = (raw ?? HUB_IDP_PROVIDERS.join(","))
    .split(",")
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
  // Fixed display order: Microsoft, Google, then SSO.
  return HUB_IDP_PROVIDERS.filter((provider) => wanted.includes(provider));
}

export function hubIdpConfig(env: NodeJS.ProcessEnv = process.env): HubIdpConfig {
  const production = env.NODE_ENV === "production";
  // The portal host: the callback and the host-only __Host- cookie both live there.
  const siteUrl = trimUrl(env.PORTAL_HUB_IDP_SITE_URL || env.PORTAL_BASE_URL || env.APP_URL || (production ? "https://portal.digeratiexperts.com" : ""));
  return {
    enabled: (env.PORTAL_HUB_IDP_ENABLED ?? "").trim() === "1",
    issuer: trimUrl(env.PORTAL_IDP_ISSUER),
    clientId: (env.HUB_OIDC_CLIENT_ID ?? "").trim() || HUB_IDP_DEFAULT_CLIENT_ID,
    clientSecret: (env.HUB_OIDC_CLIENT_SECRET ?? "").trim(),
    siteUrl,
    redirectUri: siteUrl ? `${siteUrl}${HUB_IDP_CALLBACK_PATH}` : "",
    postLogoutRedirectUri: siteUrl ? `${siteUrl}${HUB_IDP_SIGNED_OUT_PATH}` : "",
    providers: parseProviders(env.PORTAL_HUB_IDP_PROVIDERS),
    secureCookies: production || siteUrl.startsWith("https://"),
  };
}

/** True only when the flag is on and everything the code flow needs is present. */
export function hubIdpReady(config: HubIdpConfig, env: NodeJS.ProcessEnv = process.env): boolean {
  const production = env.NODE_ENV === "production";
  return (
    config.enabled &&
    Boolean(config.clientSecret) &&
    isAllowedUrl(config.issuer, production) &&
    isAllowedUrl(config.siteUrl, production)
  );
}
