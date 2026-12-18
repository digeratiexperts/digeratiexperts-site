import { PageTemplate } from "@/components/PageTemplate";
import { Badge } from "@/components/ui/badge";
import { ArrowRight } from "lucide-react";
import { useSEO } from "@/hooks/useSEO";
import { Link } from "wouter";
import { allCaseStudiesForListing, type CaseStudy } from "@/data/caseStudies";
import { CTA } from "@/lib/ctaCopy";
import { Chapter, ClosingCta, Container, FactStrip, HeroActions } from "@/components/site/chapters";

const examples = [
  {
    sector: "Law firms",
    title: "A last-minute change to a settlement wire",
    detail: "Follow the bookkeeper, matter lead and approving partner as they check new bank details and log the decision.",
    image: "/de-studio/sector-law.webp",
    href: "/industries/law-firms#scenario",
  },
  {
    sector: "Healthcare",
    title: "A scheduling outage at opening time",
    detail: "Walk through a front desk drill, from the first failed sign-in to checking appointments after service returns.",
    image: "/de-studio/sector-healthcare.webp",
    href: "/industries/healthcare#scenario",
  },
  {
    sector: "Accounting",
    title: "A seasonal tax preparer’s last day",
    detail: "Trace the handoff of unfinished returns, the removal of account access and the return of the firm’s equipment.",
    image: "/de-studio/sector-accounting.webp",
    href: "/industries/accounting-finance#scenario",
  },
];

const focusAreas = [
  { title: "Healthcare", text: "HIPAA & patient data" },
  { title: "Legal", text: "Ransomware recovery" },
  { title: "Accounting", text: "Insurance controls" },
  { title: "Industry", text: "OT & wire fraud" },
];

function StatusBadge({ study }: { study: CaseStudy }) {
  if (study.status === "published") {
    return <Badge className="border border-de-hairline bg-de-bg text-de-accent-ink">Approved client story</Badge>;
  }
  return <Badge className="border border-de-hairline bg-transparent text-white/70">Industry framework</Badge>;
}

const labelClass = "font-mono text-xs font-semibold uppercase tracking-[0.16em] text-de-accent-ink";

