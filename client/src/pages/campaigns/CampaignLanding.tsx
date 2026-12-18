import { Link, useParams } from "wouter";
import { Download } from "lucide-react";
import { PageTemplate } from "@/components/PageTemplate";
import { useSEO } from "@/hooks/useSEO";
import { PRIMARY_PHONE, hasPublicPhone } from "@/data/companyContact";
import { campaignBySlug, type CampaignSlug, type CampaignPage } from "@/data/campaigns";
import { RESOURCE_TYPE_LABEL, resourceBySlug, resourceLandingMeta } from "@/data/resourceRegistry";
import { briefBySlug } from "@/data/executiveBriefs";
import { NotFoundPage as NotFound } from "@/pages/not-found";
import { Container, FaqChapter, buttonPrimary } from "@/components/site/chapters";
import { PhoneLink } from "@/components/PhoneLink";
import { CampaignExercise } from "./CampaignExercise";

const playbooks = {
  "cyber-risk-assessment": ["What the assessment covers", "includes", "stakes", "process"],
  "managed-it": ["What each plan includes", "includes", "process", "stakes"],
  "ransomware-readiness": ["What to test before an outage", "stakes", "process", "includes"],
  "co-managed-it": ["Agree on the handoff", "process", "includes", "stakes"],
  "healthcare-it": ["Where a missed control affects care", "stakes", "includes", "process"],
  "cyber-insurance": ["From questionnaire to evidence", "process", "stakes", "includes"],
  "email-security": ["Where a payment request can go wrong", "stakes", "includes", "process"],
  "proactive-business": ["Inside ProActive Business", "includes", "process", "stakes"],
} as const satisfies Record<CampaignSlug, readonly [string, ...("includes" | "stakes" | "process")[]]>;

const followups = {
  "cyber-risk-assessment": ["Sample findings and scope", "Set a priority for your assessment", "Bring one concern about your systems. We’ll explain what we can check and what a written report would include."],
  "managed-it": ["Plan details", "Compare plans for your office", "A headcount, a list of locations and the issues your team calls about are enough to start."],
  "ransomware-readiness": ["Recovery checklist and guide", "Plan a recovery test", "Choose the one system you need back first. We’ll discuss how to test it and record the result."],
  "co-managed-it": ["Responsibilities and coverage", "Decide who takes the next ticket", "Bring two or three requests your team would like help handling."],
  "healthcare-it": ["Practice documentation", "Talk through a shift change", "Describe where access slows down your staff. Leave patient names and records out of the conversation."],
  "cyber-insurance": ["Renewal documents", "Prepare for your renewal", "Tell us your deadline and which questions are difficult to answer. Keep policy numbers and sensitive records private."],
  "email-security": ["Mailbox protection", "Review your payment checks", "Walk us through how a vendor changes bank details. We can discuss the process without seeing invoices or account numbers."],
  "proactive-business": ["Business plan specifications", "Review the cost of changing plans", "We’ll compare your current coverage with what Business would add for recovery and reporting."],
} as const satisfies Record<CampaignSlug, readonly [string, string, string]>;

function Playbook({ campaign }: { campaign: CampaignPage }) {
  const [title, ...order] = playbooks[campaign.slug];
  return (
    <section className="action-playbook">
      <Container>
        <div className="action-audience">
          <h2>Who this is for</h2><p>{campaign.audience}</p>
          {hasPublicPhone() && <PhoneLink>Call {PRIMARY_PHONE.display}</PhoneLink>}
        </div>
        <div className="action-details">
          {order.map((kind, i) => (
            <section key={kind} className={`action-details-${kind}`}>
              <h2>{i === 0 ? title : kind === "includes" ? "What you leave with" : kind === "process" ? "How it works" : "Why it matters"}</h2>
              {kind === "includes" ? (
                <ul>{campaign.includes.map(line => <li key={line}>{line}</li>)}</ul>
              ) : (
                <ol>{campaign[kind].map(step => <li key={step.title}><h3>{step.title}</h3><p>{step.body}</p></li>)}</ol>
              )}
            </section>
          ))}
        </div>
      </Container>
    </section>
  );
}

function Offer({ campaign }: { campaign: CampaignPage }) {
  const [readingTitle, actionTitle, preparation] = followups[campaign.slug];
  const asset = campaign.relatedAssetSlug ? resourceBySlug(campaign.relatedAssetSlug) : undefined;
  const assetMeta = asset ? resourceLandingMeta[asset.slug] : undefined;
  const brief = campaign.relatedBriefSlug ? briefBySlug(campaign.relatedBriefSlug) : undefined;
  useSEO({ title: campaign.seoTitle, description: campaign.seoDescription, canonical: `/go/${campaign.slug}` });

  return (
    <PageTemplate
      title={campaign.headline}
      subtitle={campaign.lede}
      breadcrumbs={[{ label: "Business priorities", href: "/go" }, { label: campaign.offerName }]}
      layout="chapters"
      showBackButton={false}
      actions={
        <div className="action-offer-buttons">
          <Link href="/book" className={buttonPrimary("paper")} data-testid="campaign-primary-cta">Book a consultation</Link>
          <Link href={campaign.deeperHref} data-testid="campaign-secondary-cta">{campaign.deeperLabel}</Link>
          <p>{campaign.pricingNote}</p>
        </div>
      }
      heroAsideOnMobile
      heroAside={<div className="action-exercise"><CampaignExercise slug={campaign.slug} /></div>}
    >
      <div className="action-offer" data-offer={campaign.slug}>
        <Playbook campaign={campaign} />
        <div className="action-reference">
        <section className="action-fit">
          <Container>
            <div><h2>When it fits</h2><ul>{campaign.fitFor.map(item => <li key={item}>{item}</li>)}</ul></div>
            <div><h2>When to explore another option</h2><ul>{campaign.fitNot.map(item => <li key={item}>{item}</li>)}</ul></div>
          </Container>
        </section>
        {(asset || brief) && (
          <section className="action-documents">
            <Container>
              <h2>{readingTitle}</h2>
              {asset && (
                <article>
                  <div><h3>{asset.title}</h3>{assetMeta && <p>{assetMeta.tagline}</p>}</div>
                  <div>
                    <a href={asset.file} target="_blank" rel="noopener noreferrer">
                      <Download size={18} aria-hidden="true" />{asset.cta}<span className="sr-only"> (opens in a new tab)</span>
                    </a>
                    <Link href={asset.route}>Open {RESOURCE_TYPE_LABEL[asset.type].toLowerCase()} page</Link>
                  </div>
                </article>
              )}
              {brief && (
                <article>
                  <div><h3>{brief.title}</h3><p>{brief.dek}</p></div>
                  <Link href={`/resources/briefs/${brief.slug}`}>Read the brief</Link>
                </article>
              )}
            </Container>
          </section>
        )}
        </div>
        <FaqChapter faqs={campaign.faqs} title={campaign.faqs.length > 1 ? "Common questions" : "A question we hear"} eyebrow="" />
        <section className="action-start">
          <Container>
            <div><h2>{actionTitle}</h2><p>{preparation}</p></div>
            <Link className={buttonPrimary("well")} href="/book" data-testid="button-conversion-assessment">Book a consultation</Link>
          </Container>
        </section>
      </div>
    </PageTemplate>
  );
}

export default function CampaignLanding() {
  const params = useParams<{ slug?: string }>();
  const campaign = campaignBySlug(params.slug ?? "");
  return campaign ? <Offer key={campaign.slug} campaign={campaign} /> : <NotFound />;
}
