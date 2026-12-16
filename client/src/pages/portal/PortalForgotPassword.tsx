import { useState } from "react";
import { Link } from "wouter";
import TurnstileWidget from "@/components/TurnstileWidget";
import { useSEO } from "@/hooks/useSEO";
import { AuthAlert, AuthField, AuthLayout, AuthSecondary, AuthSubmit, AuthSupportLine } from "@/components/portal/auth/AuthKit";

export default function PortalForgotPassword() {
  useSEO({
    title: "Reset your Client Portal password",
    description: "Request a password reset link for the Digerati Experts Client Portal.",
    noIndex: true,
  });
  const [email, setEmail] = useState("");
  const [turnstileToken, setTurnstileToken] = useState("");
  // Turnstile tokens are single-use: remount the widget after a failed
  // attempt so a retry sends a fresh one.
  const [turnstileKey, setTurnstileKey] = useState(0);
  const resetTurnstile = () => {
    setTurnstileToken("");
    setTurnstileKey((k) => k + 1);
  };
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await fetch("/api/portal/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, turnstileToken }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || data.error || "Request failed");
        resetTurnstile();
        return;
      }

      setSuccess(true);
    } catch {
      setError("Connection error. Please try again.");
      resetTurnstile();
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <AuthLayout
        title="Check your email."
        subtitle="If an account exists for that address, a reset link is on its way."
        footer={<AuthSupportLine />}
        testId="portal-forgot-sent"
      >
        <AuthAlert tone="ok">
          We sent the link to <strong className="break-all">{email}</strong> if it matches an account. Check your inbox and spam folder.
        </AuthAlert>
        <AuthSecondary asChild>
          <Link href="/portal/login" data-testid="link-back-to-login">
            Back to sign in
          </Link>
        </AuthSecondary>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="Reset your password."
      subtitle="Enter the email you sign in with and we'll send you a reset link."
      footer={
        <>
          <p>
            Remembered it?{" "}
            <Link href="/portal/login" data-testid="link-back-login">
              Sign in
            </Link>
          </p>
          <AuthSupportLine />
        </>
      }
      testId="portal-forgot"
    >
      <form onSubmit={handleSubmit}>
        {error && <AuthAlert>{error}</AuthAlert>}

        <AuthField
          id="forgot-email"
          label="Email address"
          type="email"
          autoComplete="email"
          autoCapitalize="none"
          spellCheck={false}
          placeholder="you@company.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          data-testid="input-email"
        />

        <TurnstileWidget key={turnstileKey} onVerify={setTurnstileToken} />

        <AuthSubmit loading={loading} loadingLabel="Sending..." data-testid="button-send-reset">
          Send reset link
        </AuthSubmit>
      </form>
    </AuthLayout>
  );
}
