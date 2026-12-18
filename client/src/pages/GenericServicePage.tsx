import { ServiceHeading } from "./solutions/ServiceHeading";
import { ServiceBrief, ServiceComparison, ServiceScope, scopeHeadings } from "./solutions/ServiceBrief";
import { PageTemplate } from "@/components/PageTemplate";
import { useSEO } from "@/hooks/useSEO";
import { pricingTiers } from "@/data/pricing";
import { pageNarratives, type PageNarrative } from "@/pages/routes/pageNarratives";
import { stories } from "./serviceStories";
import { ServiceNext, ServiceWalkthrough } from "./ServiceWalkthrough";
import {
  Chapter,
  Container,
  CheckList,
  ClosingCta,
  FaqChapter,
  HeroActions,
  inkClass,
} from "@/components/site/chapters";

interface ServiceFeature {
  title: string;
  description: string;
  icon?: React.ReactNode;
}

interface ServiceStat {
  value: string;
  label: string;
  source: string;
}

interface GenericServicePageProps {
  title: string;
  /** Search-result title when it should differ from the on-page heading (`title`). */
  seoTitle?: string;
  subtitle: string;
  description: string;
  /** ≤155-char search snippet; `description` doubles as on-page copy. */
  metaDescription?: string;
  features: ServiceFeature[];
  benefits: string[];
  gradientColors?: string;
  stat?: ServiceStat;
  canonical?: string;
  recommendedTier?: "it" | "office" | "business" | "enterprise";
  serviceKey?: string;
  narrative?: PageNarrative;
}

function breadcrumbsFromCanonical(
  canonical: string | undefined,
  title: string,
): { label: string; href?: string }[] | undefined {
  if (!canonical) return undefined;
  const family = canonical.startsWith("/solutions/")
    ? { label: "Solutions", href: "/solutions" }
    : canonical.startsWith("/industries/")
      ? { label: "Industries", href: "/industries" }
      : canonical.startsWith("/resources/")
        ? { label: "Resources", href: "/resources" }
        : canonical.startsWith("/support/")
          ? { label: "Support", href: "/about/support" }
          : canonical.startsWith("/about/")
            ? { label: "About" }
            : canonical.startsWith("/trust/")
              ? { label: "Trust", href: "/trust/trust-center" }
              : canonical.startsWith("/legal/")
                ? { label: "Legal" }
                : null;
  if (!family) return undefined;
  return [family, { label: title }];
}

const eyebrowFromCanonical = (canonical?: string) =>
  !canonical
    ? undefined
    : canonical.startsWith("/solutions/")
      ? "Solutions"
      : canonical.startsWith("/industries/")
        ? "Industries"
        : canonical.startsWith("/about/")
          ? "About Digerati Experts"
          : canonical.startsWith("/support/")
            ? "Support"
            : canonical.startsWith("/trust/")
              ? "Trust"
              : undefined;

// Frame the work around the decision on this page. Process steps and plan
// amounts continue to come from the service narrative and pricing catalog.
const serviceQuestions: Record<string, [string, string, string]> = {
  "managed-it-support": ["When should I bring in outside help?", "How a request reaches the right person", "What keeps coming back to the help desk?"],
  "security-awareness": ["Which habits are worth practicing?", "How we build a training program", "Choose a situation your staff faces"],
  "data-encryption": ["Where can sensitive files slip through?", "From file inventory to sharing rules", "Which files leave your office?"],
  "threat-detection": ["What could your team miss?", "How we prepare for an alert", "Who can act on an alert?"],
  "vcio-strategy": ["When does an IT decision need a second look?", "Preparing your technology plan", "What decision has a deadline?"],
  "unified-security": ["Where do teams lose track of access?", "How we connect the controls", "Which accounts need a closer look?"],
  "cloud-backup": ["Where could recovery fall short?", "From the first backup to a test restore", "Which file would you need back first?"],
  "security-operations": ["What is getting in the way of investigation?", "How monitoring gets underway", "Who reviews your alerts?"],
  "compliance-reports": ["What can delay a review?", "How we assemble your evidence", "When is your next review?"],
};

