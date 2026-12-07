import { PageTemplate } from "@/components/PageTemplate";
import { Chapter, Container, ClosingCta, CheckList, Eyebrow, FactStrip, HeroActions } from "@/components/site/chapters";
import { useSEO } from "@/hooks/useSEO";
import { PRIMARY_PHONE, phoneAction, hasPublicPhone } from "@/data/companyContact";
import { CTA } from "@/lib/ctaCopy";
import {
  PUBLIC_GUARANTEE_BADGE,
  PUBLIC_GUARANTEE_FOOTNOTE,
  PUBLIC_GUARANTEE_FULL,
  PUBLIC_GUARANTEE_TITLE,
} from "@shared/publicGuarantee";

export default function Guarantee() {
  useSEO({
    title: PUBLIC_GUARANTEE_TITLE,
    description: PUBLIC_GUARANTEE_FULL,
    canonical: "/about/guarantee",
  });

  const em = "font-semibold text-de-magenta-paper-ink";
  const strong = "font-semibold text-[#1A1228]";

  return (
    <PageTemplate
      layout="chapters"
      eyebrow="About · Guarantee"
      title={PUBLIC_GUARANTEE_TITLE}
      subtitle="On managed services, as written in MSA Section 6.5."
      breadcrumbs={[{ label: "About" }, { label: "Guarantee" }]}
      actions={
        <div className="flex flex-col gap-3 sm:flex-row">
          <HeroActions
            primary={{ label: CTA.primary, href: "/book" }}
            secondary={{ label: "Client Bill of Rights", href: "/about/client-bill-of-rights" }}
          />
        </div>
      }
      heroAside={
        <div
          className="flex flex-col items-center justify-center rounded-xl border border-[var(--de-hairline)] bg-de-raised px-8 py-10 text-center"
          data-testid="guarantee-badge"
        >
          <div className="font-heading text-5xl font-semibold leading-none tracking-[-0.03em] text-white">30 days</div>
          <div className="mt-4 font-mono text-sm font-semibold uppercase tracking-[0.18em] text-de-magenta-ink">
            {PUBLIC_GUARANTEE_BADGE}
          </div>
          <p className="mt-4 text-left text-xs leading-relaxed text-white/65">{PUBLIC_GUARANTEE_FOOTNOTE}</p>
        </div>
      }
    >
      <FactStrip
        label="The guarantee at a glance"
        facts={[
          { title: "30 days", text: "From the start of your first managed-services Order Form" },
          { title: "100% refund", text: "Of managed-service and DE onboarding/setup fees for those 30 days, within 14 days" },
          { title: "Managed-service fees only", text: "Hardware, kits, store purchases and other exclusions apply" },
        ]}
      />

      <Chapter tone="paper" seam={false}>
        <Container>
          <div className="grid gap-10 lg:grid-cols-12 lg:gap-14">
            <div className="lg:col-span-4">
              <Eyebrow tone="paper" className="mb-4">
                In writing
              </Eyebrow>
              <h2 className="font-heading text-3xl font-semibold leading-tight tracking-[-0.02em] text-[#1A1228]">
                The guarantee, in full
              </h2>
            </div>
            <div className="lg:col-span-8">
              <p className="max-w-[68ch] text-lg leading-relaxed text-[#3A3448]">
                We stand behind the managed services we deliver. The terms below are the complete public
                statement of the guarantee, matching{" "}
                <span className={em}>MSA Section 6.5</span>.
              </p>

              <div className="mt-8 max-w-[68ch] rounded-xl border border-[var(--de-paper-hairline)] border-l-4 border-l-[#D3126A] bg-white p-6 md:p-8">
                <p className="leading-relaxed text-[#1A1228]">{PUBLIC_GUARANTEE_FULL}</p>
                <p className="mt-5 leading-relaxed text-[#3A3448]">
                  We put our <span className={strong}>own managed-service fees</span> on the line in writing
                  because we are confident in the support we deliver. Ask any IT firm you are comparing
                  whether they will do the same, in writing, with the same conditions disclosed.
                </p>
              </div>

              <div className="mt-10">
                <CheckList
                  tone="paper"
                  items={[
                    "Cancel within 30 days after your first managed-services Order Form starts",
                    "Refund of 100% of managed-service fees and DE onboarding/setup fees for those 30 days, within 14 days",
                    "Covers managed-service fees only; exclusions are listed above",
                    "One per client and affiliates. See MSA Section 6.5",
                  ]}
                />
              </div>
            </div>
          </div>
        </Container>
      </Chapter>

      <ClosingCta
        tone="well"
        eyebrow="Talk to us"
        title={`${hasPublicPhone() ? "Call" : "Talk to"} us today to see what Elite IT & Cybersecurity is all about`}
        showPhone={false}
        primary={phoneAction(PRIMARY_PHONE.display, "link-phone") ?? { label: "Contact us", href: "/contact", testId: "link-contact" }}
        secondary={{ label: "Client Bill of Rights", href: "/about/client-bill-of-rights", testId: "link-bill-of-rights" }}
      />
    </PageTemplate>
  );
}