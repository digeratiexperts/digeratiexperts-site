import { LegalDocumentLayout } from "@/components/LegalDocumentLayout";
import { FileSignature } from "lucide-react";
import { Link } from "wouter";
import { AgreementBody } from "./AgreementBody";
import addendumBody from "./content/addendum-chain-of-custody-v2026-12.body.html?raw";

/**
 * Chain of Custody, Legal Hold & Evidence Release Addendum to the Master
 * Services Agreement v2026.10, version v2026.12, with the Schedule A form.
 */
export default function ChainOfCustodyAddendum() {
  return (
    <LegalDocumentLayout
      title="Chain of Custody, Legal Hold & Evidence Release Addendum"
      subtitle="Version v2026.12 | Addendum to the Master Services Agreement, version v2026.10"
      description="The Digerati Experts Chain of Custody, Legal Hold and Evidence Release Addendum to the Master Services Agreement, with the Schedule A transfer and release form."
      canonical="/legal/chain-of-custody-addendum"
      icon={<FileSignature className="h-5 w-5" />}
    >
      <p className="mb-8 text-sm text-[#3A3448]" data-testid="custody-addendum-related">
        Addendum to the{" "}
        <Link href="/legal/msa" className="font-semibold text-de-magenta-paper-ink underline underline-offset-2">
          Master Services Agreement (v2026.10)
        </Link>
        . See also the{" "}
        <Link href="/legal/chain-of-custody" className="font-semibold text-de-magenta-paper-ink underline underline-offset-2">
          Chain of Custody Policy
        </Link>
        .
      </p>
      <AgreementBody html={addendumBody} testId="chain-of-custody-addendum-body" />
    </LegalDocumentLayout>
  );
}
