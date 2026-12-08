import { Archive, Mail } from "lucide-react";
import { Link } from "wouter";
import { LegalDocumentLayout } from "@/components/LegalDocumentLayout";
import { Button } from "@/components/ui/button";
import { PRIMARY_PHONE, formatAddressOneLine, hasPublicPhone } from "@/data/companyContact";
import { AGREEMENT_PATHS, AGREEMENT_PUBLISH_DATE, AGREEMENT_VERSION } from "./agreementTerms";

const linkClass = "underline underline-offset-4 hover:text-[#A30E52]";

/**
 * Version archive: the current agreement versions with their effective dates,
 * and the earlier Master Service Agreement summary (Version 2025.1) that the
 * full Master Services Agreement replaced at /legal/msa.
 */
export default function LegalArchive() {
  return (
    <LegalDocumentLayout
      title="Legal Document Archive"
      description="Versions and effective dates of DE's agreement documents, and earlier versions kept for reference."
      canonical={AGREEMENT_PATHS.archive}
      icon={<Archive className="h-5 w-5" />}
    >
      <p className="mb-6 text-lg text-[#3A3448]">
        This page lists each version of DE's agreement documents with its effective date, so you can see which
        version applies to you.
      </p>

      <h2 className="mb-4 mt-8 text-xl font-bold text-[#1A1228]">Versions</h2>
      <div className="mb-8 overflow-x-auto">
        <table className="w-full min-w-[34rem] border-collapse text-left text-sm text-[#3A3448]" data-testid="archive-versions">
          <thead>
            <tr>
              <th className="border border-[var(--de-paper-hairline)] bg-black/5 p-2 font-semibold">Document</th>
              <th className="border border-[var(--de-paper-hairline)] bg-black/5 p-2 font-semibold">Version</th>
              <th className="border border-[var(--de-paper-hairline)] bg-black/5 p-2 font-semibold">Applies</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className="border border-[var(--de-paper-hairline)] p-2 align-top">
                <Link href={AGREEMENT_PATHS.msa} className={linkClass}>
                  Master Services Agreement
                </Link>
              </td>
              <td className="border border-[var(--de-paper-hairline)] p-2 align-top">{AGREEMENT_VERSION}</td>
              <td className="border border-[var(--de-paper-hairline)] p-2 align-top">
                New clients from {AGREEMENT_PUBLISH_DATE}. Existing clients 30 days after written notice (MSA Section 5.7).
              </td>
            </tr>
            <tr>
              <td className="border border-[var(--de-paper-hairline)] p-2 align-top">
                <Link href={AGREEMENT_PATHS.invoiceTerms} className={linkClass}>
                  Invoice Terms &amp; Conditions
                </Link>
              </td>
              <td className="border border-[var(--de-paper-hairline)] p-2 align-top">{AGREEMENT_VERSION}</td>
              <td className="border border-[var(--de-paper-hairline)] p-2 align-top">
                New clients from {AGREEMENT_PUBLISH_DATE}. Existing clients 30 days after written notice (MSA Section 5.7).
              </td>
            </tr>
            <tr>
              <td className="border border-[var(--de-paper-hairline)] p-2 align-top">
                <a href="#msa-summary-2025-1" className={linkClass}>
                  Master Service Agreement summary
                </a>
              </td>
              <td className="border border-[var(--de-paper-hairline)] p-2 align-top">2025.1</td>
              <td className="border border-[var(--de-paper-hairline)] p-2 align-top">
                Effective January 1, 2025. Continues to apply to existing clients until 30 days after written notice of the {AGREEMENT_VERSION} terms.
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <h2 id="msa-summary-2025-1" className="mb-4 mt-8 text-xl font-bold text-[#1A1228]">
        Master Service Agreement summary, Version 2025.1
      </h2>
      <p className="mb-2 text-sm text-[#3A3448]">Effective January 1, 2025. Earlier version, kept for reference.</p>
      <p className="mb-6 text-lg text-[#3A3448]">
        Our Master Service Agreement (MSA) establishes the comprehensive terms and conditions governing
        the provision of managed IT and security services by Digerati Experts to our clients.
      </p>

      <div className="mb-8 rounded-lg border border-[var(--de-paper-hairline)] border-l-4 border-l-[#D3126A] bg-white p-6">
        <h3 className="mb-3 text-xl font-semibold text-[#1A1228]">What's Included in Our MSA:</h3>
        <ul className="list-disc space-y-2 pl-6 text-[#3A3448]">
          <li>Scope of managed IT and security services</li>
          <li>Service level agreements (SLAs) and response times</li>
          <li>Client and service provider responsibilities</li>
          <li>Payment terms and billing procedures</li>
          <li>Data protection and security requirements</li>
          <li>HIPAA Business Associate provisions (when applicable)</li>
          <li>PCI DSS compliance obligations</li>
          <li>Liability limitations and indemnification</li>
          <li>Term, renewal, and termination conditions</li>
          <li>Dispute resolution procedures</li>
        </ul>
      </div>

      <h2 className="mb-4 mt-8 text-xl font-bold text-[#1A1228]">Questions about a version</h2>
      <p className="mb-6 text-[#3A3448]">
        If you are not sure which version applies to you, please contact our team.
      </p>

      <div className="mt-8 flex flex-col gap-4 sm:flex-row">
        <Button
          variant="brand"
          onClick={() => {
            window.location.href = "mailto:legal@digerati-experts.com?subject=Agreement version question";
          }}
          data-testid="button-archive-contact"
        >
          <Mail className="mr-2 h-5 w-5" />
          Email legal
        </Button>
        {hasPublicPhone() && (
          <Button
            variant="outline"
            className="border-black/25 text-[#1A1228] hover:bg-black/5"
            onClick={() => {
              window.location.href = PRIMARY_PHONE.telHref;
            }}
            data-testid="button-call-legal"
          >
            Call {PRIMARY_PHONE.display}
          </Button>
        )}
      </div>

      <div className="mt-12 rounded-lg border border-[var(--de-paper-hairline)] bg-white p-6">
        <h3 className="mb-3 text-xl font-semibold text-[#1A1228]">Contact Legal Department</h3>
        <p className="mb-2 text-[#3A3448]">
          <strong className="text-[#1A1228]">Email:</strong> legal@digerati-experts.com
        </p>
        {hasPublicPhone() && (
          <p className="mb-2 text-[#3A3448]">
            <strong className="text-[#1A1228]">Phone:</strong> {PRIMARY_PHONE.display}
          </p>
        )}
        <p className="text-[#3A3448]">
          <strong className="text-[#1A1228]">Address:</strong> {formatAddressOneLine()}
        </p>
      </div>
    </LegalDocumentLayout>
  );
}