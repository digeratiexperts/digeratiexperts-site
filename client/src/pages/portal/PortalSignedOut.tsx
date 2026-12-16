import { LogOut } from "lucide-react";
import { useEffect } from "react";
import { AuthLayout, AuthSecondary, AuthSupportLine } from "@/components/portal/auth/AuthKit";
import { useSEO } from "@/hooks/useSEO";
import { resetPortalSession } from "@/components/portal/shell/portalSession";

/** Where the Hub sends the browser after end-session. */
export default function PortalSignedOut() {
  useSEO({
    title: "Signed out",
    description: "You are signed out of the Digerati Experts Client Portal.",
    noIndex: true,
  });

  useEffect(() => {
    localStorage.removeItem("portalUser");
    localStorage.removeItem("portalUserId");
    localStorage.removeItem("impersonatingCompany");
    resetPortalSession();
    window.dispatchEvent(new CustomEvent("de-portal-auth-changed"));
  }, []);

  return (
    <AuthLayout
      title="You're signed out."
      subtitle="Your portal session has ended on this device."
      icon={<LogOut className="h-5 w-5" aria-hidden="true" />}
      footer={<AuthSupportLine />}
      showLegal={false}
      testId="portal-signed-out"
    >
      <AuthSecondary asChild data-testid="button-sign-in-again">
        <a href="/portal/login">Sign in again</a>
      </AuthSecondary>
    </AuthLayout>
  );
}