export default function CaseStudies() {
  const caseStudies = allCaseStudiesForListing();
  const hasPublished = caseStudies.some((c) => c.status === "published");
  useSEO({
    title: hasPublished ? "Client Case Studies" : "Worked Examples for Arizona Businesses",
    description: hasPublished
      ? "Arizona client case studies from Digerati Experts — challenge, approach, and outcome by industry."
      : "Walk through three fictional scenarios involving a settlement wire, a scheduling outage and a seasonal employee’s last day.",
    canonical: "/resources/case-studies",
  });

  return (
    <PageTemplate
      title={hasPublished ? "Case Studies" : "What would your team do?"}
      eyebrow={hasPublished ? "Client stories" : "Worked examples"}
      subtitle={hasPublished
        ? "Real Arizona engagements, published only with the client’s sign-off."
        : "Pick a decision your team could face. Follow the people involved and see the record they keep at each step."}
      breadcrumbs={[{ label: "Resources", href: "/resources" }, { label: "Case Studies" }]}
      layout="chapters"
      actions={hasPublished
        ? <HeroActions primary={{ label: CTA.primary, href: "/book" }} />
        : <HeroActions primary={{ label: "Explore the examples", href: "#examples" }}
            secondary={{ label: "View a sample report", href: "/resources/reports/cyber-risk-assessment-sample" }} />}
    >
      {hasPublished && <FactStrip facts={focusAreas} label="Industries covered" />}

      <Chapter tone="well" seam={false}>
        <Container>
          {!hasPublished && (
            <section id="examples" aria-labelledby="examples-title" className="scroll-mt-4" data-testid="case-studies-empty">
              <h2 id="examples-title" className="text-3xl font-semibold text-white md:text-4xl">Three worked examples</h2>
              <p className="mt-3 max-w-3xl text-base leading-relaxed text-white/80">
                These fictional exercises use illustrative images. We publish client stories only with written permission.
              </p>
              <ul className="mt-8 grid gap-x-7 gap-y-10 md:grid-cols-3">
                {examples.map(({ sector, title, detail, image, href }) => (
                  <li key={href}>
                    <Link href={href} className="group flex h-full flex-col rounded-lg focus-visible:outline-offset-4">
                      <div className="aspect-[3/2] overflow-hidden rounded-lg">
                        <img src={image} width={768} height={512} loading="lazy" alt=""
                          className="h-full w-full object-cover motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-hover:scale-105" />
                      </div>
                      <span className="mt-5 text-sm font-semibold text-de-magenta-ink">{sector}</span>
                      <h3 className="mt-2 text-2xl font-semibold leading-tight text-white lg:text-3xl">{title}</h3>
                      <p className="mb-3 mt-3 leading-relaxed text-white/80">{detail}</p>
                      <span className="mt-auto inline-flex min-h-11 items-center gap-2 font-semibold text-de-magenta-ink group-hover:underline">
                        Walk through the example <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
              <div className="mt-10 flex flex-wrap gap-x-8 gap-y-3 border-t border-[var(--de-hairline)] pt-5">
                  <Link href="/industries" className="inline-flex min-h-11 items-center gap-2 font-semibold text-de-magenta-ink hover:underline">
                    Industries we serve <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                  <Link href="/about/client-bill-of-rights" className="inline-flex min-h-11 items-center gap-2 font-semibold text-de-magenta-ink hover:underline">
                    Client Bill of Rights <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                  <Link href="/resources/reports/cyber-risk-assessment-sample" className="inline-flex min-h-11 items-center gap-2 font-semibold text-de-magenta-ink hover:underline">
                    See a sample assessment report <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
              </div>
            </section>
          )}

          {hasPublished && (
          <div className="border-t border-[var(--de-hairline)]">
            {caseStudies.map((study) => (
              <article
                key={study.slug}
                className="grid gap-8 border-b border-[var(--de-hairline)] py-10 lg:grid-cols-12 lg:gap-12 lg:py-12"
                data-testid={`case-study-card-${study.slug}`}
              >
                <div className="lg:col-span-5">
                  <div className="flex flex-wrap gap-2">
                    <StatusBadge study={study} />
                    <Badge className="border-0 bg-de-raised text-white/80">{study.industry}</Badge>
                  </div>
                  <h2 className="mt-5 font-heading text-2xl font-semibold leading-tight text-white md:text-3xl">
                    {study.title}
                  </h2>
                  <p className="mt-3 max-w-xl text-base leading-relaxed text-white/70">{study.summary}</p>
                  <Link
                    href={`/resources/case-studies/${study.slug}`}
                    className="group mt-4 inline-flex min-h-11 items-center gap-2 text-base font-semibold text-de-magenta-ink hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ec4899] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--de-bg)]"
                    data-testid={`link-case-study-${study.slug}`}
                  >
                    Read the story
                    <ArrowRight
                      className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </Link>
                </div>
                <dl className="grid gap-x-8 gap-y-7 sm:grid-cols-2 lg:col-span-7">
                  {[
                    ["Challenge", study.challenge],
                    ["Approach", study.approach],
                    ["Outcome", study.outcome],
                  ].map(([label, text]) => (
                    <div key={label}>
                      <dt>
                        <h3 className={labelClass}>{label}</h3>
                      </dt>
                      <dd className="mt-2 text-[0.95rem] leading-relaxed text-white/75">{text}</dd>
                    </div>
                  ))}
                  <div>
                    <dt>
                      <h3 className={labelClass}>Stack</h3>
                    </dt>
                    <dd>
                      <ul className="mt-2 space-y-1.5">
                        {study.stack.map((item) => (
                          <li key={item} className="flex items-start gap-2 text-[0.95rem] text-white/75">
                            <span aria-hidden="true" className="mt-[0.6rem] h-1.5 w-3 shrink-0 rounded-full bg-[#D3126A]" />
                            {item}
                          </li>
                        ))}
                      </ul>
                    </dd>
                  </div>
                </dl>
              </article>
            ))}
          </div>
          )}
        </Container>
      </Chapter>

      <ClosingCta
        tone="paper"
        title="Ready to discuss your environment?"
        lede="Bring a question about your own workflow to a free 30-minute call. We’ll discuss your options and explain what a separate assessment would cover."
        primary={{ label: "Book a 30-minute call", href: "/book", testId: "button-conversion-assessment" }}
      />
    </PageTemplate>
  );
}
