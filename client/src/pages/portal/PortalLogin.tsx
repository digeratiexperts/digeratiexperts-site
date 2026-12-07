import { useEffect, useState } from "react";
import { ArrowLeft, KeyRound, ShieldCheck } from "lucide-react";
import { useLocation } from "wouter";
import TurnstileWidget from "@/components/TurnstileWidget";
import { useSEO } from "@/hooks/useSEO";
import { portalReturnLabel } from "@/lib/portalUrls";
import { marketplaceReturnTo } from "@shared/portalReturnTo";
import { getPasskey, passkeyErrorMessage, passkeysSupported } from "@/lib/webauthn";
import {
  AuthAlert,
  AuthDivider,
  AuthField,
  AuthLayout,
  AuthPasswordField,
  AuthSecondary,
  AuthSubmit,
  AuthSupportLine,
} from "@/components/portal/auth/AuthKit";

type LoginStep = "credentials" | "mfa";

function readQueryParam(name: string): string {
  if (typeof window === "undefined") return "";
  return new URLSearchParams(window.location.search).get(name) || "";
}

export default function PortalLogin() {
  useSEO({
    title: "Client Portal Login",
    description: "Sign in to the Digerati Experts Client Portal. For existing clients only.",
    noIndex: true,
  });
  const [step, setStep] = useState<LoginStep>("credentials");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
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
  // Zoho sign-in is shown only after the server confirms it is switched on
  // (PORTAL_ZOHO_SSO_ENABLED + credentials). Unknown or off: no button.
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
  const showZoho = zohoConfigured === true;

  if (step === "mfa") {
    const codeLabel =
      mfaMethod === "totp" ? "Authenticator code" : mfaMethod === "passkey" ? "Backup code" : "Email verification code";
    return (
      <AuthLayout
        title="Verify it's you."
        subtitle={mfaMessage || "Enter the code from your authenticator app."}
        icon={<ShieldCheck className="h-5 w-5" aria-hidden="true" />}
        footer={<AuthSupportLine />}
        testId="portal-login-mfa"
      >
        {error && <AuthAlert>{error}</AuthAlert>}

        {passkeyAvailable && (
          <>
            <AuthSubmit type="button" onClick={handlePasskeyVerify} loading={loading} loadingLabel="Waiting for your passkey..." data-testid="button-verify-passkey">
              <KeyRound className="h-4 w-4" aria-hidden="true" />
              Use passkey
            </AuthSubmit>
            <p className="-mt-2 text-center text-xs text-muted-foreground">
              Face ID, Touch ID, fingerprint or PIN · Apple, Android, Microsoft Authenticator or JumpCloud
            </p>
            <AuthDivider label="or use a backup code" />
          </>
        )}

        <form onSubmit={handleMfaVerify}>
          <AuthField
            id="login-mfa"
            label={codeLabel}
            type="text"
            inputMode={mfaMethod === "passkey" ? "text" : "numeric"}
            autoComplete="one-time-code"
            pattern="[0-9A-Za-z]*"
            maxLength={10}
            placeholder={mfaMethod === "passkey" ? "Backup code" : "000000"}
            value={mfaCode}
            onChange={(e) => setMfaCode(e.target.value)}
            className="pt-auth-code pt-num"
            autoFocus={!passkeyAvailable}
            required
            aria-describedby={mfaMethod !== "passkey" ? "login-mfa-hint" : undefined}
            data-testid="input-mfa-code"
            below={
              mfaMethod !== "passkey" ? (
                <p id="login-mfa-hint" className="text-xs text-muted-foreground">
                  Lost your device? Enter one of your backup codes instead.
                </p>
              ) : undefined
            }
          />

          <AuthSubmit
            disabled={loading || mfaCode.length < 6}
            loading={loading && !passkeyAvailable}
            loadingLabel="Verifying..."
            variant={passkeyAvailable ? "outline" : "brand"}
            className={passkeyAvailable ? "pt-auth-secondary" : undefined}
            data-testid="button-verify-mfa"
          >
            Verify and sign in
          </AuthSubmit>

          <AuthSecondary
            onClick={() => {
              setStep("credentials");
              setError("");
              setMfaCode("");
            }}
            className="border-transparent"
            data-testid="button-back-to-login"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to sign in
          </AuthSecondary>
        </form>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="Sign in."
      subtitle={
        returnToForZoho === "/portal/marketplace"
          ? "Welcome back. Sign in to continue to the Client Marketplace."
          : `Welcome back. Sign in to continue to ${returnLabel}.`
      }
      footer={
        <>
          <p>
            New to the portal?{" "}
            <a href="/portal/signup" data-testid="link-signup">
              Create an account
            </a>
          </p>
          <AuthSupportLine />
        </>
      }
      testId="portal-login"
    >
      {showZoho && (
        <>
          <AuthSecondary asChild data-testid="button-zoho-login">
            <a href={zohoStartHref}>Continue with Zoho</a>
          </AuthSecondary>
          <AuthDivider label="or continue with email" />
        </>
      )}

      <form onSubmit={handleLogin}>
        {error && <AuthAlert>{error}</AuthAlert>}

        <AuthField
          id="login-email"
          label="Email address"
          type="email"
          placeholder="you@company.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          autoComplete="email"
          autoCapitalize="none"
          spellCheck={false}
          data-testid="input-email"
        />

        <AuthPasswordField
          id="login-password"
          label="Password"
          placeholder="Your password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          autoComplete="current-password"
          data-testid="input-password"
          below={
            <div className="flex justify-end">
              <a href="/portal/forgot-password" className="pt-auth-link" data-testid="link-forgot-password">
                Forgot password?
              </a>
            </div>
          }
        />

        <TurnstileWidget key={turnstileKey} onVerify={setTurnstileToken} />

        <AuthSubmit loading={loading} loadingLabel="Signing in..." data-testid="button-login">
          Sign in
        </AuthSubmit>
      </form>
    </AuthLayout>
  );
}
