import { ServiceTier } from "@/pages/solutions/ServiceTier";
import { PageTemplate } from "@/components/PageTemplate";
import { useSEO } from "@/hooks/useSEO";
import { XCircle } from "lucide-react";
import {
  Chapter,
  Container,
  ChapterHeader,
  CheckList,
  ClosingCta,
  FeatureGrid,
  HeroActions,
  IndexedList,
  bodyClass,
} from "@/components/site/chapters";
import { CTA } from "@/lib/ctaCopy";
import { pricing, pricingTiers, formatPrice, formatUserPrice, type ProActiveTierKey } from "@/data/pricing";

export interface TierPageConfig {
  id: string;
  shortName: string;
  fullName: string;
  canonicalPath: string;
  seoTitle: string;
  seoDescription: string;
  heroBadge: string;
  tagline: string;
  positioning: string;
  whoFor: string[];
  outcomes: string[];
  included: string[];
  notIncluded?: string[];
  addOnsOrUpgrades: { label: string; desc: string }[];
  reviewCadence: string;
  pricingNote: string;
  ctaPrimary: { label: string; href: string };
}

/** Two-column chapter lead: heading left, body right. */
const SplitRow = ({ lead, children }: { lead: React.ReactNode; children: React.ReactNode }) => (
  <div className="grid gap-8 lg:grid-cols-12 lg:gap-14">
    <div className="lg:col-span-4">{lead}</div>
    <div className="lg:col-span-8">{children}</div>
  </div>
);

export function TierDetailTemplate({ config }: { config: TierPageConfig }) {
  useSEO({
    title: config.seoTitle,
    description: config.seoDescription,
    canonical: config.canonicalPath,
  });

  const tier = (config.id in pricing ? pricing[config.id as ProActiveTierKey] : undefined) ?? undefined;

  const outcomeTitles:Record<string,string> = {
    it:"Day-to-day support for a smaller team",
    office:"How the office stays connected",
    business:"Keeping operations running through an incident",
    enterprise:"Decisions your leadership can document",
  };
  const sections = {
    overview: (
      <Chapter key="overview" tone="well" seam={false}>
        <Container>
          <SplitRow
            lead={
              <ChapterHeader
                tone="well"
                layout="stack"
                eyebrow="Overview"
                title={`Where ${config.shortName} fits`}
                className="mb-0"
              />
            }
          >
            <p className="max-w-[62ch] text-lg leading-relaxed text-white/85">{config.positioning}</p>
          </SplitRow>

          <div className="mt-14 border-t border-[var(--de-hairline)] pt-14">
            <SplitRow
              lead={
                <ChapterHeader tone="well" layout="stack" eyebrow="Fit" title="Who this plan suits" className="mb-0" />
              }
            >
              <CheckList tone="well" columns={1} items={config.whoFor} />
            </SplitRow>
          </div>
        </Container>
      </Chapter>
    ),
    outcomes: (
      <Chapter key="outcomes" tone="paper">
        <Container>
          <ChapterHeader tone="paper" eyebrow="Outcomes" title={outcomeTitles[config.id] ?? "What you get"} layout="stack" />
          <IndexedList tone="paper" columns={2} items={config.outcomes.map((t) => ({ title: t }))} />
        </Container>
      </Chapter>
    ),
    scope: (
      <Chapter key="scope" tone="surface">
        <Container>
          <ChapterHeader tone="surface" eyebrow="Scope" title={`What ProActive ${config.shortName} covers`} layout="stack" />
          <CheckList tone="surface" items={config.included} />

          {config.notIncluded && config.notIncluded.length > 0 && (
            <div className="mt-14 border-t border-[var(--de-hairline)] pt-14">
              <SplitRow
                lead={
                  <ChapterHeader
                    tone="surface"
                    layout="stack"
                    eyebrow="Boundaries"
                    title="What needs additional scope"
                    className="mb-0"
                  />
                }
              >
                <ul className="space-y-4">
                  {config.notIncluded.map((item) => (
                    <li key={item} className={`flex items-start gap-3 text-base leading-relaxed ${bodyClass("surface")}`}>
                      <XCircle className="mt-1 h-4 w-4 shrink-0 text-white/55" aria-hidden="true" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </SplitRow>
            </div>
          )}
        </Container>
      </Chapter>
    ),
    options: (
      <Chapter key="options" tone="well">
        <Container>
          <ChapterHeader tone="well" eyebrow="Options" title="Options to discuss" layout="stack" />
          <FeatureGrid
            tone="well"
            items={config.addOnsOrUpgrades.map((a) => ({ title: a.label, text: a.desc }))}
          />
        </Container>
      </Chapter>
    ),
    reviews: (
      <Chapter key="reviews" tone="paper">
        <Container>
          <SplitRow
            lead={
              <ChapterHeader
                tone="paper"
                layout="stack"
                eyebrow="Cadence"
                title="When you review progress"
                className="mb-0"
              />
            }
          >
            <p className="max-w-[62ch] text-lg leading-relaxed text-[#3A3448]">{config.reviewCadence}</p>
          </SplitRow>
        </Container>
      </Chapter>
    ),
  };
  const readingOrders:Record<string,(keyof typeof sections)[]>={
    it:["overview","outcomes","scope","options","reviews"],
    office:["scope","outcomes","overview","reviews","options"],
    business:["outcomes","scope","reviews","overview","options"],
    enterprise:["reviews","scope","overview","outcomes","options"],
  };
  const order=readingOrders[config.id] ?? readingOrders.it;

  return (
    <PageTemplate
      layout="chapters"
      title={config.fullName}
      subtitle={config.tagline}
      breadcrumbs={[
        { label: "Solutions", href: "/solutions" },
        { label: config.fullName },
      ]}
      actions={
        <div>
          {tier && <p className="svc-tier-cost">
            From <b>{formatUserPrice(tier.id)}</b> · {formatPrice(tier.monthlyMinimum)} monthly minimum
            <small>Final pricing follows a Cyber Risk Assessment.</small>
          </p>}
          <div className="mt-5 flex flex-col gap-3 sm:flex-row">
            <HeroActions
              primary={{ label: CTA.primary, href: "/book" }}
              secondary={{ label: CTA.secondary, href: "/pricing" }}
            />
          </div>
        </div>
      }
      heroAsideOnMobile
      heroAside={tier && <ServiceTier tier={tier}/>}
    >
      {tier && <section className="bg-[#191923]"><Container>
        <div className="svc-tier-fit"><h2>{config.heroBadge}</h2><p>{tier.idealBuyer}</p></div>
      </Container></section>}
      {order.map(section => sections[section])}
      <Chapter tone="paper">
        <Container>
          <h2 className="text-2xl font-bold text-[#191923]">Compare other plans</h2>
          <nav className="svc-tier-links" aria-label="Other ProActive plans">
            {pricingTiers.filter(other=>other.id!==config.id).map(other=><a key={other.id} href={other.learnMoreUrl}>{other.label}</a>)}
          </nav>
        </Container>
      </Chapter>

      <ClosingCta
        tone="surface"
        eyebrow="Pricing"
        title="Pricing"
        lede={config.pricingNote}
        primary={{ label: CTA.primary, href: "/book" }}
        secondary={{ label: CTA.secondary, href: "/pricing" }}
      />
    </PageTemplate>
  );
}

export default TierDetailTemplate;
