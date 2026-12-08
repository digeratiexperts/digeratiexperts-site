import { FileText } from "lucide-react";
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
      <AgreementBody html={msaBody} testId="msa-body" />
    </LegalDocumentLayout>
  );
}