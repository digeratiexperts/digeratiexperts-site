import { ServiceWalkthrough, ServiceNext } from "../ServiceWalkthrough";
import { Handshake, Layers3, Network, PackageCheck, ShieldCheck, Wrench } from "lucide-react";
import { PageTemplate } from "@/components/PageTemplate";
import {
  Chapter,
  Container,
  ChapterHeader,
  CheckList,
  ClosingCta,
  FeatureGrid,
  HeroActions,
  HeroFacts,
  cardDark,
} from "@/components/site/chapters";
import { SolutionsRelationshipTable } from "@/components/site/SolutionsRelationshipTable";
import { useSEO } from "@/hooks/useSEO";

const principles = [
  {
    icon: Handshake,
    title: "Shared responsibility",
    body: "DE and your technology team agree who owns each part of the selected solution instead of creating two overlapping IT departments.",
  },
  {
    icon: PackageCheck,
    title: "One service catalog",
    body: "Compare the same services available to standalone customers, then decide how much ongoing help you want.",
  },
  {
    icon: ShieldCheck,
    title: "Pricing based on shared work",
    body: "Where your team handles part of the work, reduced delivery costs may qualify you for preferred pricing. Discounts vary by scope.",
  },
  {
    icon: Wrench,
    title: "Joint implementation and support",
    body: "Remote setup, escalation, technical assistance, and on-site work can be coordinated with your team based on what the selected package actually requires.",
  },
];

const responsibilityExamples = [
  ["Cyber Risk Assessment", "DE", "Required first step: DE reviews identity, endpoints, email, backups and security posture before the responsibility map is agreed."],
  ["Business approvals", "Client", "DE supports the process; your business retains approval authority."],
  ["Package design", "DE", "DE defines the approved solution package and documented boundaries."],
  ["Implementation", "Shared", "The selected install mode and responsibility map determine who executes each step."],
  ["Day-to-day operation", "Shared", "Responsibilities are assigned explicitly instead of implied by a generic service label."],
  ["Escalation", "Shared", "Your team keeps its role while DE provides the agreed specialist or operational lane."],
];

const comparisons = [
  ["Who is this for?", "Business wants the package without an ongoing DE operating relationship", "Business already has IT capability and wants DE involved", "Business wants DE to own the broader IT operating model"],
  ["Pricing", "Standard", "Preferred where justified", "Plan / tier pricing"],
  ["Responsibility", "Customer / current provider", "Shared and documented", "Primarily DE within contracted scope"],
  ["Support", "Optional", "Part of the shared design where selected", "Part of the managed service"],
];

