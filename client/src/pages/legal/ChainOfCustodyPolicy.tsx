import { LegalDocumentLayout } from "@/components/LegalDocumentLayout";
import { FileCheck2 } from "lucide-react";
import { Link } from "wouter";
import { AgreementBody } from "./AgreementBody";
import policyBody from "./content/chain-of-custody-policy-v2026-12.body.html?raw";

/** P-10 Chain of Custody Policy, client-facing, version v2026.12. */
export default function ChainOfCustodyPolicy() {
  return (
    <LegalDocumentLayout
      title="Chain of Custody Policy"
      subtitle="Version v2026.12 | Last updated December 23, 2026"
      description="How Digerati Experts receives, protects, tracks, transfers and returns client devices, media, evidence and access credentials."
      canonical="/legal/chain-of-custody"
      icon={<FileCheck2 className="h-5 w-5" />}
    >
      <p className="mb-8 text-sm text-[#3A3448]" data-testid="custody-policy-related">
        Related agreement:{" "}
        <Link href="/legal/chain-of-custody-addendum" className="font-semibold text-de-magenta-paper-ink underline underline-offset-2">
          Chain of Custody, Legal Hold &amp; Evidence Release Addendum
        </Link>{" "}
        to the{" "}
        <Link href="/legal/msa" className="font-semibold text-de-magenta-paper-ink underline underline-offset-2">
          Master Services Agreement
        </Link>
        .
      </p>
      <AgreementBody html={policyBody} testId="chain-of-custody-policy-body" />
    </LegalDocumentLayout>
  );
}
