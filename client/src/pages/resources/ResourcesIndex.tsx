import { useRef, useState } from "react";
import { Link } from "wouter";
import {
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
import { ResourceFrame } from "./ResourceFrame";
import { Chapter, Container } from "@/components/site/chapters";
import { useSEO } from "@/hooks/useSEO";
import { CTA } from "@/lib/ctaCopy";
import { DocumentFlipbook } from "@/pages/resources/DocumentFlipbook";

const resources = [
  {
    name: "Defending the Digital Realm",
    href: "/resources/ebook/defending-digital-realm",
    description: "Read Joe Petro’s ebook on assessing business cyber risk.",
    icon: BookOpen,
  },
  {
    name: "Event calendar",
    href: "/events",
    description: "Look up upcoming live sessions in Arizona time.",
    icon: Monitor,
  },
  {
    name: "DE Journal",
    href: "/resources/blog",
    description: "Field notes on managed IT, cybersecurity, and Arizona business risk.",
    icon: BookOpen,
  },
  {
    name: "Case Studies",
    href: "/resources/case-studies",
    description: "Walk your team through a realistic incident.",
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
    name: "Training topics & webinars",
    href: "/resources/videos",
    description: "Topic guides, related reading and live sessions for your team.",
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
    description: "Check employee access, backups and device security.",
    icon: ClipboardCheck,
  },
  {
    name: "Sample reports",
    href: "/resources/reports",
    description: "Preview an assessment, compliance report or quarterly review.",
    icon: FileCheck,
  },
  {
    name: "Printable checklists",
    href: "/resources/checklists",
    description: "Take a backup or security checklist into your next meeting.",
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
    description: "Explore assessments and service options.",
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
      "/resources/ebook/defending-digital-realm",
      "/events",
    ],
  },
  {
    title: "Tools",
    lede: "Estimate downtime costs, review your security or open a document.",
    hrefs: ["/resources/downtime-calculator", "/resources/security-checklist", "/resources/checklists", "/resources#document-flipbook"],
  },
  {
    title: "Buyer documents",
    lede: "Compare services, read a brief or download a sample report.",
    hrefs: ["/resources/datasheets", "/resources/reports", "/resources/briefs", "/go"],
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

    </Link>
  );
}

export default function ResourcesIndex() {
  const [query, setQuery] = useState("");
  const search = useRef<HTMLInputElement>(null);
  const words = query.trim().toLowerCase().split(/\s+/);
  const [scope, setScope] = useState("");
  const matches = groups.filter(group => !scope || group.title === scope).map((group) => ({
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
    setScope("");
    search.current?.focus();
  };

  useSEO({
    title: "Resources",
    description:
      "Cybersecurity and managed IT resources from Digerati Experts — journal, case studies, calculators, checklists, and security updates.",
    canonical: "/resources",
  });

  return (
    <ResourceFrame page="Resources">
      <Container>
        <div className="resource-finder">
          <div>
            <h1>Resource library</h1>
            <p>Find a guide to share, run a cost estimate or work through a security question.</p>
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
              {(query || scope) && (
                <button type="button" onClick={clear} aria-label="Clear resource search">
                  <X aria-hidden="true" />
                </button>
              )}
            </div>
            <div className="find-by-task" role="group" aria-label="Filter by resource type">
              {["", ...groups.map(group => group.title)].map(value => (
                <button key={value} type="button" onClick={() => setScope(value)} aria-pressed={scope === value}>
                  {value || "All"}
                </button>
              ))}
            </div>
          </div>
          <Link className="resource-worksheet" href="/resources/security-checklist">
            <div className="worksheet-sample" aria-hidden="true">
              <b>Security review</b>
              <span>Account access</span>
              <span>Device protection</span>
              <span>Backup testing</span>
            </div>
            <div className="worksheet-link">
              <span>Interactive tool</span>
              <strong>Start the security checklist</strong>
              <span>25 checks across five areas</span>
            </div>
          </Link>
        </div>
      </Container>
      <section aria-label="Resource directory" id="library" className="studio-library resource-directory">
        <Container>
          <p role="status" className={query.trim() || scope ? "library-feedback" : "sr-only"}>
            {count ? count + (count === 1 ? " resource" : " resources") : "No resources found. Try a different topic or clear your search."}
          </p>
          <div id="resource-results">
            {matches.map((group) => (
              <div className="library-shelf" key={group.title}>
                <div>
                  <h2>{group.title}</h2>
                  <p>{group.lede}</p>
                </div>
                <div className="library-links">
                  {group.items.map((item) => <ResourceRow key={item.href} resource={item} />)}
                </div>
              </div>
            ))}
          </div>
        </Container>
      </section>

      <Chapter tone="surface">
        <Container>
          <DocumentFlipbook />
        </Container>
      </Chapter>

      <Container>
        <p className="resource-ask">Need a recommendation? <Link href="/book" data-testid="button-conversion-assessment">{CTA.primary}</Link></p>
      </Container>
    </ResourceFrame>
  );
}
