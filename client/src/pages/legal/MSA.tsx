import { FileText } from "lucide-react";
import { Link } from "wouter";
import { LegalDocumentLayout } from "@/components/LegalDocumentLayout";
import { AgreementBody } from "./AgreementBody";
import { AgreementDownloads } from "./AgreementDownloads";
import { AgreementNotice } from "./AgreementNotice";
import { AGREEMENT_PATHS, AGREEMENT_VERSION } from "./agreementTerms";
import msaBody from "./content/msa-v2026-10.body.html?raw";

/**
 * Master Services Agreement, full text. The earlier summary page is kept in
 * the version archive (/legal/archive).
 */
export default function MSA() {
  return (
    <LegalDocumentLayout
      title="Master Services Agreement"
      subtitle={`Version ${AGREEMENT_VERSION}`}
      description="The Digerati Experts Master Services Agreement: scope, responsibilities, billing, term and termination, in full."
      canonical={AGREEMENT_PATHS.msa}
      icon={<FileText className="h-5 w-5" />}
    >
      <AgreementNotice />
      <AgreementDownloads doc="msa" label="Download the Master Services Agreement" />
      <p className="mb-8 text-sm text-[#3A3448]" data-testid="msa-custody-addendum">
        Addendum:{" "}
        <Link href="/legal/chain-of-custody-addendum" className="underline underline-offset-4 hover:text-[#A30E52]">
          Chain of Custody, Legal Hold &amp; Evidence Release Addendum (v2026.12)
        </Link>
      </p>
      <AgreementBody html={msaBody} testId="msa-body" />
    </LegalDocumentLayout>
  );
}