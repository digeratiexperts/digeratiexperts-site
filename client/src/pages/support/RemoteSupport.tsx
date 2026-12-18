import { PageTemplate } from "@/components/PageTemplate";
import { Shield, Monitor, Phone } from "lucide-react";
import { useSEO } from "@/hooks/useSEO";
import { PRIMARY_PHONE } from "@/data/companyContact";
import { REMOTE_SUPPORT_HREF } from "@/lib/portalUrls";
import {
  Chapter,
  Container,
  ChapterHeader,
  ClosingCta,
  CheckList,
  HeroActions,
  HeroFacts,
  StepRail,
} from "@/components/site/chapters";
import { PhoneLink } from "@/components/PhoneLink";

export default function RemoteSupport() {
  useSEO({
    title: "Remote Support | Digerati Experts",
    description:
      "Secure remote assistance from Digerati Experts technicians. Join a remote support session, open a ticket, or call support.",
    canonical: "/support/remote-support",
  });

  const features = [
    { icon: Shield, title: "Check the invitation", points: [
      "Use the session code or link from the technician you contacted.",
      "If someone called unexpectedly, stop and call Digerati Experts directly.",
      "Keep passwords and one-time verification codes private.",
    ] },
    { icon: Monitor, title: "Prepare your screen", points: [
      "Close private records, inboxes and unrelated applications.",
      "Keep the affected device nearby and describe what you were trying to do.",
      "Ask the technician to explain each permission before you approve it.",
    ] },
  ];

  const steps = [
    { title: "Contact support", text: "Open a ticket or call our team to arrange a session." },
    { title: "Confirm your technician", text: "Use the session details from the technician you contacted. Never grant access to an unexpected caller." },
    { title: "Review the fix", text: "Test the affected task together and disconnect when you’re finished." },
  ];

  return (
    <PageTemplate
      layout="chapters"
      eyebrow="Support · Remote Support"
      title="Join a remote session."
      subtitle="Only join a session you arranged with a Digerati Experts technician. If you received an unexpected invitation, call us first."
      breadcrumbs={[{ label: "Support", href: "/about/support" }, { label: "Remote Support" }]}
      actions={
        <div className="flex flex-col flex-wrap gap-3 sm:flex-row">
          <HeroActions
            primary={{ label: "Join in Zoho Assist", href: REMOTE_SUPPORT_HREF, testId: "button-zoho-assist-hero" }}
            secondary={{ label: "Open a ticket", href: "/support/submit-ticket" }}
          />
          <PhoneLink className="inline-flex min-h-11 items-center justify-center font-semibold text-[#a00049] underline underline-offset-4 lg:hidden">
            Call {PRIMARY_PHONE.display}
          </PhoneLink>
        </div>
      }
      heroAside={
        <HeroFacts
          title="Which option should I use?"
          rows={[
            { label: "Have a code", value: "Join the session in Zoho Assist" },
            { label: "No appointment", value: "Open a support ticket first" },
            { label: "Urgent outage", value: <PhoneLink className="underline underline-offset-4">Call {PRIMARY_PHONE.display}</PhoneLink> },
          ]}
        />
      }
    >
      <Chapter tone="well" seam={false}>
        <Container>
          <ChapterHeader
            tone="well"
            eyebrow="Before connecting"
            title="Stay in control of what you share."
            lede="Check who you’re speaking with and what will be visible on your screen."
          />
          <ul className="grid gap-4 md:grid-cols-2 md:gap-5">
            {features.map((feature) => (
              <li key={feature.title} className="rounded-xl border border-[var(--de-hairline)] bg-de-raised p-6">
                <feature.icon className="mb-4 h-5 w-5 text-de-magenta-ink" aria-hidden="true" />
                <h3 className="mb-4 font-heading text-lg font-semibold text-white">{feature.title}</h3>
                <CheckList tone="well" columns={1} items={feature.points} />
              </li>
            ))}
          </ul>
        </Container>
      </Chapter>

      <Chapter tone="paper">
        <Container>
          <ChapterHeader tone="paper" eyebrow="Process" title="From request to disconnect" />
          <StepRail tone="paper" steps={steps} />
        </Container>
      </Chapter>

      <ClosingCta
        tone="well"
        eyebrow="Remote support"
        title="Ready to connect?"
        lede="Use the code your technician provided. If you have trouble joining, call us or open a ticket."
        showPhone={false}
        primary={{ label: "Join in Zoho Assist", href: REMOTE_SUPPORT_HREF, testId: "button-zoho-assist-remote" }}
        secondary={{ label: "Open a ticket", href: "/support/submit-ticket", testId: "button-submit-ticket-remote" }}
      />
      <Chapter tone="well" compact seam={false}>
        <Container>
          <PhoneLink
            className="inline-flex min-h-11 items-center gap-2 font-semibold text-white underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ec4899]"
            data-testid="button-call-remote"
          >
            <Phone className="h-5 w-5" aria-hidden="true" />
            Call {PRIMARY_PHONE.display}
          </PhoneLink>
        </Container>
      </Chapter>
    </PageTemplate>
  );
}
