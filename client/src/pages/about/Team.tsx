import { PageTemplate } from "@/components/PageTemplate";
import {
  Chapter,
  Container,
  ChapterHeader,
  ClosingCta,
  FactStrip,
  HeroActions,
} from "@/components/site/chapters";
import { IconWell } from "@/components/visual/IconWell";
import { VerifiedCredentials } from "@/components/site/VerifiedCredentials";
import {
  Shield,
  Briefcase,
  Users,
  Trophy,
  Clock,
  MapPin,
  Activity,
} from "lucide-react";
import { useSEO } from "@/hooks/useSEO";
import { photography } from "@/lib/visualAssets";
import { CTA } from "@/lib/ctaCopy";
import { PRIMARY_PHONE, phoneAction } from "@/data/companyContact";
import { TEAM_OWNER } from "@/data/teamProfile";

// What each discipline does. Credentials are not typed here: they come from
// client/src/data/credentials.ts with the issuer's verification link.
const team = [
  {
    name: "Leadership & architecture",
    description:
      "The founder leads every Cyber Risk Assessment and the architecture that follows, and stays involved in the milestones that matter.",
    icon: Trophy,
  },
  {
    name: "Security operations",
    description:
      "Detection and response for the DE Security Foundation, with emergency incident response for active clients, as stated in your signed agreement.",
    icon: Shield,
  },
  {
    name: "Systems & infrastructure",
    description:
      "Microsoft 365, Google Workspace and Zoho workspaces, endpoints, networks and backup, run to the standard your plan sets.",
    icon: Briefcase,
  },
  {
    name: "Service desk",
    description:
      "Owns each ticket to resolution, with response targets by priority set in the SLA: 15 minutes for a critical incident.",
    icon: Users,
  },
];

export default function Team() {
  useSEO({
    title: "Our Team - IT & Security Experts in Chandler, AZ",
    description:
      `Meet the people behind Digerati Experts: cybersecurity, systems and service-desk work led by founder ${TEAM_OWNER.name}, serving Arizona businesses from Chandler.`,
    canonical: "/about/team",
  });

  return (
    <PageTemplate
      layout="chapters"
      eyebrow="About · Team"
      title="Meet the people behind your IT."
      subtitle={`From Chandler, ${TEAM_OWNER.name} leads the people responsible for your support tickets, systems and security. He stays involved from the first assessment through key decisions about your technology.`}
      breadcrumbs={[{ label: "About" }, { label: "Team" }]}
      actions={
        <div className="flex flex-col gap-3 sm:flex-row">
          <HeroActions
            primary={{ label: "Book a 30-minute call", href: "/book" }}
            secondary={phoneAction(`Call ${PRIMARY_PHONE.display}`)}
          />
        </div>
      }
      // The founder card is the page's only person, so phones show it too (it sat
      // in a desktop-only hero column; Joe, 2026-10-14).
      heroAsideOnMobile
      heroAside={
        <div
          className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] items-stretch overflow-hidden rounded-2xl bg-[#14141e] shadow-xl"
          data-testid="founder-spotlight"
        >
          {photography.founderHeadshot.available && (
            <picture className="relative block min-h-56">
              <source
                srcSet={photography.founderHeadshot.src}
                type="image/webp"
              />
              <img
                src={photography.founderHeadshot.srcJpg}
                alt={photography.founderHeadshot.alt}
                width={768}
                height={1024}
                loading="eager"
                {...({ fetchpriority: "high" } as Record<string, string>)}
                decoding="async"
                className="absolute inset-0 h-full w-full object-cover object-top"
              />
            </picture>
          )}
          <div className="flex flex-col justify-center p-4 sm:min-h-72 sm:p-7">
            <p className="mb-2 font-mono text-xs font-semibold uppercase tracking-[0.18em] text-de-magenta-ink">
              {TEAM_OWNER.role}
            </p>
            <h2 className="mb-2 font-heading text-2xl font-semibold leading-tight text-white sm:text-3xl">
              {TEAM_OWNER.name}
            </h2>
            {TEAM_OWNER.title && (
              <p className="mb-2 text-sm leading-snug text-white/90 sm:text-base" data-testid="text-owner-title">
                {TEAM_OWNER.title}
              </p>
            )}
            <p className="text-sm leading-relaxed text-white/70">
              Chandler, Arizona
            </p>
          </div>
        </div>
      }
    >
      <FactStrip
        label="Team coverage"
        facts={[
          {
            icon: Activity,
            title: "Security alert monitoring",
            text: "Automated security alert monitoring, with alerts triaged by DE technicians during business hours, on plans that include it. 24/7 MDR on Enterprise or as a paid add-on.",
          },
          {
            icon: Clock,
            title: "15-minute response target",
            text: "Our published target for a critical incident, such as an active breach or a system outage.",
          },
          {
            icon: MapPin,
            title: "Chandler, Arizona",
            text: "Local accountability for Phoenix-metro businesses.",
          },
        ]}
      />

      <Chapter tone="paper" seam={false}>
        <Container>
          <ChapterHeader
            tone="paper"
            eyebrow="Who does the work"
            title="Who handles each part of your IT?"
            lede="Your Service Desk owns the ticket. Our founder stays responsible for decisions about your systems, security and service plan."
          />
          <ul className="border-t border-[var(--de-paper-hairline)]">
            {team.map((group) => (
              <li
                key={group.name}
                className="grid gap-5 border-b border-[var(--de-paper-hairline)] py-8 lg:grid-cols-12 lg:gap-14"
              >
                <div className="flex items-center gap-4 lg:col-span-4">
                  <IconWell icon={group.icon} size="md" surface="light" />
                  <h3 className="font-heading text-xl font-semibold text-[#1A1228]">
                    {group.name}
                  </h3>
                </div>
                <div className="lg:col-span-8">
                  <p className="max-w-[60ch] text-base leading-relaxed text-[#3A3448]">
                    {group.description}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </Container>
      </Chapter>

      <Chapter tone="well">
        <Container>
          <ChapterHeader
            tone="well"
            eyebrow="Credentials"
            title="Credentials you can check"
            lede="If a vendor review calls for proof, ask us for a link to the issuer’s record."
          />
          <VerifiedCredentials />
        </Container>
      </Chapter>

      <ClosingCta
        tone="surface"
        title="Talk through your IT setup."
        lede="Start with a free 30-minute conversation. We’ll explain what an assessment covers before you decide."
        primary={{
          label: CTA.primary,
          href: "/book",
          testId: "button-conversion-assessment",
        }}
      />
    </PageTemplate>
  );
}
