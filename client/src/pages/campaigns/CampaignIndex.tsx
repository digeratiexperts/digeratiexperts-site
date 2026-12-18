import { useState } from "react";
import { Link } from "wouter";
import { PageTemplate } from "@/components/PageTemplate";
import { useSEO } from "@/hooks/useSEO";
import { CAMPAIGNS, type CampaignSlug } from "@/data/campaigns";
import { Container, buttonPrimary } from "@/components/site/chapters";

const categories: Record<CampaignSlug, string> = {
  "managed-it": "Run IT",
  "proactive-business": "Run IT",
  "co-managed-it": "Run IT",
  "cyber-risk-assessment": "Check risk",
  "email-security": "Check risk",
  "ransomware-readiness": "Check risk",
  "cyber-insurance": "Prepare for a review",
  "healthcare-it": "Prepare for a review",
};

export default function CampaignIndex() {
  const [topic, setTopic] = useState("All priorities");
  const items = CAMPAIGNS.filter(c => topic === "All priorities" || categories[c.slug] === topic);
  useSEO({
    title: "Offers for Arizona businesses",
    description: "Explore Digerati Experts services for Arizona businesses — Cyber Risk Assessment, ProActive managed IT, ransomware readiness, co-managed IT, and industry paths.",
    canonical: "/go",
  });
  return (
    <PageTemplate
      title="What needs attention?"
      subtitle="Find the right next step for your business. Explore support for cyber risk, managed IT, recovery and compliance."
      breadcrumbs={[{ label: "Offers" }]}
      layout="chapters"
    >
      <section className="action-directory">
        <Container className="action-directory-body">
          <div className="action-directory-topics" role="group" aria-label="Filter business priorities">
            {["All priorities", ...Array.from(new Set(Object.values(categories)))].map(entry => (
              <button key={entry} type="button" aria-pressed={topic === entry} onClick={() => setTopic(entry)}>{entry}</button>
            ))}
          </div>
          <div>
            <p aria-live="polite" className="sr-only">{items.length} matching business priorities</p>
            <ul>
              {items.map(campaign => (
                <li key={campaign.slug}>
                  <Link href={`/go/${campaign.slug}`} data-testid={`campaign-index-${campaign.slug}`}>
                    <h2>{campaign.offerName}</h2><p>{campaign.lede}</p>
                  </Link>
                </li>
              ))}
            </ul>
            <p className="action-directory-ai">Review who can access your business data with the <Link href="/go/ai-background-check">AI Background Check</Link>.</p>
          </div>
        </Container>
      </section>
      <section className="action-start">
        <Container>
          <div><h2>Not sure where to start?</h2><p>Tell us what is changing in your business. We can help you choose a practical next step.</p></div>
          <Link href="/book" className={buttonPrimary("well")} data-testid="button-conversion-assessment">Book a consultation</Link>
        </Container>
      </section>
    </PageTemplate>
  );
}
