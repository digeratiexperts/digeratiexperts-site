import { PlanSelector } from "./ServiceTools";
import { ServiceWalkthrough, ServiceNext } from "../ServiceWalkthrough";
import { Users, ClipboardCheck } from "lucide-react";
import { EcosystemProgression } from "@/components/EcosystemProgression";
import {
  Chapter,
  Container,
  ChapterHeader,
  ClosingCta,
  FeatureGrid,
  HeroActions,
  IndexedList,
  StepRail,
} from "@/components/site/chapters";
import { PageTemplate } from "@/components/PageTemplate";
import { useSEO } from "@/hooks/useSEO";
import { BreadcrumbJsonLd, ServiceJsonLd } from "@/components/JsonLd";
import { CTA } from "@/lib/ctaCopy";
import { pricing, pricingTiers, formatUserPrice, formatPrice, PRICING_SCOPE_NOTE } from "@/data/pricing";
import { ProActiveEcosystemDiagram } from "@/components/visual/ProActiveEcosystemDiagram";
import { AssessmentReportSample } from "@/components/evidence/AssessmentReportSample";
const lifecycle = [
  { title: "Assessment", body: "We check who has access, which devices connect to the network and how you recover your files." },
  { title: "Roadmap", body: "You review the proposed plan, the costs and the issues to address first." },
  { title: "Implementation", body: "We set up the agreed services and document the accounts you control." },
  { title: "Operations", body: "Your team reports issues to the Service Desk. We follow the response and review schedule in your agreement." },
];

