import GenericServicePage from "@/pages/GenericServicePage";

export default function Support() {
  return (
    <GenericServicePage
      title="Who handles your support request?"
      subtitle="Tell us what stopped working and who is affected. We’ll route your request to the right person."
      description="The Service Desk tracks your ticket through resolution, even when a vendor needs to step in. Your agreement sets the response targets and on-site coverage."
      canonical="/about/support"
      features={[
        { title: "Defined response targets", description: "Response expectations are written into your MSA/SOW for the package you buy" },
        { title: "Who works on your ticket", description: "Technicians with deep knowledge of your IT environment" },
        { title: "Remote & Onsite Support", description: "Fast remote troubleshooting with onsite visits when needed" },
        { title: "Escalation Procedures", description: "Clear escalation paths to specialists and management when needed" },
        { title: "Support Ticket Tracking", description: "Full visibility into your support requests with transparent status updates" },
        { title: "Vendor Coordination", description: "We handle vendor escalations and third-party issue management" }
      ]}
      benefits={[
        "Owned tickets instead of endless reopen cycles",
        "Response targets you can hold us to in writing",
        "Expert support without the headcount costs",
        "Coverage options that match your package",
        "Reduced repeat incidents through root-cause analysis",
        "A principal-led team that stays accountable"
      ]}
      gradientColors="from-[#050312] via-[#0a0a0a] to-[#050312]"
    />
  );
}
