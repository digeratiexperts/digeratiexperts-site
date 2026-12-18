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
        <section className="action-fit">
          <Container>
            <div><h2>When it fits</h2><ul>{campaign.fitFor.map(item => <li key={item}>{item}</li>)}</ul></div>
            <div><h2>When to explore another option</h2><ul>{campaign.fitNot.map(item => <li key={item}>{item}</li>)}</ul></div>
          </Container>
        </section>
        {(asset || brief) && (
          <section className="action-documents">
            <Container>
              <h2>Take the briefing with you</h2>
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
        <FaqChapter faqs={campaign.faqs} title={`${campaign.offerName} questions`} eyebrow="Before you book" />
        <section className="action-start">
          <Container>
            <div><h2>Discuss {campaign.offerName}</h2><p>Bring your priorities to a working session. We’ll outline the next steps and who owns each one.</p></div>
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
