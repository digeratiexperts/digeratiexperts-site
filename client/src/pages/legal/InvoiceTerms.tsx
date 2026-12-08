import { FileText } from "lucide-react";
import { LegalDocumentLayout } from "@/components/LegalDocumentLayout";
import { AgreementBody } from "./AgreementBody";
import { AgreementDownloads } from "./AgreementDownloads";
import { AgreementNotice } from "./AgreementNotice";
import { AGREEMENT_PATHS, AGREEMENT_VERSION } from "./agreementTerms";
import invoiceTermsBody from "./content/invoice-terms-v2026-10.body.html?raw";

/** Invoice Terms & Conditions, full text. */
export default function InvoiceTerms() {
  return (
    <LegalDocumentLayout
      title="Invoice Terms & Conditions"
      subtitle={`Version ${AGREEMENT_VERSION}`}
      description="The Digerati Experts Invoice Terms and Conditions: payment, late fees, suspension and reinstatement, in full."
      canonical={AGREEMENT_PATHS.invoiceTerms}
      icon={<FileText className="h-5 w-5" />}
    >
      <AgreementNotice />
      <AgreementDownloads doc="invoiceTerms" label="Download the Invoice Terms" />
      <AgreementBody html={invoiceTermsBody} testId="invoice-terms-body" />
    </LegalDocumentLayout>
  );
}