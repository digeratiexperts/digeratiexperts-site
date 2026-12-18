import { Calendar, Clock, MapPin, ShieldCheck, Video } from "lucide-react";
import { SiGoogle } from "react-icons/si";
import { PageTemplate } from "@/components/PageTemplate";
import {
  Chapter,
  Container,
  ClosingCta,
  HeroActions,
  buttonSecondary,
} from "@/components/site/chapters";
import { useSEO } from "@/hooks/useSEO";
import { CTA } from "@/lib/ctaCopy";
import { COMPANY, PRIMARY_PHONE, hasPublicPhone } from "@/data/companyContact";
import { PhoneLink } from "@/components/PhoneLink";

const calendars = [
  { href: "https://calendar.google.com", label: "Google Calendar", testId: "button-google-calendar", icon: "google" },
  { href: "https://outlook.live.com/calendar", label: "Outlook Calendar", testId: "button-outlook-calendar", icon: "cal" },
  { href: "https://www.icloud.com/calendar", label: "iCloud Calendar", testId: "button-apple-calendar", icon: "cal" },
] as const;

export default function ThankYouSuccess() {
  useSEO({
    title: "Thank You",
    description:
      "Thank you for contacting Digerati Experts. We will be in touch shortly to discuss your IT and cybersecurity needs.",
    noIndex: true,
  });

  return (
    <PageTemplate
      layout="chapters"
      title="Thank you."
      subtitle="Your form has been successfully submitted. Our team will review it and get back to you shortly."
      breadcrumbs={[{ label: "Contact", href: "/contact" }, { label: "Thank You" }]}
      showBackButton={false}
    >
      <p className="sr-only" data-testid="text-thank-you-title">
        Thank You!
      </p>
      <p className="sr-only" data-testid="text-thank-you-message">
        Your form has been successfully submitted. Our team will review it and get back to you shortly.
      </p>

      <Chapter tone="paper" seam={false} pattern="none" className="action-thanks">
        <Container>
          <div className="grid gap-10 lg:grid-cols-12 lg:gap-14">
            <section className="lg:col-span-6">
              <h2 className="font-heading text-3xl font-semibold leading-tight tracking-[-0.02em] text-[#1A1228] md:text-4xl">
                What happens next?
              </h2>
              <div className="mt-6 max-w-[60ch] space-y-3 text-lg leading-relaxed text-[#3A3448]">
                <p>We’ll review your message and contact you. If you prefer to choose a time, schedule a private session with a cybersecurity consultant.</p>
                <p>We’ll discuss how to protect your business and where to start.</p>
                <p>
                  We will confirm the assessment’s{" "}
                  <strong className="text-de-magenta-paper-ink">scope, deliverables and fees</strong> before work begins.
                </p>
              </div>
            </section>

            <section className="lg:col-span-6">
              <div className="rounded-xl border border-[var(--de-paper-hairline)] bg-white p-6 md:p-8">
                <h3 className="font-heading text-xl font-semibold text-[#1A1228]">Schedule Your Consultation</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#3A3448]">
                  Thank you for your interest. Click below to book a time that works for you.
                  {hasPublicPhone() && (
                    <>
                      <br />
                      Call our office at{" "}
                      <PhoneLink className="font-medium text-de-magenta-paper-ink underline underline-offset-4">{PRIMARY_PHONE.display}</PhoneLink>{" "}
                      if you have any questions.
                    </>
                  )}
                </p>

                <ul className="my-6 space-y-3 border-y border-[var(--de-paper-hairline)] py-5 text-sm text-[#1A1228]">
                  <li className="flex items-center gap-3">
                    <Clock className="h-4 w-4 text-de-magenta-paper-ink" aria-hidden="true" />
                    30 Minutes
                  </li>
                  <li className="flex items-center gap-3">
                    <Video className="h-4 w-4 text-de-magenta-paper-ink" aria-hidden="true" />
                    Video Conference or Phone Call
                  </li>
                  <li className="flex items-center gap-3">
                    <MapPin className="h-4 w-4 text-de-magenta-paper-ink" aria-hidden="true" />
                    America/Phoenix (MST)
                  </li>
                </ul>

                <HeroActions
                  tone="paper"
                  primary={{ label: "Choose a time", href: "/book", testId: "button-book-consultation" }}
                />

                <details className="action-calendar">
                  <summary>Already have an appointment?</summary>
                  <p>Use the details in your appointment email to add it to your calendar.</p>
                  <div className="flex flex-wrap gap-3">
                  {calendars.map((c) => (
                    <a key={c.testId} href={c.href} className={buttonSecondary("paper")} data-testid={c.testId}>
                      {c.icon === "google" ? (
                        <SiGoogle className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <Calendar className="h-4 w-4" aria-hidden="true" />
                      )}
                      {c.label}
                    </a>
                  ))}
                  </div>
                </details>
              </div>
            </section>
          </div>
        </Container>
      </Chapter>

      <Chapter tone="well" compact>
        <Container>
          <ul className="flex flex-wrap items-center gap-4">
            <li>
              <a
                href={COMPANY.mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex min-h-11 items-center gap-3 rounded-lg border border-[var(--de-hairline)] bg-de-raised px-4 py-3 transition-colors hover:border-white/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ec4899]"
                data-testid="link-thank-you-reviews"
              >
                <SiGoogle className="h-5 w-5 text-white" aria-hidden="true" />
                <span>
                  <span className="block text-xs font-semibold text-white">Read us on Google</span>
                  <span className="block text-xs text-white/65 underline">Our Google Business Profile</span>
                  <span className="sr-only">(opens in a new tab)</span>
                </span>
              </a>
            </li>
            <li>
              <a
                href="/about/guarantee"
                className="flex min-h-11 items-center gap-3 rounded-lg border border-[var(--de-hairline)] bg-de-raised px-4 py-3 transition-colors hover:border-white/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ec4899]"
                data-testid="link-thank-you-guarantee"
              >
                <ShieldCheck className="h-5 w-5 text-white" aria-hidden="true" />
                <span>
                  <span className="block text-xs font-semibold text-white">30-day money-back guarantee on managed-service fees*</span>
                  <span className="block text-xs text-white/65 underline">Managed-service fees only. See MSA Section 6.5.</span>
                </span>
              </a>
            </li>
          </ul>
        </Container>
      </Chapter>

      <ClosingCta
        tone="surface"
        title="Book your Cyber Risk Assessment"
        lede="Pick a time. We review identity, endpoints, email, backups, and operating reality — then recommend a fit."
        primary={{ label: CTA.primary, href: "/book", testId: "button-thank-you-assessment" }}
      />
    </PageTemplate>
  );
}
