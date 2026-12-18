import { ArrowRight } from "lucide-react";
import { Link } from "wouter";
import { PageTemplate } from "@/components/PageTemplate";
import { useSEO } from "@/hooks/useSEO";
import { ClosingCta, Container, HeroActions } from "@/components/site/chapters";
import "./industries.css";

const sectors = [
  ["law", "law-firms", "Law firms", "Walk through a change to settlement instructions and see how a firm can document the decision."],
  ["accounting", "accounting-finance", "Accounting and finance", "Follow a seasonal preparer’s last day from the final workpaper to the access review."],
  ["healthcare", "healthcare", "Healthcare practices", "Rehearse the first few minutes of a scheduling outage with your front desk."],
  ["property", "real-estate", "Real estate", "See what happens when a buyer receives an unexpected link before closing."],
  ["nonprofits", "nonprofits", "Nonprofits", "Close out volunteer access and account for donor records after a fundraiser."],
  ["veterinary", "animal-hospitals", "Veterinary practices", "Trace an imaging issue from a treatment room through two software vendors."],
] as const;

export default function IndustriesIndex() {
  useSEO({
    title: "Industries We Serve",
    description: "Explore managed IT and cybersecurity for Arizona law, healthcare, veterinary, finance, real estate, nonprofit and professional services teams.",
    canonical: "/industries",
  });
  return (
    <PageTemplate
      layout="chapters"
      eyebrow="Arizona businesses and nonprofits"
      title="IT built around your work."
      subtitle="Choose your field to explore an everyday technology problem, see a sample response and take a checklist back to your team."
      breadcrumbs={[{ label: "Industries" }]}
      actions={<HeroActions primary={{ label: "Find your industry", href: "#fields" }} secondary={{ label: "Compare plans", href: "/pricing" }} />}
    >
      <section className="sector-index" id="fields" aria-label="Industries" data-testid="section-industries">
        <Container>
          <ul>
            {sectors.map(([image, slug, title, detail]) => (
              <li key={slug}>
                <Link href={"/industries/" + slug}>
                  <img src={"/de-studio/sector-" + image + ".webp"} width={720} height={480} alt="" loading="lazy" />
                  <h2>{title}</h2>
                  <p>{detail}</p>
                  <span className="sector-link">Explore the example <ArrowRight size={18} aria-hidden="true" /></span>
                </Link>
              </li>
            ))}
            <li className="sector-professional">
              <Link href="/industries/professional-services">
                <h2>Professional services</h2>
                <p>Protect project files, manage remote access and support teams across client sites.</p>
                <span className="sector-link">Explore professional services <ArrowRight size={18} aria-hidden="true" /></span>
              </Link>
            </li>
          </ul>
        </Container>
      </section>
      <ClosingCta
        title="Work in another field?"
        lede="Tell us about the work your business depends on. The first 30-minute conversation is free, with no obligation."
        primary={{ label: "Book a 30-minute call", href: "/book" }}
      />
    </PageTemplate>
  );
}
