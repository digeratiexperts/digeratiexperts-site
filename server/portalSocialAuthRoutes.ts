/**
 * Express routes for Google and Microsoft portal sign-in (see portalSocialAuth.ts).
 */
import type { Express, Request, Response } from "express";
import {
  SOCIAL_PROVIDERS,
  clearSocialTxCookie,
  createSocialStart,
  exchangeSocialCode,
  openSocialTx,
  readSocialTxCookie,
  safeEqualStr,
  setSocialTxCookie,
  socialProviderConfig,
  verifySocialIdToken,
  type SocialProvider,
} from "./portalSocialAuth";
import { getZohoPortalConfig, portalLoginErrorRedirect, portalMfaChallengeRedirect } from "./portalZohoAuth";
import { marketplaceReturnTo } from "@shared/portalReturnTo";

export interface SocialRouteUser {
  id: string;
  email: string;
  role?: string;
  isActive?: boolean;
  mfaPasskeys?: Array<{ rpId?: string }>;
}

export interface SocialRouteDeps {
  findUserByEmail: (email: string) => SocialRouteUser | null | undefined;
  /** Second-factor step for a federated sign-in (same policy as Zoho). */
  signInStep: (user: SocialRouteUser, req: Request) => { kind: "none" } | { kind: "must_enroll"; code: string; message: string } | { kind: "challenge"; method: string };
  issueMfaChallenge: (user: SocialRouteUser, method: string) => string;
  completeLogin: (user: SocialRouteUser, req: Request, res: Response, returnTo: string, provider: SocialProvider) => unknown;
  logEvent: (event: string, req: Request, details: Record<string, unknown>) => void;
}

const LABEL: Record<SocialProvider, string> = { google: "Google", microsoft: "Microsoft" };

export function registerPortalSocialAuthRoutes(app: Express, deps: SocialRouteDeps): void {
  app.get("/api/portal/auth/providers", (_req, res) => {
    res.set("Cache-Control", "no-store");
    res.json({
      zoho: getZohoPortalConfig().configured,
      google: socialProviderConfig("google").configured,
      microsoft: socialProviderConfig("microsoft").configured,
    });
  });

  for (const provider of SOCIAL_PROVIDERS) {
    const label = LABEL[provider];

    app.get("/api/portal/auth/" + provider + "/start", (req: Request, res: Response) => {
      if (!socialProviderConfig(provider).configured) {
        return res.redirect(portalLoginErrorRedirect(provider + "_not_configured", label + " sign-in is not available right now."));
      }
      const { authorizeUrl, sealed } = createSocialStart(provider, req.query.returnTo);
      setSocialTxCookie(res, provider, sealed);
      deps.logEvent("PORTAL_SOCIAL_SIGNIN_START", req, { provider });
      return res.redirect(302, authorizeUrl);
    });

    app.get("/api/portal/auth/" + provider + "/callback", async (req: Request, res: Response) => {
      if (!socialProviderConfig(provider).configured) {
        return res.redirect(portalLoginErrorRedirect(provider + "_not_configured", label + " sign-in is not available right now."));
      }
      const tx = openSocialTx(readSocialTxCookie(req, provider), provider);
      clearSocialTxCookie(res, provider);

      if (typeof req.query.error === "string" && req.query.error) {
        return res.redirect(portalLoginErrorRedirect(provider + "_denied", label + " sign-in was cancelled."));
      }
      const code = typeof req.query.code === "string" ? req.query.code : "";
      const state = typeof req.query.state === "string" ? req.query.state : "";
      if (!tx || !code || !state || !safeEqualStr(state, tx.state)) {
        return res.redirect(portalLoginErrorRedirect(provider + "_invalid_state", label + " sign-in session expired. Please try again."));
      }

      try {
        const { idToken } = await exchangeSocialCode(provider, { code, verifier: tx.verifier });
        const identity = await verifySocialIdToken(provider, idToken, tx.nonce);
        const user = deps.findUserByEmail(identity.email);
        if (!user) {
          deps.logEvent("PORTAL_SOCIAL_SIGNIN_NO_ACCOUNT", req, { provider });
          return res.redirect(
            portalLoginErrorRedirect(provider + "_no_account", "No Client Portal account uses that " + label + " email. Sign in with your portal email, or contact Digerati Experts."),
          );
        }
        if (user.isActive === false) {
          return res.redirect(portalLoginErrorRedirect(provider + "_disabled", "This portal account is disabled."));
        }
        const step = deps.signInStep(user, req);
        if (step.kind === "must_enroll") {
          deps.logEvent("MFA_ENROLL_REQUIRED", req, { email: user.email, method: provider + "_sso" });
          return res.redirect(portalLoginErrorRedirect(step.code, step.message));
        }
        if (step.kind === "challenge") {
          const token = deps.issueMfaChallenge(user, step.method);
          deps.logEvent("MFA_CHALLENGE_ISSUED", req, { email: user.email, method: step.method, via: provider + "_sso" });
          return res.redirect(
            portalMfaChallengeRedirect({
              mfaToken: token,
              mfaMethod: step.method,
              passkeyAvailable: (user.mfaPasskeys || []).length > 0,
              returnTo: tx.returnTo,
            }),
          );
        }
        return deps.completeLogin(user, req, res, marketplaceReturnTo(tx.returnTo), provider);
      } catch (error) {
        deps.logEvent("PORTAL_SOCIAL_SIGNIN_FAILED", req, { provider, reason: error instanceof Error ? error.message : "unknown" });
        return res.redirect(portalLoginErrorRedirect(provider + "_failed", label + " sign-in failed. Please try again."));
      }
    });
  }
}
