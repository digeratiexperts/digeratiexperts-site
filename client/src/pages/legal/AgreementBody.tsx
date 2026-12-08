import { PRIMARY_PHONE, ROLE_EMAIL_DOMAIN, hasPublicPhone } from "@/data/companyContact";
import "./agreementBody.css";

type AgreementBodyProps = {
  /** Trusted, repo-controlled HTML for one agreement. Never user input. */
  html: string;
  testId: string;
};

const ROLE_ADDRESS = /\b(support|billing|legal|privacy|security|sales|accessibility)@digerati(?:-)?experts\.com\b/g;

/**
 * Role addresses and the public phone are written into the agreement source as
 * fixed text. They are resolved here so the mailbox domain and the phone number
 * come from `shared/companyContact.ts` and nowhere else.
 */
export function resolveAgreementContacts(html: string): string {
  const withRoles = html.replace(ROLE_ADDRESS, (_m, local: string) => `${local}@${ROLE_EMAIL_DOMAIN}`);
  return hasPublicPhone() ? withRoles.split("[DE_PUBLIC_PHONE]").join(PRIMARY_PHONE.display) : withRoles;
}

/**
 * Renders an agreement body kept as HTML in `content/`. The agreements are
 * written once by Legal as HTML tables, definition lists and lettered
 * paragraphs, so the page shows that markup as it is rather than re-typing it.
 */
export function AgreementBody({ html, testId }: AgreementBodyProps): JSX.Element {
  return <div className="legal-agreement" data-testid={testId} dangerouslySetInnerHTML={{ __html: resolveAgreementContacts(html) }} />;
}