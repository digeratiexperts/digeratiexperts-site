import { Download } from "lucide-react";

const FILES = {
  msa: {
    pdf: "/assets/legal/agreements/digerati-experts-msa-v2026-10.pdf",
    docx: "/assets/legal/agreements/digerati-experts-msa-v2026-10.docx",
  },
  invoiceTerms: {
    pdf: "/assets/legal/agreements/digerati-experts-invoice-terms-v2026-10.pdf",
    docx: "/assets/legal/agreements/digerati-experts-invoice-terms-v2026-10.docx",
  },
} as const;

/** Download links for the PDF and Word copies of one agreement. */
export function AgreementDownloads({ doc, label }: { doc: keyof typeof FILES; label: string }): JSX.Element {
  const files = FILES[doc];
  const link = "inline-flex max-w-full items-center gap-1.5 underline underline-offset-4 hover:text-[#A30E52]";
  return (
    <p className="mb-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-[#3A3448]" data-testid={`${doc}-downloads`}>
      <a href={files.pdf} className={link} download>
        <Download className="h-4 w-4" aria-hidden="true" />
        {label} (PDF)
      </a>
      <a href={files.docx} className={link} download>
        <Download className="h-4 w-4" aria-hidden="true" />
        {label} (Word)
      </a>
    </p>
  );
}