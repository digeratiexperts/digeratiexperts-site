import { useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { Link } from "wouter";
import { useSEO } from "@/hooks/useSEO";
import { PasswordRequirements, isBreachedPasswordMessage } from "@/components/portal/PasswordRequirements";
import { passwordPolicyError } from "@shared/passwordPolicy";
import { AuthAlert, AuthLayout, AuthPasswordField, AuthSubmit, AuthSupportLine } from "@/components/portal/auth/AuthKit";
import { Button } from "@/components/ui/button";

export default function PortalResetPassword() {
  useSEO({
    title: "Choose a new Client Portal password",
    description: "Set a new password for the Digerati Experts Client Portal.",
    noIndex: true,
  });
  const token = new URLSearchParams(window.location.search).get("token") || "";

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [breachedPw, setBreachedPw] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    const policyError = passwordPolicyError(password);
    if (policyError) {
      setError(policyError);
      return;
    }

    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const response = await fetch("/api/portal/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || "Password reset failed");
        if (isBreachedPasswordMessage(data.message)) setBreachedPw(password);
        return;
      }

      setSuccess(true);
    } catch {
      setError("Connection error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  if (!token) {
    return (
      <AuthLayout
        title="This link doesn't work."
        subtitle="The reset link is missing or incomplete. Request a new one and use the newest email."
        footer={<AuthSupportLine />}
        testId="portal-reset-invalid"
      >
        <Button asChild variant="brand" className="pt-auth-button">
          <Link href="/portal/forgot-password" data-testid="button-request-new-link">
            Request a new link
          </Link>
        </Button>
      </AuthLayout>
    );
  }

  if (success) {
    return (
      <AuthLayout
        title="Password updated."
        subtitle="You can now sign in with your new password."
        icon={<CheckCircle2 className="h-5 w-5" aria-hidden="true" />}
        testId="portal-reset-done"
      >
        <Button asChild variant="brand" className="pt-auth-button">
          <Link href="/portal/login" data-testid="button-go-login">
            Go to sign in
          </Link>
        </Button>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="Choose a new password."
      subtitle="Your new password needs to meet the rules below."
      footer={
        <p>
          Changed your mind?{" "}
          <Link href="/portal/login" data-testid="link-login">
            Back to sign in
          </Link>
        </p>
      }
      testId="portal-reset"
    >
      <form onSubmit={handleSubmit}>
        {error && <AuthAlert>{error}</AuthAlert>}

        <AuthPasswordField
          id="reset-password"
          label="New password"
          autoComplete="new-password"
          placeholder="Create a password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          aria-describedby="reset-password-rules"
          required
          data-testid="input-password"
          below={
            <PasswordRequirements
              id="reset-password-rules"
              password={password}
              confirm={confirm}
              breached={breachedPw !== null && breachedPw === password}
            />
          }
        />

        <AuthPasswordField
          id="reset-confirm-password"
          label="Confirm new password"
          autoComplete="new-password"
          placeholder="Type it again"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          required
          data-testid="input-confirm-password"
          toggleTestId="button-toggle-confirm-password"
        />

        <AuthSubmit loading={loading} loadingLabel="Saving..." data-testid="button-reset-password">
          Save new password
        </AuthSubmit>
      </form>
    </AuthLayout>
  );
}
