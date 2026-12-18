import { PageTemplate } from "@/components/PageTemplate";
import {
  Chapter,
  Container,
  ClosingCta,
  HeroActions,
  Eyebrow,
} from "@/components/site/chapters";
import { MapPin } from "lucide-react";
import { useSEO } from "@/hooks/useSEO";
import { PronunciationCard } from "@/components/PronunciationCard";
import { CTA } from "@/lib/ctaCopy";
import { PRIMARY_PHONE, phoneAction } from "@/data/companyContact";
// 37KB WebP sized for the ~448px frame (was a 2.1MB PNG) — review finding F2.
import officeEveningImg from "@assets/de-arizona-office-evening-960.webp";

const practices = [
  ["Security first", "A new employee starts Monday. Which files will they need, and who approves access? We start there before setting up the account.", "/solutions/identity-management", "Account access"],
  ["Clear costs", "If you open a second office, you can compare the monthly cost for both sites and see which setup costs need a separate quote.", "/pricing", "Plan pricing"],
  ["Local support", "Some problems need a visit. We work from Chandler and plan on-site work with businesses across Greater Phoenix.", "/locations", "Service areas"],
  ["Accountability", "For a critical incident, our published response target is 15 minutes. Your signed agreement sets the coverage and terms.", "/legal/sla", "Response times"],
] as const;

export default function MissionValues() {
  useSEO({
    title: "Mission & Values - Our Commitment",
    description:
      "Digerati Experts mission and core values. Security-first IT, local partnership, and proactive protection for Arizona businesses.",
    canonical: "/about/mission-values",
  });

  return (
    <PageTemplate
      layout="chapters"
      eyebrow="About Digerati Experts"
      title="Why we work with Arizona businesses"
      subtitle="A small office still needs someone to own the hard IT decisions, from who can open a client file to how quickly work can resume after an outage."
      breadcrumbs={[{ label: "About" }, { label: "Mission & Values" }]}
      actions={
        <div className="flex flex-col gap-3 sm:flex-row">
          <HeroActions
            primary={{ label: CTA.primary, href: "/book" }}
            secondary={phoneAction(`Call ${PRIMARY_PHONE.display}`)}
          />
        </div>
      }
      heroAside={
        <div className="relative flex overflow-hidden bg-[#0e0c13]">
          <img src={officeEveningImg} alt="" width={960} height={640} {...({ fetchpriority: "high" } as Record<string, string>)}
            className="absolute inset-0 h-full w-full object-cover" />
          <div className="relative mt-auto w-full bg-gradient-to-t from-black/90 via-black/50 to-transparent p-6 pt-16">
            <p className="flex items-center gap-2 text-lg font-semibold text-white">
              <MapPin className="h-4 w-4" aria-hidden="true" />
              Chandler, Arizona
            </p>
            <p className="mt-1">Serving Greater Phoenix</p>
          </div>
        </div>
      }
    >
      <Chapter tone="paper" seam={false}>
        <Container>
          <div className="de-principles">
            <div>
              <Eyebrow tone="paper" className="mb-4">Our mission</Eyebrow>
              <h2>Give small teams the IT support a large business can staff in-house.</h2>
              <p>Our founder leads the assessment. We help you decide what to fix first and what can wait. You keep the findings.</p>
              <a href="/about/team">Meet your IT lead</a>
            </div>
            <dl>
              {practices.map(([title, copy, href, label]) => (
                <div key={title}>
                  <dt>{title}</dt>
                  <dd><p>{copy}</p><a href={href}>{label}</a></dd>
                </div>
              ))}
            </dl>
          </div>
        </Container>
      </Chapter>

      <Chapter tone="well" id="say-it">
        <Container>
          <div className="grid gap-8 lg:grid-cols-12 lg:gap-14">
            <div className="lg:col-span-4">
              <Eyebrow tone="well" className="mb-4">
                The name
              </Eyebrow>
              <h2 className="font-heading text-3xl font-semibold leading-tight tracking-[-0.02em] text-white md:text-4xl">
                Say it like we do
              </h2>
              <p className="mt-4 max-w-[36ch] text-base leading-relaxed text-white/70">
                Four syllables, stress on the third. Tap any syllable to hear it.
              </p>
            </div>
            <div className="lg:col-span-8">
              <PronunciationCard variant="compact" />
            </div>
          </div>
        </Container>
      </Chapter>

      <ClosingCta
        tone="paper"
        title="What would you like us to look at?"
        lede="Bring one concern to a free 30-minute call. We’ll explain what a Cyber Risk Assessment would cover and what it costs."
        primary={{ label: CTA.primary, href: "/book", testId: "button-conversion-assessment" }}
      />
    </PageTemplate>
  );
}
