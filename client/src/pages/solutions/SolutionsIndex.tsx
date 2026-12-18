import { ServiceHeading } from "./ServiceHeading";
import { ServiceDirectory } from "./ServiceTools";
import { PageTemplate } from "@/components/PageTemplate";
import {
  Chapter,
  Container,
  ClosingCta,
  FeatureGrid,
  HeroActions,
  textLinkClass,
} from "@/components/site/chapters";
import { 
  ArrowRight, Shield, Headphones, Wifi, Monitor,
  Activity, RefreshCw, Lock, Users, Cloud, FileCheck, Zap,
  BarChart3, Award
} from "lucide-react";
import { useSEO } from "@/hooks/useSEO";
import { THIRD_LANE_NAME } from "@/data/offering";
import { pricingTiers, getPricingFooterText } from "@/data/pricing";
import { CTA } from "@/lib/ctaCopy";
import { IncidentFlow } from "@/components/evidence/IncidentFlow";

const SolutionsIndex = () => {
  useSEO({
    title: 'Managed IT & Security Solutions',
    description: 'Comprehensive managed IT and cybersecurity solutions. Network security, endpoint protection, cloud security, compliance support, and 24/7 MDR on Enterprise or as a paid add-on, for Arizona businesses.',
    canonical: '/solutions',
  });

  const plans = pricingTiers.map((tier) => ({
    name: tier.name,
    tier: tier.label,
    price: tier.user,
    monthlyMinimum: tier.monthlyMinimum,
    description: tier.idealBuyer,
    features: [...tier.inclusions],
    learnMoreUrl: tier.learnMoreUrl,
  }));

  const foundationServices = [
    {
      icon: Headphones,
      title: "Service Desk & Support",
      description: "The Service Desk tracks your request and coordinates follow-up. Your agreement sets response targets."
    },
    {
      icon: Wifi,
      title: "DE CoreStack Network",
      description: "Starting with Office, we manage your firewall, Wi-Fi and switches and identify equipment due for replacement."
    },
    {
      icon: Monitor,
      title: "Device & User Management",
      description: "We set up devices and access for new employees, then update or remove permissions as roles change."
    },
    {
      icon: Activity,
      title: "Monitoring & Maintenance",
      description: "We monitor covered systems and investigate alerts according to your service agreement."
    },
    {
      icon: RefreshCw,
      title: "Updates & Patch Management",
      description: "We schedule operating system and application updates and check for missed patches."
    },
    {
      icon: Shield,
      title: "Security Settings Management",
      description: "We review device settings against your agreed configuration and flag exceptions."
    }
  ];

  const securityServices = [
    {
      icon: Lock,
      title: "Security alert monitoring",
      description: "Automated security alert monitoring, with alerts triaged by DE technicians during business hours, on plans that include it. 24/7 MDR is included in ProActive Enterprise and Enterprise GCCH, and is a paid add-on for other plans.",
      tier: "Enterprise, or add-on"
    },
    {
      icon: Zap,
      title: "Threat Detection & Response",
      description: "Advanced EDR with behavioral analysis. We investigate alerts and coordinate actions to limit disruption.",
      tier: "Business+"
    },
    {
      icon: Users,
      title: "Security Awareness Training",
      description: "Staff practice spotting suspicious messages and reporting them to the right person.",
      tier: "Business+"
    },
    {
      icon: Cloud,
      title: "Backup & Disaster Recovery",
      description: "Continuity, restore testing, and DR planning. Operating depth increases at Business and Enterprise — Office includes endpoint backup; IT does not include backup by default.",
      tier: "Business+"
    }
  ];

  const complianceServices = [
    {
      icon: FileCheck,
      title: "HIPAA / GDPR Support",
      description: "Compliance and risk reporting support for regulated environments. Not a substitute for your legal or compliance program, and not a claim of full certification.",
      tier: "Enterprise"
    },
    {
      icon: BarChart3,
      title: "vCIO & Strategy",
      description: "Executive IT guidance on demand. Quarterly business reviews, technology roadmaps, and budget planning.",
      tier: "Business+"
    },
    {
      icon: Award,
      title: "Cyber Insurance Readiness",
      description: "Organize documentation and answer questions from your insurance carrier. The carrier determines coverage and pricing.",
      tier: "Business+"
    },
    {
      icon: Shield,
      title: "Scoped Security Assessments",
      description: "Targeted assessments when the engagement requires them — not a complimentary pentest on every plan.",
      tier: "Enterprise"
    }
  ];

  return (
    <PageTemplate
      layout="chapters"
      title="IT and cybersecurity services"
      subtitle="Put us in charge of day-to-day IT, get extra help for your existing team or start with one project."
      showBackButton={false}
      actions={
        <div className="flex flex-col gap-3 sm:flex-row">
          <HeroActions
            primary={{ label: "Book a 30-minute call", href: "/book?topic=proactive-ecosystem" }}
            secondary={{ label: CTA.secondary, href: CTA.secondaryHref }}
          />
        </div>
      }
      heroAsideOnMobile
      heroAside={
        <nav className="svc-doors" aria-label="Choose a relationship" data-testid="solutions-two-doors">
          <a href="/solutions/proactive-ecosystem">
            <strong>Ongoing support</strong>
            Fully managed or co-managed IT starts with a Cyber Risk Assessment.
          </a>
          <a href="/store">
            <strong>One project or purchase</strong>
            Browse one-time projects and {THIRD_LANE_NAME} devices and licenses for teams under 30 users.
          </a>
        </nav>
      }
    >
      <section id="choose-service" className="bg-[#171721]">
        <Container><ServiceDirectory /></Container>
      </section>

      {/* Section fields follow the Homepage v2 role pattern (ink = decision, signal = how it works). */}
      <Chapter tone="ink" seam={false} data-testid="solutions-pricing">
        <Container>
          <ServiceHeading
            tone="well"
            title="Compare the four ProActive plans"
            lede="Select a plan to see its services. The monthly minimum applies when the per-user total falls below that amount."
          />
          <ul className="svc-plans">
            {plans.map((plan) => (
              <li key={plan.name} data-testid={`plan-${plan.name.toLowerCase()}`}>
                <div><h3>{plan.tier}</h3><a href={plan.learnMoreUrl}>Explore {plan.name}</a></div>
                <div><strong>${plan.price}</strong> / user / mo<small className="mt-2 block">${plan.monthlyMinimum.toLocaleString("en-US")} monthly minimum</small></div>
                <div>
                  <p>{plan.description}</p>
                  <details>
                    <summary>Included services</summary>
                    <ul>{plan.features.map(feature => <li key={feature}>{feature}</li>)}</ul>
                  </details>
                </div>
                <a href="/book?topic=proactive-ecosystem" data-testid={`button-get-${plan.name.toLowerCase()}`}>{CTA.primaryShort}</a>
              </li>
            ))}
          </ul>
          <p className="mt-8 max-w-3xl text-sm text-white/65">
            {getPricingFooterText().replace(/\.+$/, "")}. Final pricing tailored to your users, sites, and compliance needs.
          </p>
        </Container>
      </Chapter>

      <Chapter tone="signal" data-testid="solutions-foundation">
        <Container>
          <ServiceHeading
            tone="paper"
            title="Who looks after the office?"
            lede="Every plan includes the Service Desk and managed security. Office adds managed networking and endpoint backup. Open a task to see what the work involves."
          />
          <div className="svc-responsibilities">
            {foundationServices.map(({title,description}) => (
              <details key={title}>
                <summary>{title}</summary>
                <p>{description}</p>
              </details>
            ))}
          </div>
          <p className="mt-8 max-w-3xl text-base text-[#3A3448]">
            Weighing an AI budget against these basics?{" "}
            <a href="/solutions/efficiency-before-ai" className={textLinkClass("paper")} data-testid="link-efficiency-before-ai">
              Why your team’s efficiency comes before AI readiness
              <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden="true" />
            </a>
          </p>
        </Container>
      </Chapter>

      <Chapter plate="ring" tone="well" data-testid="solutions-security">
        <Container>
          <ServiceHeading
            tone="well"
            title="What happens when an alert arrives?"
            lede="Automated security alert monitoring, with alerts triaged by DE technicians during business hours, on plans that include it. 24/7 MDR is included in ProActive Enterprise and Enterprise GCCH, and is a paid add-on for other plans."
          />
          <div className="mb-12">
            <IncidentFlow />
          </div>
          <FeatureGrid
            tone="well"
            columns={2}
            items={securityServices.map((s) => ({ icon: s.icon, title: s.title, text: s.description, tag: s.tier }))}
          />
        </Container>
      </Chapter>

      <Chapter tone="paper" data-testid="solutions-compliance">
        <Container>
          <ServiceHeading
            tone="paper"
            title="Preparing for a review"
            lede="Start with the request from your insurer, auditor or leadership team. Identify the evidence you already have and what you need to collect."
          />
          <dl className="svc-review-list">
            {complianceServices.map(({title, description, tier}) => (
              <div key={title}><dt>{title}</dt><dd>{description}</dd><dd>{tier}</dd></div>
            ))}
          </dl>
        </Container>
      </Chapter>
      <Chapter tone="signal" data-testid="solutions-why">
        <Container>
          <div className="svc-foundation">
            <h2>Who controls your accounts?</h2>
            <div>
              <p>Your company keeps ownership of its accounts and credentials. Our team in Chandler manages the work you approve and records response and recovery targets in your agreement.</p>
              <a href="/about/client-bill-of-rights">Read your rights as a client</a>
            </div>
          </div>
        </Container>
      </Chapter>

      <ClosingCta
        tone="well"
        title="Which service should come first?"
        lede="Bring your most pressing IT problem to a 30-minute conversation. We’ll discuss options and explain when an assessment is required."
        primary={{ label: "Book a 30-minute call", href: "/book?topic=proactive-ecosystem", testId: "button-conversion-assessment" }}
      />
    </PageTemplate>
  );
};

export default SolutionsIndex;
