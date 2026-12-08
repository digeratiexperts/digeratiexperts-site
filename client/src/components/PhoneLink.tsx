import { forwardRef, type AnchorHTMLAttributes, type ReactNode } from "react";
import { PRIMARY_PHONE, hasPublicPhone } from "@shared/companyContact";

type PhoneLinkProps = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href"> & {
  /**
   * Rendered in place of the link while no public number is set. Leave it out
   * (or pass `null`) to render nothing so call buttons never show the
   * [DE_PUBLIC_PHONE] placeholder to visitors.
   */
  fallback?: ReactNode;
};

/**
 * Click-to-call link for the public number. Until a real number is set in
 * shared/companyContact.ts there is no tel: link and nothing is rendered,
 * unless an explicit fallback is passed. The [DE_PUBLIC_PHONE] marker is a
 * source token only; it must never appear in the served UI.
 */
export const PhoneLink = forwardRef<HTMLAnchorElement, PhoneLinkProps>(function PhoneLink(
  { fallback, children, className, id, style, title, ...rest },
  ref,
) {
  if (!hasPublicPhone()) {
    if (fallback !== undefined) return <>{fallback}</>;
    return null;
  }
  return (
    <a ref={ref} href={PRIMARY_PHONE.telHref} className={className} id={id} style={style} title={title} {...rest}>
      {children}
    </a>
  );
});