export default function GenericServicePage({
  title,
  seoTitle,
  subtitle,
  description,
  metaDescription,
  features,
  benefits,
  canonical,
  recommendedTier,
  serviceKey,
  narrative: narrativeProp,
}: GenericServicePageProps) {
  const narrative = narrativeProp ?? (serviceKey ? pageNarratives[serviceKey] : undefined);
  const breadcrumbs = breadcrumbsFromCanonical(canonical, title);

  useSEO({
    title: seoTitle ?? title,
    description: metaDescription ?? description,
    canonical,
  });

  const painPoints = narrative?.painPoints ?? [];
  const process = (narrative?.process ?? []).map((s) => ({ title: s.title, text: s.description }));
  const faqs = (narrative?.faqs ?? []).map((f) => ({ question: f.q, answer: f.a }));
  const story = serviceKey && stories[serviceKey];
  const topic = serviceKey ?? "";
  const [reviewQuestion, processTitle, callTitle] = serviceQuestions[topic] ?? [
    "When should we review our current setup?", "What happens after the first call?", "What would you like to solve first?",
  ];
  const plan = pricingTiers.find(tier => tier.id === recommendedTier);
  const booking = "/book?topic=" + encodeURIComponent(topic);
  const isSupport = canonical === "/support/system-status";
  const mainAction = isSupport
    ? { label: "Open the Trust Center", href: "/trust/trust-center", testId: "button-hero-assessment" }
    : { label: "Book a 30-minute call", href: booking, testId: "button-hero-assessment" };

  const startWithScope = ["compliance-reports","security-awareness","unified-security"].includes(topic);
  const walkthrough = story && <ServiceWalkthrough key={topic} topic={topic} />;
  return (
    <PageTemplate
      layout="chapters"
      title={title}
      subtitle={isSupport ? "For a current interruption, tell the Service Desk what stopped working and how many people are affected." : subtitle}
      variant="dark"
      eyebrow={!breadcrumbs ? eyebrowFromCanonical(canonical) : undefined}
      heroAsideOnMobile
      heroAside={scopeHeadings[topic] ? <ServiceBrief topic={topic}/> : undefined}
      breadcrumbs={breadcrumbs}
      actions={
        <div className="flex flex-col gap-3 sm:flex-row">
          <HeroActions
            primary={mainAction}
            secondary={isSupport ? { label: "Submit a ticket", href: "/support/submit-ticket" }
              : features.length > 0 ? { label: "See what's included", href: "#included" } : undefined}
          />
        </div>
      }
    >
      {isSupport ? (
        <ClosingCta
          title="Is work at a standstill?"
          lede="Call the Service Desk for an urgent outage. We can check the affected service and help you decide what to do next."
          primary={{ label: "Visit the Help Desk", href: "/help-desk", testId: "button-contact" }}
          phoneTestId="button-call"
        />
      ) : (
        <div data-service={topic}>
          <div className="de-case-nav"><Container><nav aria-label="On this page">
            {story && !startWithScope && <a href="#example">{story.record}</a>}
            {features.length > 0 && <a href="#included">Scope</a>}
            {story && startWithScope && <a href="#example">{story.record}</a>}
            {process.length > 0 && <a href="#how-it-works">Getting started</a>}
            {recommendedTier && <a href="#coverage">Plan coverage</a>}
            {faqs.length > 0 && <a href="#questions">Questions</a>}
          </nav></Container></div>

          {!startWithScope && walkthrough}

          <Chapter tone="paper" id="included" className="de-case-content">
            <Container>
              <ServiceHeading
                tone="paper"
                title={scopeHeadings[topic] || "What’s included?"}
                lede={narrative?.whoFor || description}
              />
              {features.length > 0 && (
                <ServiceScope topic={topic} features={features} />
              )}
              {painPoints.length > 0 && (
                <details data-testid="section-pain-points">
                  <summary>{reviewQuestion}</summary>
                  <CheckList tone="paper" items={painPoints} />
                </details>
              )}
              {!story && benefits.length > 0 && (
                <details>
                  <summary className={inkClass("paper")}>Expected outcomes</summary>
                  <CheckList tone="paper" items={benefits} />
                </details>
              )}
            </Container>
          </Chapter>

          {startWithScope && walkthrough}
          {process.length > 0 && (
            <Chapter id="how-it-works" className="de-case-content" tone="ink" data-testid="section-process">
              <Container>
                <div className="svc-sequence">
                  <h2>{processTitle}</h2>
                  <ol>{process.map(({title, text}) => (
                    <li key={title}><h3>{title}</h3><p>{text}</p></li>
                  ))}</ol>
                </div>
              </Container>
            </Chapter>
          )}

          {plan && (
            <Chapter id="coverage" className="de-case-content" tone="paper">
              <Container>
                <ServiceComparison key={topic} initialPlan={plan} />
              </Container>
            </Chapter>
          )}

          {faqs.length > 0 && (
            <div id="questions" className="de-case-content" data-testid="section-faqs">
              <FaqChapter faqs={faqs} title={`Questions about ${title}`} />
            </div>
          )}
          <ServiceNext topic={topic} />

          <ClosingCta
            title={callTitle}
            lede={(story ? story.handoff + " " : "") + "The 30-minute call is free. We’ll review the scope and cost of any assessment with you before you decide."}
            primary={{ ...mainAction, testId: "button-contact" }}
            phoneTestId="button-call"
          />
        </div>
      )}
    </PageTemplate>
  );
}