export default function ProActiveEcosystemPage() {
  useSEO({
    title: "ProActive Ecosystem",
    description:
      "Digerati Experts ProActive Ecosystem is the umbrella operating model: IT, Office, Business, and Enterprise. Cybersecurity-first managed IT matched to how your environment actually runs.",
    canonical: "/solutions/proactive-ecosystem",
  });

  const tierRows = [
    {
      name: "IT",
      text: (
        <>
          Service desk plus the DE Security Foundation: managed endpoint, identity, email, awareness, and security monitoring baseline. Starts at {formatUserPrice("it")} ({formatPrice(pricing.it.monthlyMin)}/mo minimum).
        </>
      ),
    },
    {
      name: "Office",
      text: (
        <>
          Adds managed endpoint detection (EDR), DE CoreStack Network, stronger identity/email protection, endpoint backup, and an annual technology + cyber review. Starts at {formatUserPrice("office")} ({formatPrice(pricing.office.monthlyMin)}/mo minimum).
        </>
      ),
    },
    {
      name: "Business",
      text: (
        <>
          Deepens security operations and response, adds BCDR posture, compliance/risk reporting support, and semi-annual reviews. Starts at {formatUserPrice("business")} ({formatPrice(pricing.business.monthlyMin)}/mo minimum).
        </>
      ),
    },
    {
      name: "Enterprise",
      text: (
        <>
          Adds unified posture reporting, deeper compliance reporting, custom BCDR architecture support, privileged access program elements, quarterly executive reviews. Starts at {formatUserPrice("enterprise")} ({formatPrice(pricing.enterprise.monthlyMin)}/mo minimum).
        </>
      ),
    },
  ];

  return (
    <PageTemplate
      layout="chapters"
      readable
      title="The ProActive Ecosystem"
      subtitle="Select a plan to check who it suits, the per-user rate and the monthly minimum."
      breadcrumbs={[{ label: "Solutions", href: "/solutions" }, { label: "ProActive Ecosystem" }]}
      actions={
        <div className="flex flex-col gap-3 sm:flex-row">
          <HeroActions
            primary={{ label: "Book a 30-minute call", href: "/book?topic=proactive-ecosystem" }}
            secondary={{ label: CTA.secondary, href: "/pricing" }}
          />
        </div>
      }
      heroAsideOnMobile
      heroAside={<PlanSelector />}
    >
      <ServiceJsonLd
        name="ProActive Ecosystem"
        description="Cybersecurity-first managed IT operating model with four fit-based tiers: IT, Office, Business, and Enterprise."
        url="/solutions/proactive-ecosystem"
      />
      <BreadcrumbJsonLd
        items={[
          { name: "Home", url: "/" },
          { name: "Solutions", url: "/solutions" },
          { name: "ProActive Ecosystem", url: "/solutions/proactive-ecosystem" },
        ]}
      />

      <div className="svc-ecosystem">
        <nav aria-label="ProActive plan topics">
          <Container>
            <div className="svc-topic-links">
              <a href="#ch-model">Every plan</a>
              <a href="#ch-progression">Plan differences</a>
              <a href="#ch-assessment">Sample assessment</a>
              <a href="#ch-capabilities">Coverage and pricing</a>
              <a href="#ch-fit">Other arrangements</a>
            </div>
          </Container>
        </nav>
        <Chapter tone="paper" seam={false} id="ch-model">
          <Container>
            <div className="svc-foundation">
              <h2>What stays the same across all four plans?</h2>
              <div>
                <p>Your team has one place to ask for help. We manage everyday support and monitor security for your accounts, devices and email.</p>
                <p>To recommend a plan, we look at your sites, recovery needs and reporting obligations alongside your headcount.</p>
                <a href="#ch-architecture">See how we take over support</a>
              </div>
            </div>
          </Container>
        </Chapter>
        <Chapter tone="surface" id="ch-architecture">
          <Container>
            <ProActiveEcosystemDiagram />
          </Container>
        </Chapter>

        <Chapter tone="ink" id="ch-progression">
          <Container>
            <ChapterHeader
              tone="well"
              eyebrow="ProActive Ecosystem"
              title="Which plan fits your business?"
              lede="If Office would require several add-ons, compare the cost with Business. Look at what each plan covers before you decide."
            />
            <div>
              <EcosystemProgression bare />
            </div>
          </Container>
        </Chapter>

        <Chapter tone="surface" id="ch-assessment">
          <Container>
            <div>
              <AssessmentReportSample />
            </div>
          </Container>
        </Chapter>

        <Chapter
          tone="paper"
          id="ch-capabilities"
        >
          <Container>
            <ChapterHeader tone="paper" eyebrow="By tier" title="Capabilities added per tier" lede={PRICING_SCOPE_NOTE} />
            <IndexedList tone="paper" columns={2} items={tierRows.map((r) => ({ title: r.name, text: r.text }))} />

            <div className="mt-16 border-t border-[var(--de-paper-hairline)] pt-14">
              <ChapterHeader tone="paper" eyebrow="Engagement" title="Starting service" layout="stack" />
              <StepRail tone="paper" steps={lifecycle.map((l) => ({ title: l.title, text: l.body }))} />
            </div>
          </Container>
        </Chapter>

        <Chapter tone="signal" id="ch-fit">
          <Container>
            <ChapterHeader tone="paper" eyebrow="Fit" title="Standalone and co-managed" layout="stack" />
            <div>
              <FeatureGrid
                tone="paper"
                columns={2}
                items={[
                  {
                    icon: ClipboardCheck,
                    title: "Standalone vs ProActive",
                    text: "Keep your current provider and hire us for a specific project, such as setting up backups or moving your phone system.",
                    href: "/solutions/standalone-services",
                    linkLabel: "View standalone services",
                  },
                  {
                    icon: Users,
                    title: "Co-managed vs ProActive",
                    text: "Your staff can keep day-to-day support and ask us to handle selected work. We agree on who takes each request and where to send it if more help is needed.",
                    href: "/solutions/co-managed-it",
                    linkLabel: "See co-managed IT",
                  },
                ]}
              />
            </div>
          </Container>
        </Chapter>

        <div id="ch-compare">
          <ClosingCta
            tone="well"
            eyebrow="Compare"
            title="Compare costs for your team"
            lede="Enter the number of people and locations to estimate monthly costs. A Cyber Risk Assessment confirms the final scope."
            primary={{ label: "Compare all packages", href: "/pricing" }}
            secondary={{ label: "Book a 30-minute call", href: "/book?topic=proactive-ecosystem" }}
          />
        </div>
      </div>

      <ServiceWalkthrough topic="proactive-ecosystem" />
      <ServiceNext topic="proactive-ecosystem" />
    </PageTemplate>
  );
}
