import GenericServicePage from "@/pages/GenericServicePage";

export default function Insurance() {
  return (
    <GenericServicePage
      title="Prepare for cyber insurance renewal"
      subtitle="Start with your carrier’s questionnaire. Check which answers you can back up with records."
      description="We compare your carrier’s questions with your security controls and gather records to support your answers. Your insurer decides coverage and premiums."
      canonical="/about/insurance"
      features={[
        { title: "Insurance Control Alignment", description: "Security controls mapped to carrier requirements and underwriting criteria" },
        { title: "Documentation for Claims", description: "Comprehensive incident documentation and forensic evidence for claim support" },
        { title: "Risk Assessment Support", description: "Annual risk assessments aligned to insurance carrier questionnaires" },
        { title: "Incident Response Planning", description: "Record who contacts the insurer, what the carrier needs and when to call" },
        { title: "Evidence of Controls", description: "Documented proof of security controls for insurance underwriting reviews" },
        { title: "Coverage review", description: "A record of changes to your security controls since the last renewal" }
      ]}
      benefits={[
        "Identify missing underwriting evidence",
        "Document security improvements for renewal",
        "Keep records available for claims",
        "Better incident response aligned to carrier expectations",
        "Continuous compliance monitoring for insurance requirements",
        "Strategic security decisions that reduce insurance risk"
      ]}
      gradientColors="from-[#050312] via-[#0a0a0a] to-[#050312]"
    />
  );
}
