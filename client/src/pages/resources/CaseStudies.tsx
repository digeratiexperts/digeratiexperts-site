import { PageTemplate } from "@/components/PageTemplate";
import { Badge } from "@/components/ui/badge";
import { ArrowRight, Printer } from "lucide-react";
import { useSEO } from "@/hooks/useSEO";
import { Link } from "wouter";
import { allCaseStudiesForListing, type CaseStudy } from "@/data/caseStudies";
import { CTA } from "@/lib/ctaCopy";
import { Chapter, ClosingCta, Container, FactStrip, HeroActions } from "@/components/site/chapters";
import "./discussion.css";

const examples = [
  {
    sector: "Law firms",
    title: "A settlement wire is due this afternoon.",
    detail: "A reply in a familiar email thread gives your bookkeeper new bank details for the transfer. The approving partner has already signed off on the original payment.",
    prompt: "Who can put the wire on hold, and how would you reach the recipient?",
    record: "trust account review",
    href: "/industries/law-firms#scenario",
  },
  {
    sector: "Healthcare",
    title: "The schedule disappears at opening time.",
    detail: "Patients have arrived. Neither front desk computer can open the schedule, but the phones still work.",
    prompt: "Where would the receptionist find your downtime plan?",
    record: "downtime drill",
    href: "/industries/healthcare#scenario",
  },
  {
    sector: "Accounting",
    title: "A seasonal preparer is leaving today.",
    detail: "Two folders of workpapers still need a reviewer. The preparer is about to turn in the laptop.",
    prompt: "Who takes over the files before IT closes the account?",
    record: "seasonal access log",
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
        : "Bring one of these fictional situations to your next staff meeting. Agree on the first call you’d make, then compare your answer with the sample record."}
      breadcrumbs={[{ label: "Resources", href: "/resources" }, { label: "Case Studies" }]}
      layout="chapters"
      actions={hasPublished
        ? <HeroActions primary={{ label: CTA.primary, href: "/book" }} />
        : <>
            <HeroActions primary={{ label: "Choose a scenario", href: "#examples" }} />
            <button className="print-discussion" type="button" onClick={() => window.print()}>
              <Printer size={18} aria-hidden="true" />Print discussion guide
            </button>
          </>}
    >
      {hasPublished && <FactStrip facts={focusAreas} label="Industries covered" />}

      <Chapter tone="well" seam={false} pattern="none">
        <Container>
          {!hasPublished && (
            <section id="examples" aria-labelledby="examples-title" className="case-discussion" data-testid="case-studies-empty">
              <header>
                <h2 id="examples-title">Team discussion guide</h2>
                <p>These examples are fictional. We publish client stories only with written permission.</p>
              </header>
              <div className="case-prompts">
                {examples.map(({ sector, title, detail, prompt, record, href }) => (
                  <article key={href}>
                    <p className="case-field">{sector}</p>
                    <h3>{title}</h3>
                    <p>{detail}</p>
                    <p className="case-question">{prompt}</p>
                    <Link href={href}>View the {record} <ArrowRight size={18} aria-hidden="true" /></Link>
                  </article>
                ))}
              </div>
              <div className="case-links">
                <Link href="/industries">Industries we serve</Link>
                <Link href="/about/client-bill-of-rights">Client Bill of Rights</Link>
                <Link href="/resources/reports/cyber-risk-assessment-sample">Sample assessment report</Link>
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
