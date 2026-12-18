import { useState } from "react";
import { ChevronRight } from "lucide-react";
import { Link } from "wouter";
import { PageTemplate } from "@/components/PageTemplate";
import { useSEO } from "@/hooks/useSEO";
import { ClosingCta } from "@/components/site/chapters";
import "./directory.css";

const sectors = [
  ["accounting-finance", "Accounting and finance", "Tax portals, seasonal access and client workpapers", "Who closes a preparer’s accounts after their final return?"],
  ["healthcare", "Healthcare practices", "Patient records, scheduling and downtime plans", "How does check-in continue when the schedule disappears?"],
  ["law-firms", "Law firms", "Matter files, remote access and settlement wires", "Who verifies a last-minute change to a settlement wire?"],
  ["nonprofits", "Nonprofits", "Donor records, volunteers and event check-in", "Can volunteers still open a donor list after the event?"],
  ["professional-services", "Professional services", "Project files and access across client sites", "Can a contractor see only the project they joined?"],
  ["real-estate", "Real estate", "Listings, closing documents and payment changes", "What if a buyer receives a second closing link?"],
  ["animal-hospitals", "Veterinary practices", "Imaging, practice software and vendor support", "Who follows a missing image from capture to exam room?"],
] as const;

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
      title="IT built around your work."
      subtitle="Choose your industry or find an example of a problem your team faces. Each guide follows a decision from the first report to the final handoff."
      breadcrumbs={[{ label: "Industries" }]}
      actions={
        <div className="fields-filter">
          <div role="group" aria-label="Find examples by topic">
            {focusAreas.map(({ label }, i) => (
              <button type="button" key={label} aria-controls="fields" aria-pressed={filter === i}
                onClick={() => setFilter(i)}>{label}</button>
            ))}
          </div>
          <span role="status" className="sr-only">Showing {visible.length} industry guides.</span>
        </div>
      }
      heroAsideOnMobile
      heroAside={
        <nav className="industry-directory" id="fields" aria-label="Industries" data-testid="section-industries">
          <ul>
            {visible.map(([slug, title, detail, example]) => (
              <li key={slug}>
                <Link href={"/industries/" + slug}>
                  <strong>{title}</strong>
                  <span>{filter === 0 ? detail : example}</span>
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
        lede="Tell us about the work your business depends on. The first 30-minute conversation is free, with no obligation."
        primary={{ label: "Book a 30-minute call", href: "/book" }}
      />
    </PageTemplate>
  );
}
