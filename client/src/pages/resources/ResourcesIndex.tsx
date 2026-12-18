import { useRef, useState } from "react";
import { Link } from "wouter";
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  ClipboardCheck,
  FileCheck,
  Monitor,
  Search,
  Shield,
  X,
  TrendingUp,
} from "lucide-react";
import { PageTemplate } from "@/components/PageTemplate";
import { Chapter, ClosingCta, Container, HeroActions } from "@/components/site/chapters";
import { useSEO } from "@/hooks/useSEO";
import { CTA } from "@/lib/ctaCopy";
import { DocumentFlipbook } from "@/pages/resources/DocumentFlipbook";

const resources = [
  {
    name: "DE Journal",
    href: "/resources/blog",
    description: "Field notes on managed IT, cybersecurity, and Arizona business risk.",
    icon: BookOpen,
  },
  {
    name: "Case Studies",
    href: "/resources/case-studies",
    description: "How Arizona organizations engage DE for security-first IT.",
    icon: TrendingUp,
  },
  {
    name: "Cyber Facts",
    href: "/resources/cyber-facts",
    description: "Check the numbers behind common cybersecurity claims.",
    icon: Shield,
  },
  {
    name: "Security Updates",
    href: "/resources/security-updates",
    description: "Curated threat and vulnerability updates with dates and sources.",
    icon: FileCheck,
  },
  {
    name: "Videos & Webinars",
    href: "/resources/videos",
    description: "Educational sessions for owners, operators, and IT partners.",
    icon: Monitor,
  },
  {
    name: "Downtime Calculator",
    href: "/resources/downtime-calculator",
    description: "Estimate what downtime actually costs your business.",
    icon: BarChart3,
  },
  {
    name: "Security Checklist",
    href: "/resources/security-checklist",
    description: "A practical posture checklist before you talk to any MSP.",
    icon: ClipboardCheck,
  },
  {
    name: "Datasheets",
    href: "/resources/datasheets",
    description: "Downloadable package overviews, checklists, and sample reports.",
    icon: FileCheck,
  },
  {
    name: "Executive briefs",
    href: "/resources/briefs",
    description: "Short guides to cyber risk, recovery, insurance and ProActive plans.",
    icon: BookOpen,
  },
  {
    name: "Document Flipbook",
    href: "/resources#document-flipbook",
    description: "Open a PDF locally in your browser and read it as a responsive digital book.",
    icon: BookOpen,
  },
  {
    name: "Current offers",
    href: "/go",
    description: "Offers and assessments available now",
    icon: Shield,
  },
];

const groups: { title: string; lede: string; hrefs: string[] }[] = [
  {
    title: "Read and learn",
    lede: "Follow security updates and read advice for Arizona businesses.",
    hrefs: [
      "/resources/blog",
      "/resources/case-studies",
      "/resources/cyber-facts",
      "/resources/security-updates",
      "/resources/videos",
    ],
  },
  {
    title: "Tools",
    lede: "Estimate downtime costs, review your security or open a document.",
    hrefs: ["/resources/downtime-calculator", "/resources/security-checklist", "/resources#document-flipbook"],
  },
  {
    title: "Buyer documents",
    lede: "Compare services, read a brief or download a sample report.",
    hrefs: ["/resources/datasheets", "/resources/briefs", "/go"],
  },
];

function ResourceRow({ resource }: { resource: (typeof resources)[number] }) {
  const Icon = resource.icon;
  return (
    <Link href={resource.href} className="library-row">
      <Icon aria-hidden="true" />
      <span>
        <strong>{resource.name}</strong>
        <span>{resource.description}</span>
      </span>
      <ArrowRight aria-hidden="true" />
    </Link>
  );
}

export default function ResourcesIndex() {
  const [query, setQuery] = useState("");
  const search = useRef<HTMLInputElement>(null);
  const words = query.trim().toLowerCase().split(/\s+/);
  const matches = groups.map((group) => ({
    title: group.title,
    lede: group.lede,
    items: group.hrefs.flatMap((href) => {
      const resource = resources.find((item) => item.href === href);
      if (!resource) return [];
      const entry = [group.title, resource.name, resource.description].join(" ").toLowerCase();
      return words.every((word) => entry.includes(word)) ? [resource] : [];
    }),
  })).filter((group) => group.items.length > 0);
  const count = matches.reduce((sum, group) => sum + group.items.length, 0);
  const clear = () => {
    setQuery("");
    search.current?.focus();
  };

  useSEO({
    title: "Resources",
    description:
      "Cybersecurity and managed IT resources from Digerati Experts — journal, case studies, calculators, checklists, and security updates.",
    canonical: "/resources",
  });

  return (
    <PageTemplate
      title="Resources"
      eyebrow="Journal, tools and documents"
      subtitle="Check your security, estimate the cost of downtime or see what a risk assessment covers."
      breadcrumbs={[{ label: "Resources" }]}
      layout="chapters"
      actions={<HeroActions primary={{ label: "Browse resources", href: "#library" }} secondary={{ label: CTA.primary, href: "/book" }} />}
    >
      <Chapter tone="paper" seam={false} pattern="none" id="library" className="studio-library">
        <Container>
          <div className="library-head">
            <h2>Find a resource</h2>
            <div className="library-search" role="search" aria-label="Resource library">
              <Search aria-hidden="true" />
              <input
                type="text"
                inputMode="search"
                aria-label="Filter resources by name or topic"
                aria-controls="resource-results"
                placeholder="Search tools, topics and guides"
                ref={search}
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Escape") clear();
                }}
              />
              {query && (
                <button type="button" onClick={clear} aria-label="Clear resource search">
                  <X aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
          <p role="status" className={query.trim() ? "library-feedback" : "sr-only"}>
            {count ? count + (count === 1 ? " resource" : " resources") : "No resources found. Try a different topic or clear your search."}
          </p>
          <div id="resource-results">
            {matches.map((group) => (
              <div className="library-shelf" key={group.title}>
                <div>
                  <h3>{group.title}</h3>
                  <p>{group.lede}</p>
                </div>
                <div className="library-links">
                  {group.items.map((item) => <ResourceRow key={item.href} resource={item} />)}
                </div>
              </div>
            ))}
          </div>
        </Container>
      </Chapter>

      <Chapter plate="resources" tone="surface">
        <Container>
          <DocumentFlipbook />
        </Container>
      </Chapter>

      <ClosingCta
        tone="paper"
        eyebrow="Need a recommendation?"
        title="Where should you start?"
        lede="Talk with us about your current IT setup and which risks to review first."
        primary={{ label: CTA.primary, href: "/book", testId: "button-conversion-assessment" }}
      />
    </PageTemplate>
  );
}
