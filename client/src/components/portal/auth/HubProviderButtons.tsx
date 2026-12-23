import { useState, type FormEvent } from "react";
import { KeyRound } from "lucide-react";
import { AuthField, AuthSecondary, AuthSubmit } from "@/components/portal/auth/AuthKit";
import { hubLoginHref, type HubIdpProvider } from "@/lib/hubIdp";

export function MicrosoftLogo() {
  return (
    <svg viewBox="0 0 21 21" width="18" height="18" aria-hidden="true" focusable="false">
      <rect x="1" y="1" width="9" height="9" fill="#F25022" />
      <rect x="11" y="1" width="9" height="9" fill="#7FBA00" />
      <rect x="1" y="11" width="9" height="9" fill="#00A4EF" />
      <rect x="11" y="11" width="9" height="9" fill="#FFB900" />
    </svg>
  );
}

export function GoogleLogo() {
  return (
    <svg viewBox="0 0 48 48" width="18" height="18" aria-hidden="true" focusable="false">
      <path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 8 3l5.7-5.7C34 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.6-.4-3.9z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 8 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.9z" />
    </svg>
  );
}

const LABELS: Record<HubIdpProvider, string> = {
  microsoft: "Continue with Microsoft",
  google: "Continue with Google",
  sso: "Sign in with SSO",
};

/**
 * Work-account sign-in through the Hub. Rendered only when the server reports
 * Hub sign-in is on; each button starts the Hub code flow on the server.
 */
export function HubProviderButtons({ providers, returnTo }: { providers: HubIdpProvider[]; returnTo: string }) {
  const [ssoOpen, setSsoOpen] = useState(false);
  const [ssoEmail, setSsoEmail] = useState("");
  const [ssoError, setSsoError] = useState("");

  if (providers.length === 0) return null;

  const startSso = (event: FormEvent) => {
    event.preventDefault();
    const email = ssoEmail.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setSsoError("Enter your work email so we can find your company's sign-in.");
      return;
    }
    window.location.href = hubLoginHref("sso", returnTo, email);
  };

  return (
    <div className="pt-auth-providers flex flex-col gap-2" data-testid="hub-provider-buttons">
      {providers.map((provider) =>
        provider === "sso" ? (
          ssoOpen ? (
            <form key="sso" onSubmit={startSso} className="flex flex-col gap-2" data-testid="form-sso">
              <AuthField
                id="sso-email"
                label="Work email"
                type="email"
                autoComplete="email"
                autoCapitalize="none"
                spellCheck={false}
                placeholder="you@company.com"
                value={ssoEmail}
                onChange={(event) => {
                  setSsoEmail(event.target.value);
                  setSsoError("");
                }}
                aria-invalid={ssoError ? true : undefined}
                aria-describedby={ssoError ? "sso-email-error" : undefined}
                below={
                  ssoError ? (
                    <p id="sso-email-error" className="pt-auth-help text-destructive" role="alert">
                      {ssoError}
                    </p>
                  ) : undefined
                }
                autoFocus
              />
              <AuthSubmit data-testid="button-sso-continue">Continue with SSO</AuthSubmit>
            </form>
          ) : (
            <AuthSecondary key="sso" onClick={() => setSsoOpen(true)} data-testid="button-sso-login">
              <KeyRound className="h-[18px] w-[18px]" aria-hidden="true" />
              {LABELS.sso}
            </AuthSecondary>
          )
        ) : (
          <AuthSecondary key={provider} asChild data-testid={`button-${provider}-login`}>
            <a href={hubLoginHref(provider, returnTo)}>
              {provider === "microsoft" ? <MicrosoftLogo /> : <GoogleLogo />}
              {LABELS[provider]}
            </a>
          </AuthSecondary>
        ),
      )}
    </div>
  );
}
