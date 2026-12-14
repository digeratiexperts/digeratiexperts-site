import { forwardRef, useState, type InputHTMLAttributes, type ReactNode } from "react";
import { Link } from "wouter";
import { AlertCircle, CheckCircle2, Eye, EyeOff, Loader2 } from "lucide-react";
import { Button, type ButtonProps } from "@/components/ui/button";
import { DE_LOGO_PRIMARY, DE_LOGO_REVERSE } from "@/lib/brandAssets";
import { usePortalAppearance } from "@/components/portal/shell/portalTheme";
import { cn } from "@/lib/utils";
import { COMPANY } from "@/data/companyContact";
import "@/styles/portal.css";

/**
 * Shared frame for the Client Portal's sign-in, sign-up, reset and MFA screens.
 *
 * One narrow column on the portal's own field: a large heading, a short
 * subline, labeled fields, one primary action and the legal line. Every screen
 * uses the same pieces so spacing, focus rings and error treatment match.
 */
export function AuthLayout({
  title,
  subtitle,
  icon,
  children,
  footer,
  showLegal = true,
  testId,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  /** Optional glyph above the heading (e.g. the shield on the MFA step). */
  icon?: ReactNode;
  children: ReactNode;
  /** Secondary links under the form ("Already have an account?"). */
  footer?: ReactNode;
  showLegal?: boolean;
  testId?: string;
}) {
  const { theme } = usePortalAppearance();
  return (
    <main
      id="main-content"
      tabIndex={-1}
      data-theme={theme}
      className={cn("de-portal pt-auth", theme !== "light" && "dark")}
      data-testid={testId}
    >
      <div aria-hidden="true" className="pt-login-line pointer-events-none absolute inset-x-0 top-0 h-px" />
      <div className="pt-auth-column">
        <header className="pt-auth-brand">
          <a href="/" className="pt-auth-logo" aria-label="Digerati Experts home">
            <img src={theme === "light" ? DE_LOGO_PRIMARY : DE_LOGO_REVERSE} alt="" className="h-8 w-auto" />
          </a>
          <span className="pt-auth-badge">Client portal</span>
        </header>

        <section aria-labelledby="auth-title" className="pt-auth-body">
          {icon && <div className="pt-auth-icon">{icon}</div>}
          <h1 id="auth-title" className="pt-auth-title font-heading" data-testid="auth-title">
            {title}
          </h1>
          {subtitle && <p className="pt-auth-sub">{subtitle}</p>}
          <div className="pt-auth-content">{children}</div>
        </section>

        {footer && <div className="pt-auth-footer">{footer}</div>}
        {showLegal && <AuthLegal />}
      </div>
    </main>
  );
}

/** Same wording as the Terms of Service (section 1) and the Privacy Policy. */
export function AuthLegal() {
  return (
    <p className="pt-auth-legal" data-testid="auth-legal">
      By continuing, you agree to the{" "}
      <Link href="/legal/terms-of-use">Terms of Service</Link> and acknowledge the{" "}
      <Link href="/legal/privacy-policy">Privacy Policy</Link>.
    </p>
  );
}

export function AuthSupportLine() {
  return (
    <p className="pt-auth-help">
      Need help? <a href={`mailto:${COMPANY.supportEmail}`}>{COMPANY.supportEmail}</a>
    </p>
  );
}

export function AuthDivider({ label }: { label: string }) {
  return (
    <div className="pt-auth-divider" role="separator" aria-label={label}>
      <span aria-hidden="true">{label}</span>
    </div>
  );
}

export function AuthAlert({ tone = "bad", children, testId }: { tone?: "bad" | "ok"; children: ReactNode; testId?: string }) {
  const Icon = tone === "ok" ? CheckCircle2 : AlertCircle;
  return (
    <div
      role={tone === "ok" ? "status" : "alert"}
      className={cn("pt-auth-alert pt-callout pt-ink", tone === "ok" ? "pt-tone-ok" : "pt-tone-bad")}
      data-testid={testId}
    >
      <Icon className="mt-0.5 h-4 w-4 flex-shrink-0" aria-hidden="true" />
      <div className="min-w-0">{children}</div>
    </div>
  );
}

type AuthFieldProps = InputHTMLAttributes<HTMLInputElement> & {
  id: string;
  label: string;
  /** Right side of the label row, e.g. "Forgot password?". */
  labelAside?: ReactNode;
  /** Content under the input (hints, the password checklist). */
  below?: ReactNode;
  /** Absolutely positioned control inside the input's right edge. */
  trailing?: ReactNode;
};

export const AuthField = forwardRef<HTMLInputElement, AuthFieldProps>(function AuthField(
  { id, label, labelAside, below, trailing, required, className, ...input },
  ref,
) {
  return (
    <div className="pt-auth-field">
      <div className="pt-auth-label-row">
        <label htmlFor={id} className="pt-auth-label">
          {label}
          {required && (
            <span className="pt-auth-required" aria-hidden="true">
              {" "}*
            </span>
          )}
        </label>
        {labelAside}
      </div>
      <div className="relative">
        <input
          ref={ref}
          id={id}
          required={required}
          className={cn("pt-auth-input", trailing ? "pr-12" : undefined, className)}
          {...input}
        />
        {trailing}
      </div>
      {below}
    </div>
  );
});

/** Password field with the show / hide eye. */
export const AuthPasswordField = forwardRef<HTMLInputElement, Omit<AuthFieldProps, "type" | "trailing"> & { toggleTestId?: string }>(
  function AuthPasswordField({ toggleTestId = "button-toggle-password", ...props }, ref) {
    const [shown, setShown] = useState(false);
    return (
      <AuthField
        ref={ref}
        type={shown ? "text" : "password"}
        trailing={
          <button
            type="button"
            onClick={() => setShown((s) => !s)}
            aria-label={shown ? "Hide password" : "Show password"}
            aria-pressed={shown}
            aria-controls={props.id}
            className="pt-auth-eye"
            data-testid={toggleTestId}
          >
            {shown ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
          </button>
        }
        {...props}
      />
    );
  },
);

/** The one full-width primary action on each screen. */
export function AuthSubmit({
  loading,
  loadingLabel,
  children,
  className,
  variant = "brand",
  ...props
}: ButtonProps & { loading?: boolean; loadingLabel?: string }) {
  return (
    <Button
      type="submit"
      variant={variant}
      disabled={loading || props.disabled}
      aria-busy={loading || undefined}
      className={cn("pt-auth-button", className)}
      {...props}
    >
      {loading ? (
        <>
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          {loadingLabel || children}
        </>
      ) : (
        children
      )}
    </Button>
  );
}

/** Outlined secondary action (provider buttons, "Back to sign in"). */
export function AuthSecondary({ className, ...props }: ButtonProps) {
  return <Button type="button" variant="outline" className={cn("pt-auth-button pt-auth-secondary", className)} {...props} />;
}
