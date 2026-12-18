import { ServiceBrief, ServiceScope, scopeHeadings } from "./solutions/ServiceBrief";
import { PageTemplate } from "@/components/PageTemplate";
import { useSEO } from "@/hooks/useSEO";
import { ServiceMatrix } from "@/components/ServiceMatrix";
import { ServiceCapabilityMatrix } from "@/components/ServiceCapabilityMatrix";
import { pageNarratives, type PageNarrative } from "@/pages/routes/pageNarratives";
import { stories } from "./serviceStories";
import { ServiceNext, ServiceWalkthrough } from "./ServiceWalkthrough";
import {
  Chapter,
  Container,
  ChapterHeader,
  CheckList,
  ClosingCta,
  FaqChapter,
  HeroActions,
  StepRail,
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
  const booking = "/book?topic=" + encodeURIComponent(topic);
  const capabilities = ["managed-it-support","cloud-backup","security-awareness","threat-detection","security-operations","compliance-reports"].includes(topic);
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
              <ChapterHeader
                tone="paper"
                eyebrow="Service scope"
                title={scopeHeadings[topic] || "What’s included?"}
                lede={narrative?.whoFor || description}
              />
              {features.length > 0 && (
                <ServiceScope topic={topic} features={features} />
              )}
              {painPoints.length > 0 && (
                <details data-testid="section-pain-points">
                  <summary>When should we review our current setup?</summary>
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
                <ChapterHeader tone="well" eyebrow="Getting started" title="What happens after the first call?" />
                <StepRail tone="well" steps={process} />
              </Container>
            </Chapter>
          )}

          {recommendedTier && (
            <div id="coverage" className="de-case-content">
              {capabilities && (
                <Chapter tone="well">
                  <Container>
                    <ChapterHeader tone="well" eyebrow="Compare coverage" title="How the plans differ" lede="Check each item against the work your team needs covered." />
                    <ServiceCapabilityMatrix serviceKey={serviceKey} highlightTier={recommendedTier === "it" ? "essentials" : recommendedTier} />
                  </Container>
                </Chapter>
              )}
              <Chapter tone="surface">
                <Container>
                  <ChapterHeader tone="surface" eyebrow="Plan details" title="A starting point for your team" lede="Your assessment determines the final scope. Compare the suggested plan with the support hours, sites and services you need." />
                  <ServiceMatrix variant="full" highlightTier={recommendedTier} showOnlyHighlighted />
                  <a className="mt-6 inline-flex min-h-11 items-center font-semibold text-white underline decoration-pink-400 underline-offset-4" href="/pricing">Compare all four plans and estimate costs</a>
                </Container>
              </Chapter>
            </div>
          )}

          {faqs.length > 0 && (
            <div id="questions" className="de-case-content" data-testid="section-faqs">
              <FaqChapter faqs={faqs} title="Common questions" />
            </div>
          )}
          <ServiceNext topic={topic} />

          <ClosingCta
            title={story ? "Plan your first conversation" : "What would you like to solve first?"}
            lede={(story ? story.handoff + " " : "") + "The 30-minute call is free. We’ll review the scope and cost of any assessment with you before you decide."}
            primary={{ ...mainAction, testId: "button-contact" }}
            phoneTestId="button-call"
          />
        </div>
      )}
    </PageTemplate>
  );
}
