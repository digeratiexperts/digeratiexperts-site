import { useSearch } from "wouter";
import { BookingEstimate } from "./EstimateSummary";
import { journeyContext, readEstimate } from "./estimateJourney";
import { PageTemplate } from "@/components/PageTemplate";
import { Phone } from "lucide-react";
import { useSEO } from "@/hooks/useSEO";
import { ZohoBookingWidget } from "@/components/ZohoBookingWidget";
import { PRIMARY_PHONE, phoneAction, hasPublicPhone } from "@/data/companyContact";
import { Chapter, Container, Eyebrow, HeroActions } from "@/components/site/chapters";
import { CANONICAL_CSRA_ONE_TIME } from "@shared/canonicalCsra";
import { normalizeSolutionReference } from "@shared/solutionReference";
import { SituationContinuityStrip } from "@/components/SituationContinuityStrip";
import { useAnonymousSituation } from "@/lib/anonymousSituation";
import { PhoneLink } from "@/components/PhoneLink";
import { BookingStateGate } from "@/components/store/StoreStateBlocklistNotice";

/* Campaign framing (client/src/data/campaigns.ts): the booking is a no-obligation
 * working session; the documented Cyber Security Risk Assessment is a scoped
 * product at the canonical price when it is the right next step. */
const CSRA_PRICE = `$${CANONICAL_CSRA_ONE_TIME.toLocaleString("en-US")}`;

const expectations = [
  { title: "Your priorities", text: "Tell us what is slowing your team down or keeping you up at night." },
  { title: "Your existing IT", text: "We’ll discuss the people, locations and systems you need us to support." },
  { title: "The next decision", text: "We’ll explain the scope, fees and timing so you can decide whether to go ahead." },
];

export default function BookingPage() {
  // A buyer arriving from the Store's confirmation carries their reference (`/book?ref=DE-XXXXXX`).
  const params = new URLSearchParams(useSearch());
  const reference = normalizeSolutionReference(params.get("ref") ?? "");
  const context = journeyContext(params);
  const estimate = readEstimate(params);
  const situation = useAnonymousSituation();
  useSEO({
    title: "Book a Free 30-Minute IT Consultation",
    description:
      "Talk to Digerati Experts about your IT needs, compare plans and decide whether a Cyber Risk Assessment makes sense for your business.",
    canonical: "/book",
  });

  return (
    <PageTemplate
      layout="chapters"
      eyebrow="Free 30-minute consultation"
      title={context.query ? context.heading : estimate ? "Let’s review your estimate." : context.heading}
      subtitle={context.focus || "Tell us where you need help. We’ll explain what we can do, what it costs and where to start."}
      showBackButton={false}
      actions={
        <div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <HeroActions
              primary={{ label: "Choose a time", href: "#schedule" }}
              secondary={phoneAction(`Call ${PRIMARY_PHONE.display}`)}
            />
          </div>
          <p className="mt-4 max-w-xl text-sm leading-relaxed text-[#504d55]">
            No obligation. Booking the call does not purchase the separate {CSRA_PRICE} Cyber Risk Assessment.
          </p>
        </div>
      }
    >
      <Chapter tone="paper" seam={false} id="schedule" className="scroll-mt-24">
        <Container>
          <div className="grid gap-10 lg:grid-cols-12 lg:gap-14">
            <div className="lg:col-span-8">
              {estimate && <BookingEstimate value={estimate} context={context.query} />}
              {situation ? (
                <SituationContinuityStrip situation={situation} door="booking" tone="paper" className="mb-4" />
              ) : null}
              {reference ? (
                <p
                  className="mb-4 rounded-xl border border-[var(--de-paper-hairline)] bg-white px-5 py-4 text-base text-[#3A3448]"
                  data-testid="booking-reference"
                >
                  Reference <span className="font-mono font-semibold tracking-wide text-[#1A1228]">{reference}</span>. Mention it when
                  you book.
                </p>
              ) : null}
              <BookingStateGate tone="paper">
                <ZohoBookingWidget
                  instanceId="page"
                  className="overflow-hidden rounded-xl border border-[var(--de-paper-hairline)] bg-white"
                />
              </BookingStateGate>
            </div>

            <aside className="space-y-10 lg:col-span-4">
              <section>
                <Eyebrow tone="paper" className="mb-3">
                  The call
                </Eyebrow>
                <h2 className="font-heading text-xl font-semibold text-[#1A1228]">What we’ll cover</h2>
                <ol className="mt-4 border-t border-[var(--de-paper-hairline)]">
                  {expectations.map((item, i) => (
                    <li key={item.title} className="border-b border-[var(--de-paper-hairline)] py-4">
                      <span className="font-mono text-xs font-semibold tracking-[0.16em] text-de-magenta-paper-ink">
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      <p className="mt-1 font-heading text-base font-semibold text-[#1A1228]">{item.title}</p>
                      <p className="mt-1 text-sm leading-relaxed text-[#3A3448]">{item.text}</p>
                    </li>
                  ))}
                </ol>
              </section>

              {hasPublicPhone() && (
                <section className="border-t border-[var(--de-paper-hairline)] pt-8">
                  <h2 className="font-heading text-xl font-semibold text-[#1A1228]">Prefer to call?</h2>
                  <PhoneLink
                    className="mt-2 flex min-h-11 items-center gap-3 font-semibold text-[#1A1228] transition-colors hover:text-de-magenta-paper-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ec4899]"
                    data-testid="link-phone-booking"
                  >
                    <Phone className="h-5 w-5 text-de-magenta-paper-ink" aria-hidden="true" />
                    <span className="text-lg">{PRIMARY_PHONE.display}</span>
                  </PhoneLink>
                </section>
              )}

              <section className="border-t border-[var(--de-paper-hairline)] pt-8">
                <h2 className="font-heading text-xl font-semibold text-[#1A1228]">What costs money?</h2>
                <p className="mt-3 text-sm leading-relaxed text-[#3A3448]">
                  The first call is free and carries no obligation. The documented Cyber Security Risk Assessment
                  is a separate, one-time {CSRA_PRICE} service. You decide whether to proceed.
                  Managed plans require an assessment before final pricing.
                </p>
                <a className="mt-3 inline-flex min-h-11 items-center text-sm font-semibold text-[#a00049] underline underline-offset-4"
                  href="/resources/reports/cyber-risk-assessment-sample">
                  Preview a sample assessment
                </a>
              </section>
            </aside>
          </div>
        </Container>
      </Chapter>
    </PageTemplate>
  );
}
