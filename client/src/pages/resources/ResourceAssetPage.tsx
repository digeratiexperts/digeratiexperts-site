import { useState } from "react";
import { Link, useParams } from "wouter";
import { Download } from "lucide-react";
import { ResourceFrame } from "./ResourceFrame";
import { useSEO } from "@/hooks/useSEO";
import { CTA } from "@/lib/ctaCopy";
import { RESOURCE_TYPE_LABEL, resourceBySlug, resourceLandingMeta, resources } from "@/data/resourceRegistry";
// The plain 404: the default export re-dispatches marketing paths back here (infinite loop on an unknown slug).
import { NotFoundPage as NotFound } from "@/pages/not-found";
import { Container } from "@/components/site/chapters";

const worksheets: Record<string, string> = {
  "cyber-risk-assessment-sample": "Which findings could interrupt a workday?",
  "compliance-risk-reports-overview": "Which evidence will your reviewer need?",
  "sample-quarterly-business-review": "What needs a decision before next quarter?",
  "proactive-ecosystem-overview": "How do the four plans differ?",
  "managed-workplace-overview": "Who owns each step of an employee change?",
  "proactive-it-ecosystem-datasheet": "What does the support baseline cover?",
  "proactive-office-ecosystem-datasheet": "What changes when the workplace is included?",
  "proactive-business-ecosystem-datasheet": "How will you cover detection and recovery?",
  "proactive-enterprise-ecosystem-datasheet": "What needs to vary across your sites?",
  "co-managed-it-datasheet": "Which tasks will stay with your own staff?",
  "ucaas-voice-meetings-datasheet": "How does a call reach the right person?",
  "security-readiness-checklist": "Which areas have you reviewed?",
  "backup-bcdr-checklist": "What can you verify about recovery?",
};

function PlanComparison({ options }: { options: typeof resources }) {
  const [slug, setSlug] = useState(options[0].slug);
  const target = options.find(item => item.slug === slug) ?? options[0];
  const copy = resourceLandingMeta[target.slug];
  return (
    <section aria-label="Compare another plan" className="compare-plan">
      <label>
        Compare with
        <select value={target.slug} onChange={event => setSlug(event.target.value)}>
          {options.map(item => <option key={item.slug} value={item.slug}>{item.title.replace(" Ecosystem Datasheet", "")}</option>)}
        </select>
      </label>
      <div aria-live="polite">
        <h2>{worksheets[target.slug]}</h2>
        <ul>{copy.inside.map(item => <li key={item}>{item}</li>)}</ul>
        <Link href={target.route}>View {target.title}</Link>
      </div>
    </section>
  );
}

export default function ResourceAssetPage() {
  const params = useParams<{ slug?: string }>();
  const resource = resourceBySlug(params.slug ?? "");

  if (!resource) {
    return <NotFound />;
  }
  // Hooks live in the view so an unknown slug's early return never changes
  // the hook order between renders (client-side navigation between slugs).
  return <ResourceAssetView key={resource.slug} resource={resource} />;
}

function ResourceAssetView({ resource }: { resource: NonNullable<ReturnType<typeof resourceBySlug>> }) {
  const meta = resourceLandingMeta[resource.slug];

  useSEO({
    title: resource.title,
    description: meta?.tagline ?? `${resource.title} from Digerati Experts.`,
    canonical: resource.route,
  });

  const typeLabel = RESOURCE_TYPE_LABEL[resource.type];

  const siblings = resources.filter(item => item.type === resource.type && item.slug !== resource.slug);
  const packageNames = ["it", "office", "business", "enterprise"];
  const isPlan = packageNames.some(key => resource.slug === `proactive-${key}-ecosystem-datasheet`);
  const related = isPlan
    ? siblings.filter(item => packageNames.some(key => item.slug === `proactive-${key}-ecosystem-datasheet`))
    : siblings;

  return (
    <ResourceFrame page={typeLabel}>
      <Container>
        <div className={`document-desk desk-${resource.type}${isPlan ? " desk-packages" : ""}`}>
          <header>
            <Link href={"/resources/" + resource.type + "s"}>{resource.type === "datasheet" ? "All documents" : "All " + resource.type + "s"}</Link>
            <h1>{resource.title}</h1>
            {meta && <p>{meta.tagline}</p>}
            <a href={resource.file} target="_blank" rel="noopener noreferrer" data-testid="asset-download">
              <Download size={20} aria-hidden="true" /> {resource.cta}
              <span className="sr-only">PDF (opens in a new tab)</span>
            </a>
          </header>
          {meta && <section>
            <p>{typeLabel} · PDF</p>
            <h2>{worksheets[resource.slug] || "Inside the document"}</h2>
            {resource.type === "checklist" && <p>Mark the topics you’ve reviewed. Your selections last until you leave this page.</p>}
            <ul>
              {meta.inside.map(item => (
                <li key={item}>
                  {resource.type === "checklist" ? (
                    <label><input type="checkbox" /> <span>{item}</span></label>
                  ) : item}
                </li>
              ))}
            </ul>
          </section>}
          {isPlan && related.length > 0 && <PlanComparison options={related} />}
          <div className="document-for">
            {meta && <><h2>Who it’s for</h2><p>{meta.forWho}</p></>}
            {meta?.positioning && <p>{meta.positioning}</p>}
            <Link href="/book" data-testid="button-conversion-assessment">{CTA.primary}</Link>
          </div>
        </div>
        {!isPlan && related.length > 0 && <nav aria-label="Related documents" className="desk-neighbors">
          <h2>Related documents</h2>
          <ul>{related.map(item => <li key={item.slug}><Link href={item.route}>{item.title}</Link></li>)}</ul>
        </nav>}
      </Container>
    </ResourceFrame>
  );
}
