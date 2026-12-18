import GenericServicePage from "@/pages/GenericServicePage";

export default function Compliance() {
  return (
    <GenericServicePage
      title="Evidence for your next audit"
      subtitle="When someone leaves, how do you prove their access ended on time?"
      description="We match each requirement to a dated record, identify missing evidence and prepare a packet your auditor can review. Your auditor makes the final determination."
      canonical="/about/compliance"
      features={[
        { title: "Framework Mapping", description: "Complete mapping of our controls to HIPAA, GDPR, FTC Safeguards, CIS, and SOC 2" },
        { title: "Evidence Retention", description: "Automated collection and archival of training logs, access reviews, baselines, and incident trails" },
        { title: "Audit Packets", description: "Fast-turnaround compliance evidence bundles ready for auditors and insurance carriers" },
        { title: "Monthly Compliance Reports", description: "Executive posture reports showing compliance progress and identified gaps" },
        { title: "Control Documentation", description: "Detailed evidence for each control requirement across all frameworks" },
        { title: "Board-Level Reporting", description: "High-level summaries for board meetings and executive presentations" }
      ]}
      benefits={[
        "Organize the records an auditor may request",
        "Faster audit cycles with pre-compiled compliance packets",
        "Reduced audit findings and unexpected costs",
        "Better insurance premium justification",
        "Proactive compliance posture, not reactive scrambling",
        "Clear roadmap to compliance certifications"
      ]}
      gradientColors="from-[#050312] via-[#0a0a0a] to-[#050312]"
    />
  );
}
