import { useState } from "react";
import { ChevronRight } from "lucide-react";
import { Link } from "wouter";
import { PageTemplate } from "@/components/PageTemplate";
import { useSEO } from "@/hooks/useSEO";
import { ClosingCta } from "@/components/site/chapters";
import { industryStories } from "./industryStories";
import "./directory.css";

const sectors = Object.entries(industryStories);

const focusAreas = [
  { label: "All industries", show: sectors.map(([slug]) => slug) },
  { label: "Account access", show: ["accounting-finance", "nonprofits", "professional-services"] },
  { label: "Payment changes", show: ["law-firms", "real-estate"] },
  { label: "System outages", show: ["healthcare", "animal-hospitals"] },
] as const;

export default function IndustriesIndex() {
  const [filter, setFilter] = useState(0);
  const visible = sectors.filter(([slug]) => focusAreas[filter].show.some(item => item === slug));
  useSEO({
    title: "Industries We Serve",
    description: "Explore managed IT and cybersecurity for Arizona law, healthcare, veterinary, finance, real estate, nonprofit and professional services teams.",
    canonical: "/industries",
  });
  return (
    <PageTemplate
      layout="chapters"
      title="IT by industry"
      subtitle="Each guide follows one illustrative scenario. See who takes the first call, what they check and how the team knows the issue is resolved."
      breadcrumbs={[{ label: "Industries" }]}
      actions={
        <div className="fields-filter">
          <h2>Find a scenario</h2>
          <div role="group" aria-label="Filter scenarios by topic">
            {focusAreas.map(({ label }, i) => (
              <button type="button" key={label} aria-controls="fields" aria-pressed={filter === i}
                onClick={() => setFilter(i)}>{label}<span aria-hidden="true">{focusAreas[i].show.length}</span></button>
            ))}
          </div>
          <span role="status" className="sr-only">Showing {visible.length} scenarios.</span>
        </div>
      }
      heroAsideOnMobile
      heroAside={
        <nav className="industry-directory" id="fields" aria-label="Industries" data-testid="section-industries">
          <ul>
            {visible.map(([slug, { name, headline }]) => (
              <li key={slug}>
                <Link href={"/industries/" + slug}>
                  <strong>{name}</strong>
                  <span>{headline}</span>
                  <ChevronRight aria-hidden="true" size={22} />
                </Link>
              </li>
            ))}
          </ul>
          <Link className="industry-plans" href="/pricing">Compare plans and pricing</Link>
        </nav>
      }
    >
      <ClosingCta
        title="Work in another field?"
        lede="Bring a question about your own business to a free, 30-minute call."
        primary={{ label: "Book a 30-minute call", href: "/book" }}
      />
    </PageTemplate>
  );
}
