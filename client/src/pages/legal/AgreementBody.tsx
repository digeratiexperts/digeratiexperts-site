import "./agreementBody.css";

type AgreementBodyProps = {
  /** Trusted, repo-controlled HTML for one agreement. Never user input. */
  html: string;
  testId: string;
};

/**
 * Renders an agreement body kept as HTML in `content/`. The agreements are
 * written once by Legal as HTML tables, definition lists and lettered
 * paragraphs, so the page shows that markup as it is rather than re-typing it.
 */
export function AgreementBody({ html, testId }: AgreementBodyProps): JSX.Element {
  return <div className="legal-agreement" data-testid={testId} dangerouslySetInnerHTML={{ __html: html }} />;
}