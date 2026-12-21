import { MegaMenu } from "@/components/MegaMenu";
import { DigeratiEnhancedFooterSection } from "@/pages/sections/DigeratiEnhancedFooterSection";
import { ClosingCta } from "@/components/site/chapters";
import { useSEO } from "@/hooks/useSEO";
import JournalIndex from "./JournalIndex";

export default function Blog() {
  useSEO({
    title: "The Digerati Experts Journal — Cybersecurity & Managed IT Insights",
    description: "Practical IT and cybersecurity guidance for Arizona business owners. Explore managed IT, ransomware defense, cyber risk assessments, AI and compliance.",
    canonical: "/resources/blog",
  });
  return (
    <>
      <MegaMenu />
      <main id="main-content" tabIndex={-1} className="studio-journal">
        <JournalIndex />
        <ClosingCta
          title="Want a tailored recommendation?"
          lede="A Cyber Risk Assessment helps you decide which issues to tackle first."
          primary={{ label: "Schedule a Cyber Risk Assessment", href: "/book", testId: "button-blog-assessment" }}
          tone="surface"
        />
      </main>
      <DigeratiEnhancedFooterSection />
    </>
  );
}
