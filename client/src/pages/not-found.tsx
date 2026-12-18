import { useState } from "react";
import { searchPages } from "@/approved/searchIndex";
import { Link } from "wouter";
import "./recovery.css";
import { useLocation } from "wouter";
import { PageTemplate } from "@/components/PageTemplate";
import {
  HeroActions,
} from "@/components/site/chapters";
import { useSEO } from "@/hooks/useSEO";
import { CTA } from "@/lib/ctaCopy";
import {
  isMarketingFallbackPath,
  MarketingRouteFallback,
} from "@/pages/MarketingRouteFallback";

export function NotFoundPage() {
  const [query, setQuery] = useState("");
  const matches = query.trim() ? searchPages(query).slice(0, 5) : [];
  useSEO({
    title: "404 - Page Not Found",
    description:
      "The page you are looking for could not be found. Return to the Digerati Experts homepage for managed IT and cybersecurity services.",
    noIndex: true,
  });

  return (
    <PageTemplate
      layout="chapters"
      eyebrow="Error 404"
      title="Page not found"
      subtitle="The address may have changed. Search for a page or choose a destination."
      showBackButton={false}
      heroAsideOnMobile
      heroAside={
        <section className="page-recovery">
          <label htmlFor="recover-page">Search Digerati Experts</label>
          <input type="search" id="recover-page" placeholder="Try backups or pricing" value={query} onChange={e=>setQuery(e.target.value)} />
          <div aria-live="polite">
            {query.trim() && !matches.length && <p>No matching pages. Try another term or <Link href="/contact">contact us</Link>.</p>}
            {matches.map(item=><Link key={item.href} href={item.href}>{item.title}</Link>)}
          </div>
          {!query.trim() && <nav aria-label="Popular destinations">
            <Link href="/solutions">Managed IT and security</Link>
            <Link href={CTA.secondaryHref}>Plans and pricing</Link>
            <Link href="/book">Get an assessment</Link>
            <Link href="/contact">Contact Digerati Experts</Link>
          </nav>}
        </section>
      }
      actions={
        <div className="flex flex-col gap-3 sm:flex-row">
          <HeroActions
            primary={{ label: "Back to Home", href: "/" }}
            secondary={{ label: "Get support", href: "/support/knowledge-base" }}
          />
        </div>
      }
    >
      {null}
    </PageTemplate>
  );
}

/**
 * App.tsx intentionally keeps its current routing unchanged while stale PR #59
 * is ported. Recognized campaign/resource URLs are dispatched here with a real
 * Wouter route context; every other unmatched URL remains the actual 404 page.
 */
export default function NotFound() {
  const [location] = useLocation();

  if (isMarketingFallbackPath(location)) {
    return <MarketingRouteFallback />;
  }

  return <NotFoundPage />;
}
