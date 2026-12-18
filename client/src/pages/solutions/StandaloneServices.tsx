import { Laptop, Dock } from "lucide-react";
import { PageTemplate } from "@/components/PageTemplate";
import { Chapter, Container, ChapterHeader, ClosingCta, HeroActions } from "@/components/site/chapters";
import { SolutionsRelationshipTable } from "@/components/site/SolutionsRelationshipTable";
import { useSEO } from "@/hooks/useSEO";
import { THIRD_LANE_NAME } from "@/data/offering";
import "./standalone.css";

const comparisons = [
  ["Day-to-day decisions", "You or your current provider", "Your IT lead and DE", "DE coordinates the work in your plan"],
  ["Pricing", "Standard package pricing", "Preferred pricing where eligible", "ProActive plan pricing"],
  ["Setup", "Do it yourself or add help from DE", "Plan the work together", "DE leads setup within the agreement"],
  ["Ongoing support", "Optional", "Shared responsibilities", "Included as specified in your plan"],
  ["Best fit", "You need a specific fix or purchase", "Your IT team needs extra capacity", "You want a managed IT department"],
];

const flow = [
  ["Tell us what you need", "Choose a problem or service and enter the number of people, locations and devices involved."],
  ["Choose Standalone", "Check what the package includes. Select self-install where available, remote help or a technician visit."],
  ["Request a quote", "Add your business contact details. DE confirms the quantities, price and delivery arrangements before you commit."],
];

export default function StandaloneServices() {
  useSEO({
    title: "Standalone IT & Cybersecurity Solutions | Digerati Experts",
    description: "Get equipment, setup or a specific IT service while keeping your current provider. Review setup options and request a quote.",
    canonical: "/solutions/standalone-services",
  });
  return (
    <PageTemplate
      layout="chapters"
      title="Buy what you need. Keep your IT provider."
      subtitle="Order equipment, add a service or get help with setup. You decide who supports it afterward. There’s no managed IT enrollment."
      breadcrumbs={[{ label: "Solutions", href: "/solutions" }, { label: "Standalone Services" }]}
      actions={
        <div data-testid="heading-standalone-hero">
          <div className="flex flex-wrap gap-3">
            <HeroActions
              primary={{ label: "Build a quote", href: "/store" }}
              secondary={{ label: "Compare support options", href: "#relationship-compare" }}
            />
          </div>
          <p className="order-note">No payment is taken when you request a quote.</p>
        </div>
      }
      heroAsideOnMobile
      heroAside={
        <figure className="order-example" id="ready-to-work" data-classification="EXAMPLE">
          <figcaption>Example request <span>{THIRD_LANE_NAME}</span></figcaption>
          <h2>Two new hires, two work locations.</h2>
          <div className="order-kit" aria-hidden="true">
            <div><Laptop/><Dock/>At the office</div><span/><div><Laptop/>Remote</div>
          </div>
          <dl>
            <div><dt>Equipment</dt><dd>Two laptops and one office dock</dd></div>
            <div><dt>Licensing</dt><dd>Microsoft 365 for both employees</dd></div>
            <div><dt>Setup</dt><dd>DE configures and tests each device</dd></div>
            <div><dt>Delivery</dt><dd>One to the office, one to a remote hire</dd></div>
            <div><dt>Support</dt><dd>Your IT team takes over at sign-in</dd></div>
          </dl>
          <a href="/store/solutions/endpoint-devices">Explore devices and setup</a>
        </figure>
      }
    >
      <Chapter tone="ink" seam={false} aria-labelledby="standalone-flow">
        <Container>
          <div className="order-flow">
            <div id="standalone-means">
              <h2 id="standalone-flow">From request to delivery</h2>
              <p>For teams under 30 users, {THIRD_LANE_NAME} includes sourcing, setup and shipping without a separate assessment. If another service requires an assessment, you’ll see it in the builder.</p>
            </div>
            <ol>{flow.map(([title, body]) => <li key={title}><h3>{title}</h3><p>{body}</p></li>)}</ol>
          </div>
        </Container>
      </Chapter>
      <Chapter tone="paper" aria-labelledby="relationship-compare">
        <Container>
          <ChapterHeader
            tone="paper"
            eyebrow="Support options"
            title="Who handles the next request?"
            titleId="relationship-compare"
            lede="If you need help beyond setup, compare the ongoing responsibilities before choosing a plan."
          />
          <SolutionsRelationshipTable tone="paper" rows={comparisons} label="Standalone services table" />
          <a className="order-compare" href="/solutions/co-managed-it">Explore co-managed IT</a>
        </Container>
      </Chapter>
      <ClosingCta
        tone="well"
        title="What would you like to get done?"
        primary={{ label: "Open the Solution Builder", href: "/store" }}
      />
    </PageTemplate>
  );
}
