import { FileText } from "lucide-react";
import { LegalDocumentLayout } from "@/components/LegalDocumentLayout";
import { AgreementBody } from "./AgreementBody";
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
      <AgreementBody html={invoiceTermsBody} testId="invoice-terms-body" />
    </LegalDocumentLayout>
  );
}