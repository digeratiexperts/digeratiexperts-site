import { ArrowRight } from "lucide-react";
import { Link } from "wouter";
import { PageTemplate } from "@/components/PageTemplate";
import { useSEO } from "@/hooks/useSEO";
import { ClosingCta } from "@/components/site/chapters";
import "./directory.css";

const sectors = [
  ["accounting-finance", "Accounting and finance", "Tax portals, seasonal access and client workpapers"],
  ["healthcare", "Healthcare practices", "Patient records, scheduling and downtime plans"],
  ["law-firms", "Law firms", "Matter files, remote access and settlement wires"],
  ["nonprofits", "Nonprofits", "Donor records, volunteers and event check-in"],
  ["professional-services", "Professional services", "Project files and access across client sites"],
  ["real-estate", "Real estate", "Listings, closing documents and payment changes"],
  ["animal-hospitals", "Veterinary practices", "Imaging, practice software and vendor support"],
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
      subtitle="A closing, a filing deadline and a full waiting room each put different demands on your systems. Choose your field to see what we check and how we can help."
      breadcrumbs={[{ label: "Industries" }]}
      actions={<Link className="industry-plans" href="/pricing">Compare plans</Link>}
      heroAsideOnMobile
      heroAside={
        <nav className="industry-directory" id="fields" aria-label="Industries" data-testid="section-industries">
          <ul>
            {sectors.map(([slug, title, detail]) => (
              <li key={slug}>
                <Link href={"/industries/" + slug}>
                  <strong>{title}</strong>
                  <span>{detail}</span>
                  <ArrowRight aria-hidden="true" size={22} />
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      }
    >
      <ClosingCta
        title="Work in another field?"
        lede="Tell us about the work your business depends on. The first 30-minute conversation is free, with no obligation."
        primary={{ label: "Book a 30-minute call", href: "/book" }}
      />
    </PageTemplate>
  );
}
