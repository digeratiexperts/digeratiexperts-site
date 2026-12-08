import { Link } from "wouter";
import { AGREEMENT_PATHS, AGREEMENT_PUBLISH_DATE, AGREEMENT_VERSION } from "./agreementTerms";

/** One short line above each agreement: version, who it applies to, and when. */
export function AgreementNotice(): JSX.Element {
  return (
    <p
      role="note"
      data-testid="agreement-effective-notice"
      className="mb-8 border-l-4 border-l-[#D3126A] bg-white py-3 pl-4 pr-3 text-sm text-[#3A3448]"
    >
      <strong className="text-[#1A1228]">Version {AGREEMENT_VERSION}.</strong> For new clients, these terms apply
      from {AGREEMENT_PUBLISH_DATE}. For existing clients, the prior terms apply until 30 days after DE gives
      written notice (MSA Section 5.7). Earlier versions are in the{" "}
      <Link href={AGREEMENT_PATHS.archive} className="underline underline-offset-4 hover:text-[#A30E52]">
        version archive
      </Link>
      .
    </p>
  );
}