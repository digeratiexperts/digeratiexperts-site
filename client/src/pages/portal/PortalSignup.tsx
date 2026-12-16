import { useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { useLocation } from "wouter";
import TurnstileWidget from "@/components/TurnstileWidget";
import { useSEO } from "@/hooks/useSEO";
import { PasswordRequirements, isBreachedPasswordMessage } from "@/components/portal/PasswordRequirements";
import { passwordPolicyError } from "@shared/passwordPolicy";
import { AuthAlert, AuthDivider, AuthField, AuthLayout, AuthPasswordField, AuthSubmit } from "@/components/portal/auth/AuthKit";
import { HubProviderButtons } from "@/components/portal/auth/HubProviderButtons";
import { useHubIdpStatus } from "@/lib/hubIdp";

export default function PortalSignup() {
  const hubIdp = useHubIdpStatus();
  useSEO({
    title: "Create a Client Portal account",
    description: "Create your Digerati Experts Client Portal account.",
    noIndex: true,
  });
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  // The password the server last rejected as breached, so the checklist can mark it.
  const [breachedPw, setBreachedPw] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  // POST /api/portal/register runs verifyTurnstile, like sign-in: without a
  // token it answers 400 "Bot verification required" wherever
  // TURNSTILE_SECRET_KEY is set.
  const [turnstileToken, setTurnstileToken] = useState("");
  const [turnstileKey, setTurnstileKey] = useState(0);
  const resetTurnstile = () => {
    setTurnstileToken("");
    setTurnstileKey((k) => k + 1);
  };
  const [, navigate] = useLocation();

  const validateEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    if (!email || !username || !password || !confirmPassword) {
      setError("All fields are required");
      setLoading(false);
      return;
    }

    if (!validateEmail(email)) {
      setError("Please enter a valid email address");
      setLoading(false);
      return;
    }

    const policyError = passwordPolicyError(password, { email, username });
    if (policyError) {
      setError(policyError);
      setLoading(false);
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match");
      setLoading(false);
      return;
    }

    try {
      const response = await fetch("/api/portal/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, username, password, turnstileToken }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || data.error || "Signup failed");
        if (isBreachedPasswordMessage(data.message)) setBreachedPw(password);
        setLoading(false);
        resetTurnstile();
        return;
      }

      setSuccess(true);
      setTimeout(() => {
        navigate("/portal/login");
      }, 2000);
    } catch (err) {
      setError("Connection error. Please try again.");
      setLoading(false);
      resetTurnstile();
    }
  };

  if (success) {
    return (
      <AuthLayout
        title="You're all set."
        subtitle="Your portal account has been created. Taking you to sign in..."
        icon={<CheckCircle2 className="h-5 w-5" aria-hidden="true" />}
        showLegal={false}
        testId="portal-signup-success"
      >
        <div role="status" aria-label="Redirecting to sign in" className="mx-auto h-5 w-5 animate-spin rounded-full border-2 border-border border-t-foreground" />
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="Create your account."
      subtitle="Set up your access to the Digerati Experts Client Portal."
      footer={
        <p>
          Already have an account?{" "}
          <a href="/portal/login" data-testid="link-login">
            Sign in
          </a>
        </p>
      }
      testId="portal-signup"
    >
      {hubIdp.enabled && hubIdp.providers.length > 0 && (
        <>
          <p className="pt-auth-help" data-testid="text-hub-signup-note">
            Already set up by your company? Use your work account.
          </p>
          <HubProviderButtons providers={hubIdp.providers} returnTo="/portal/dashboard" />
          <AuthDivider label="or create an account with email" />
        </>
      )}

      <form onSubmit={handleSignup}>
        {error && <AuthAlert>{error}</AuthAlert>}

        <AuthField
          id="signup-email"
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

        <AuthField
          id="signup-username"
          label="Username"
          type="text"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          placeholder="Pick a username"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          required
          data-testid="input-username"
        />

        <AuthPasswordField
          id="signup-password"
          label="Password"
          autoComplete="new-password"
          placeholder="Create a password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          aria-describedby="signup-password-rules"
          required
          data-testid="input-password"
          below={
            <PasswordRequirements
              id="signup-password-rules"
              password={password}
              context={{ email, username }}
              confirm={confirmPassword}
              breached={breachedPw !== null && breachedPw === password}
            />
          }
        />

        <AuthPasswordField
          id="signup-confirm-password"
          label="Confirm password"
          autoComplete="new-password"
          placeholder="Type it again"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          required
          data-testid="input-confirm-password"
          toggleTestId="button-toggle-confirm-password"
        />

        <TurnstileWidget key={turnstileKey} onVerify={setTurnstileToken} />

        <AuthSubmit loading={loading} loadingLabel="Creating account..." data-testid="button-signup">
          Create account
        </AuthSubmit>
      </form>
    </AuthLayout>
  );
}
