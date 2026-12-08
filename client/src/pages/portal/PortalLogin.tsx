import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader } from "@/components/ui/card";
import { AlertCircle, Mail, Lock, ArrowRight, ShieldCheck, ArrowLeft, KeyRound } from "lucide-react";
import { useLocation } from "wouter";
import { DE_LOGO_PRIMARY, DE_LOGO_REVERSE } from '@/lib/brandAssets';
import TurnstileWidget from "@/components/TurnstileWidget";
import { useSEO } from "@/hooks/useSEO";
import "@/styles/portal.css";
import { usePortalAppearance } from "@/components/portal/shell/portalTheme";
import { PasswordVisibilityToggle } from "@/components/portal/PasswordRequirements";
import { portalReturnLabel } from "@/lib/portalUrls";
import { marketplaceReturnTo } from "@shared/portalReturnTo";
import { getPasskey, passkeyErrorMessage, passkeysSupported } from "@/lib/webauthn";
import { COMPANY } from "@/data/companyContact";

type LoginStep = "credentials" | "mfa";

function readQueryParam(name: string): string {
  if (typeof window === "undefined") return "";
  return new URLSearchParams(window.location.search).get(name) || "";
}

export default function PortalLogin() {
  const { theme } = usePortalAppearance();
  useSEO({
    title: "Client Portal Login",
    description: "Sign in to the Digerati Experts Client Portal. For existing clients only.",
    noIndex: true,
  });
  const [step, setStep] = useState<LoginStep>("credentials");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [mfaCode, setMfaCode] = useState("");
  const [mfaToken, setMfaToken] = useState("");
  const [mfaMethod, setMfaMethod] = useState<"totp" | "email" | "passkey">("totp");
  const [passkeyAvailable, setPasskeyAvailable] = useState(false);
  const [mfaMessage, setMfaMessage] = useState("");
  const [turnstileToken, setTurnstileToken] = useState("");
  // Remounting the widget issues a fresh single-use token after a failed
  // attempt; without this the second submit re-sends a spent token.
  const [turnstileKey, setTurnstileKey] = useState(0);
  const resetTurnstile = () => {
    setTurnstileToken("");
    setTurnstileKey((k) => k + 1);
  };
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [zohoConfigured, setZohoConfigured] = useState<boolean | null>(null);
  const [, navigate] = useLocation();

  useEffect(() => {
    // Door-knock beacon — counts login page visits (bots + people)
    fetch("/api/portal/login-knocks/ping", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ path: "/portal/login" }),
      credentials: "include",
      keepalive: true,
    }).catch(() => {});
  }, []);

  useEffect(() => {
    const token = readQueryParam("token");
    const zohoSso = readQueryParam("zoho_sso");
    const err = readQueryParam("error");
    const message = readQueryParam("message");
    const returnTo = marketplaceReturnTo(readQueryParam("returnTo"));

    if (err) {
      setError(message || "Sign-in failed. Please try again.");
    }

    const pendingMfaToken = readQueryParam("mfaToken");
    const pendingMfaMethod = readQueryParam("mfaMethod");
    if (
      pendingMfaToken &&
      (pendingMfaMethod === "totp" || pendingMfaMethod === "email" || pendingMfaMethod === "passkey")
    ) {
      setMfaToken(pendingMfaToken);
      setMfaMethod(pendingMfaMethod);
      setPasskeyAvailable(readQueryParam("passkey") === "1" && passkeysSupported());
      setMfaMessage(
        pendingMfaMethod === "email"
          ? "A verification code has been sent to your email."
          : pendingMfaMethod === "passkey"
            ? "Confirm it's you with your passkey, or enter a backup code."
            : "Enter the code from your authenticator app.",
      );
      setStep("mfa");
      const keep = new URLSearchParams();
      const pendingReturnTo = readQueryParam("returnTo");
      if (pendingReturnTo) keep.set("returnTo", pendingReturnTo);
      const rest = keep.toString();
      window.history.replaceState({}, "", rest ? `/portal/login?${rest}` : "/portal/login");
    }

    if (zohoSso === "1" && token) {
      (async () => {
        // Persist token first — JWT decode must never block session handoff
        localStorage.setItem("portalToken", token);
        try {
          let payload: any = null;
          try {
            const payloadPart = token.split(".")[1];
            payload = payloadPart
              ? JSON.parse(atob(payloadPart.replace(/-/g, "+").replace(/_/g, "/")))
              : null;
          } catch {
            /* non-fatal */
          }
          try {
            const meRes = await fetch("/api/portal/me", {
              headers: { Authorization: `Bearer ${token}` },
              credentials: "include",
            });
            const meData = await meRes.json();
            if (meRes.ok && meData.user) {
              localStorage.setItem("portalUser", JSON.stringify(meData.user));
              localStorage.setItem("portalUserId", meData.user.id);
              if (meData.user.email) localStorage.setItem("userEmail", meData.user.email);
            } else {
              const user = {
                id: payload?.userId || "portal-user",
                email: payload?.email || "",
                role: payload?.role || "user",
                storeRole: payload?.storeRole || "prospect",
                clientId: payload?.clientId ?? null,
                orgRole: payload?.orgRole || "staff",
                fullName: payload?.email?.split("@")[0] || "Portal User",
              };
              localStorage.setItem("portalUser", JSON.stringify(user));
              localStorage.setItem("portalUserId", user.id);
              if (user.email) localStorage.setItem("userEmail", user.email);
            }
          } catch {
            /* navigate with token; capabilities refresh on next /me */
          }
          const dest = marketplaceReturnTo(returnTo);
          window.history.replaceState({}, "", "/portal/login");
          navigate(dest);
        } catch {
          setError("Zoho sign-in completed but session handoff failed. Please try again.");
        }
      })();
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/portal/auth/zoho/status");
        const data = await res.json().catch(() => ({}));
        if (!cancelled) setZohoConfigured(Boolean(data?.configured));
      } catch {
        if (!cancelled) setZohoConfigured(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [navigate]);

  useEffect(() => {
    if (readQueryParam("zoho_sso") === "1") return;
    let cancelled = false;
    (async () => {
      try {
        const meRes = await fetch("/api/portal/me", {
          credentials: "include",
          cache: "no-store",
        });
        if (!meRes.ok || cancelled) return;
        const meData = await meRes.json();
        if (cancelled || !meData?.user) return;
        localStorage.setItem("portalUser", JSON.stringify(meData.user));
        localStorage.setItem("portalUserId", meData.user.id || "portal-user");
        if (meData.user.email) localStorage.setItem("userEmail", meData.user.email);
        navigate(marketplaceReturnTo(readQueryParam("returnTo")));
      } catch {
        /* stay on login when no shared browser session exists */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [navigate]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await fetch("/api/portal/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, turnstileToken }),
        credentials: "include",
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || data.error || "Login failed");
        resetTurnstile();
        return;
      }

      if (data.mfaRequired) {
        setMfaToken(data.mfaToken);
        setMfaMethod(data.mfaMethod);
        setPasskeyAvailable(!!data.passkeyAvailable && passkeysSupported());
        setMfaMessage(data.message);
        setStep("mfa");
        return;
      }

      localStorage.setItem("portalUser", JSON.stringify(data.user));
      localStorage.setItem("portalToken", data.token);
      localStorage.setItem("portalUserId", data.user?.id || "portal-user");
      localStorage.setItem("userEmail", data.user?.email || email);
      navigate(marketplaceReturnTo(readQueryParam("returnTo")));
    } catch (err) {
      setError("Connection error. Please try again.");
      resetTurnstile();
    } finally {
      setLoading(false);
    }
  };

  const handleMfaVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await fetch("/api/portal/mfa/verify-login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mfaToken, code: mfaCode }),
        credentials: "include",
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || "Verification failed");
        return;
      }

      localStorage.setItem("portalUser", JSON.stringify(data.user));
      localStorage.setItem("portalToken", data.token);
      localStorage.setItem("portalUserId", data.user?.id || "portal-user");
      localStorage.setItem("userEmail", data.user?.email || email);
      navigate(marketplaceReturnTo(readQueryParam("returnTo")));
    } catch (err) {
      setError("Connection error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handlePasskeyVerify = async () => {
    setError("");
    setLoading(true);
    try {
      const optionsResponse = await fetch("/api/portal/mfa/passkey/login/options", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mfaToken }),
        credentials: "include",
      });
      const optionsData = await optionsResponse.json();
      if (!optionsResponse.ok) {
        setError(optionsData.message || "Could not start passkey sign-in");
        return;
      }
      let credential: Record<string, unknown>;
      try {
        credential = await getPasskey(optionsData.options);
      } catch (err) {
        setError(passkeyErrorMessage(err));
        return;
      }
      const response = await fetch("/api/portal/mfa/passkey/login/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mfaToken, credential }),
        credentials: "include",
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.message || "Verification failed");
        return;
      }
      localStorage.setItem("portalUser", JSON.stringify(data.user));
      localStorage.setItem("portalToken", data.token);
      localStorage.setItem("portalUserId", data.user?.id || "portal-user");
      localStorage.setItem("userEmail", data.user?.email || email);
      navigate(marketplaceReturnTo(readQueryParam("returnTo")));
    } catch (err) {
      setError("Connection error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const returnToForZoho = marketplaceReturnTo(readQueryParam("returnTo"));
  const zohoStartHref = `/api/portal/auth/zoho/start?returnTo=${encodeURIComponent(returnToForZoho)}`;
  const returnLabel = portalReturnLabel(returnToForZoho);
  const showZoho = zohoConfigured !== false;

  return (
    <main id="main-content" tabIndex={-1} className={`de-portal ${theme !== "light" ? "dark" : ""} relative flex min-h-dvh items-center justify-center overflow-hidden p-4`} data-theme={theme}>
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 pt-login-glow" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-px pt-login-line" />
      <div className="relative w-full max-w-md">
        <div className="mb-8 flex flex-col items-center gap-3">
          <img src={theme === "light" ? DE_LOGO_PRIMARY : DE_LOGO_REVERSE} alt="Digerati Experts" className="h-10 w-auto" />
          <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-muted-foreground">Client portal</p>
        </div>

        <Card className="pt-still border-border bg-card shadow-none">
          {step === "credentials" ? (
            <>
              <CardHeader className="space-y-2">
                <h1 className="font-heading text-2xl font-semibold leading-none tracking-tight">Sign in</h1>
                <CardDescription className="text-muted-foreground">
                  {returnToForZoho === "/portal/marketplace"
                    ? "Sign in to continue to the Client Marketplace."
                    : `Sign in to continue to ${returnLabel}.`}
                </CardDescription>
              </CardHeader>

              <CardContent>
                {showZoho && (
                  <div className="mb-6 space-y-3">
                    <Button
                      type="button"
                      asChild
                      variant="outline"
                      className="w-full border-border bg-background font-semibold hover:bg-accent"
                      data-testid="button-zoho-login"
                    >
                      <a href={zohoStartHref}>
                        Sign in with Zoho
                        <ArrowRight className="ml-2 h-4 w-4" />
                      </a>
                    </Button>
                    {zohoConfigured === null && (
                      <p className="text-center text-xs text-muted-foreground">Checking Zoho sign-in…</p>
                    )}
                    <div className="relative py-1">
                      <div className="absolute inset-0 flex items-center">
                        <div className="w-full border-t border-border" />
                      </div>
                      <div className="relative flex justify-center text-xs uppercase">
                        <span className="bg-card px-2 text-muted-foreground">or use email</span>
                      </div>
                    </div>
                  </div>
                )}

                <form onSubmit={handleLogin} className="space-y-4">
                  {error && (
                    <div role="alert" className="flex items-center gap-2 pt-callout pt-tone-bad pt-ink rounded-lg border p-3 text-sm">
                      <AlertCircle className="h-4 w-4 flex-shrink-0" />
                      {error}
                    </div>
                  )}

                  <div className="space-y-2">
                    <label htmlFor="login-email" className="text-sm font-medium">Email</label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-4 h-4 w-4 text-muted-foreground" aria-hidden="true" />
                      <Input
                        id="login-email"
                        type="email"
                        placeholder="your@company.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="border-input bg-background pl-10"
                        required
                        autoComplete="email"
                        data-testid="input-email"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label htmlFor="login-password" className="text-sm font-medium">Password</label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-4 h-4 w-4 text-muted-foreground" aria-hidden="true" />
                      <Input
                        id="login-password"
                        type={showPw ? "text" : "password"}
                        placeholder="••••••••"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="border-input bg-background pl-10 pr-12"
                        required
                        autoComplete="current-password"
                        data-testid="input-password"
                      />
                      <PasswordVisibilityToggle shown={showPw} onToggle={() => setShowPw(!showPw)} />
                    </div>
                  </div>

                  <div className="flex justify-end">
                    <a href="/portal/forgot-password" className="text-xs text-de-magenta-ink hover:underline" data-testid="link-forgot-password">
                      Forgot password?
                    </a>
                  </div>

                  <TurnstileWidget key={turnstileKey} onVerify={setTurnstileToken} />

                  <Button
                    type="submit"
                    disabled={loading}
                    variant="brand"
                    className="w-full font-semibold"
                    data-testid="button-login"
                  >
                    {loading ? "Signing in..." : "Sign In"}
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </form>

                <div className="mt-6 border-t border-border pt-6">
                  <p className="mb-3 text-center text-xs text-muted-foreground">
                    Don't have an account?{" "}
                    <a href="/portal/signup" className="text-de-magenta-ink underline underline-offset-2 hover:no-underline" data-testid="link-signup">
                      Sign Up
                    </a>
                  </p>
                  <p className="text-center text-xs text-muted-foreground">
                    Need help? Contact {COMPANY.supportEmail}
                  </p>
                </div>
              </CardContent>
            </>
          ) : (
            <>
              <CardHeader className="space-y-2">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-6 w-6 text-de-magenta-ink" />
                  <h1 className="font-heading text-2xl font-semibold leading-none tracking-tight">Verify your identity</h1>
                </div>
                <CardDescription className="text-muted-foreground">
                  {mfaMessage}
                </CardDescription>
              </CardHeader>

              <CardContent>
                <form onSubmit={handleMfaVerify} className="space-y-4">
                  {error && (
                    <div role="alert" className="flex items-center gap-2 pt-callout pt-tone-bad pt-ink rounded-lg border p-3 text-sm">
                      <AlertCircle className="h-4 w-4 flex-shrink-0" />
                      {error}
                    </div>
                  )}

                  {passkeyAvailable && (
                    <div className="space-y-3">
                      <Button
                        type="button"
                        onClick={handlePasskeyVerify}
                        disabled={loading}
                        variant="brand"
                        className="w-full font-semibold"
                        data-testid="button-verify-passkey"
                      >
                        <KeyRound className="mr-2 h-4 w-4" />
                        {loading ? "Waiting for your passkey..." : "Use passkey"}
                      </Button>
                      <p className="text-center text-xs text-muted-foreground">
                        Face ID, Touch ID, fingerprint or PIN · Apple, Android, Microsoft Authenticator or JumpCloud
                      </p>
                      <div className="flex items-center gap-3 text-xs text-muted-foreground" aria-hidden="true">
                        <span className="h-px flex-1 bg-border" />or<span className="h-px flex-1 bg-border" />
                      </div>
                    </div>
                  )}

                  <div className="space-y-2">
                    <label htmlFor="login-mfa" className="text-sm font-medium">
                      {mfaMethod === "totp" ? "Authenticator Code" : mfaMethod === "passkey" ? "Backup Code" : "Email Verification Code"}
                    </label>
                    <Input
                      id="login-mfa"
                      type="text"
                      inputMode={mfaMethod === "passkey" ? "text" : "numeric"}
                      autoComplete="one-time-code"
                      pattern="[0-9A-Za-z]*"
                      maxLength={10}
                      placeholder={mfaMethod === "totp" ? "Enter 6-digit code" : mfaMethod === "passkey" ? "Enter a backup code" : "Enter code from email"}
                      value={mfaCode}
                      onChange={(e) => setMfaCode(e.target.value)}
                      className="pt-num border-input bg-background text-center text-lg tracking-widest"
                      autoFocus={!passkeyAvailable}
                      required
                      data-testid="input-mfa-code"
                    />
                    {mfaMethod !== "passkey" && <p className="text-xs text-muted-foreground">You can also enter a backup code</p>}
                  </div>

                  <Button
                    type="submit"
                    disabled={loading || mfaCode.length < 6}
                    variant={passkeyAvailable ? "outline" : "brand"}
                    className="w-full font-semibold"
                    data-testid="button-verify-mfa"
                  >
                    {loading ? "Verifying..." : "Verify & Sign In"}
                    <ShieldCheck className="ml-2 h-4 w-4" />
                  </Button>

                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => { setStep("credentials"); setError(""); setMfaCode(""); }}
                    className="w-full text-muted-foreground hover:text-foreground"
                    data-testid="button-back-to-login"
                  >
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    Back to Login
                  </Button>
                </form>
              </CardContent>
            </>
          )}
        </Card>
      </div>
    </main>
  );
}