export default function CoManagedIT() {
  useSEO({
    title: "Co-Managed IT & Cybersecurity Solutions | Digerati Experts",
    description:
      "Keep your internal IT capability and add Digerati Experts where it helps. Build co-managed technology and cybersecurity packages with defined responsibilities, implementation options, and preferred pricing where appropriate.",
    canonical: "/solutions/co-managed-it",
  });

  return (
    <PageTemplate
      layout="chapters"
      eyebrow="Co-Managed Solutions"
      title="Keep your IT team. Add DE where it helps."
      subtitle="Keep the work your team knows best. Choose where you need additional support, monitoring or specialist help. We start with a required Cyber Risk Assessment."
      breadcrumbs={[{ label: "Solutions", href: "/solutions" }, { label: "Co-Managed IT" }]}
      actions={
        <div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <HeroActions
              primary={{ label: "Book a 30-minute call", href: "/book?topic=co-managed-it" }}
              secondary={{ label: "Build a co-managed solution", href: "/store" }}
            />
          </div>
          <p className="mt-5 max-w-xl text-sm leading-relaxed text-[#423b42]">
            We agree on responsibilities and pricing before any work begins.
          </p>
        </div>
      }
      heroAsideOnMobile
      heroAside={
        <HeroFacts
          title="Co-Managed at a glance"
          rows={comparisons.slice(1).map(([dimension, , coManaged]) => ({ label: dimension, value: coManaged }))}
          footnote="Co-Managed changes the responsibility and pricing relationship, not the package catalog."
        />
      }
    >
      <ServiceWalkthrough topic="co-managed-it" />

      <Chapter tone="well" seam={false} aria-labelledby="co-managed-means">
        <Container>
          <ChapterHeader
            tone="well"
            eyebrow="Shared support"
            title="What Co-Managed means at DE"
            titleId="co-managed-means"
          />
          <FeatureGrid
            tone="well"
            columns={4}
            items={principles.map((p) => ({ icon: p.icon, title: p.title, text: p.body }))}
          />
        </Container>
      </Chapter>

      <Chapter tone="paper" aria-labelledby="responsibility-model">
        <Container>
          <div className="grid gap-10 lg:grid-cols-12 lg:gap-14">
            <div className="lg:col-span-4">
              <ChapterHeader
                tone="paper"
                layout="stack"
                eyebrow="Responsibility"
                title="Who makes the call?"
                titleId="responsibility-model"
                lede="Agree on who can authorize work, who carries it out and who follows up. These examples are a starting point for that discussion."
                className="mb-0"
              />
            </div>
            <div className="lg:col-span-8">
              <dl className="border-t border-[var(--de-paper-hairline)]">
                {responsibilityExamples.map(([capability, owner, explanation]) => (
                  <div
                    key={capability}
                    className="grid gap-1.5 border-b border-[var(--de-paper-hairline)] py-5 md:grid-cols-[11rem_6rem_minmax(0,1fr)] md:gap-6"
                  >
                    <dt className="font-heading text-base font-semibold text-[#1A1228]">{capability}</dt>
                    <dd className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-de-magenta-paper-ink md:pt-1">
                      {owner}
                    </dd>
                    <dd className="text-base leading-relaxed text-[#3A3448]">{explanation}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </Container>
      </Chapter>

      <Chapter plate="comanaged" tone="surface" aria-labelledby="same-engine">
        <Container>
          <div className="grid gap-10 lg:grid-cols-12 lg:gap-14">
            <div className="lg:col-span-7">
              <ChapterHeader
                tone="surface"
                layout="stack"
                eyebrow="Planning your project"
                title="Start with a project you already have in mind."
                titleId="same-engine"
                lede="Choose what you need in the store. For a new office, that might be networking equipment and laptops. We’ll work out what you can install and maintain yourself, and where you want DE involved."
              />
              <CheckList
                tone="surface"
                items={[
                  "One business profile across every package",
                  "Customer-readable included line items",
                  "Shipping and provisioning behavior per package",
                  "Self-install, remote, and on-site choices where supported",
                  "Remote-support preference captured before contact",
                  "Only company, name, email, and phone at the end",
                ]}
              />
            </div>
            <aside className={`${cardDark} self-start p-6 md:p-7 lg:col-span-5`}>
              <Network className="h-6 w-6 text-de-accent-ink" aria-hidden="true" />
              <h3 className="mt-4 font-heading text-lg font-semibold text-white">Good Co-Managed fit</h3>
              <p className="mt-2 text-base leading-relaxed text-white/70">
                You have an internal technology owner, IT staff, or an existing provider you intend to keep—and you want DE to own or strengthen specific agreed capabilities with clear handoffs.
              </p>
            </aside>
          </div>
        </Container>
      </Chapter>

      <Chapter tone="paper" aria-labelledby="relationship-choice">
        <Container>
          <ChapterHeader
            tone="paper"
            eyebrow="Compare"
            title="How much work should you share?"
            titleId="relationship-choice"
            layout="stack"
          />
          <SolutionsRelationshipTable rows={comparisons} label="Co-managed IT responsibility table" />
        </Container>
      </Chapter>

      <ServiceNext topic="co-managed-it" />

      <ClosingCta
        tone="well"
        eyebrow="Next step"
        title="Which project needs another pair of hands?"
        lede="Choose a business need and tell us how many people, devices and locations you support. Select Co-Managed to discuss shared responsibilities."
        primary={{ label: "Open the Solution Builder", href: "/store" }}
      />
    </PageTemplate>
  );
}
