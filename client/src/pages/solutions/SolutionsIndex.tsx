import { ServiceDirectory } from "./ServiceTools";
import { PageTemplate } from "@/components/PageTemplate";
import {
  Chapter,
  Container,
  ChapterHeader,
  ClosingCta,
  FactStrip,
  FeatureGrid,
  HeroActions,
  IndexedList,
  textLinkClass,
} from "@/components/site/chapters";
import { 
  ArrowRight, Shield, Headphones, Wifi, Monitor,
  Activity, RefreshCw, Lock, Users, Cloud, FileCheck, Zap, 
  BarChart3, Clock, Phone, Award, MapPin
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
      description: "Fast help for day-to-day issues, questions, and requests—plus escalation when it's more complex. Response targets are defined in your service agreement."
    },
    {
      icon: Wifi,
      title: "DE CoreStack Network",
      description: "We review your router/firewall, Wi-Fi, and switches. Identify risks, provide upgrade timelines, and handle ongoing monitoring, updates, and security settings."
    },
    {
      icon: Monitor,
      title: "Device & User Management",
      description: "We manage users, devices, access, and standard configurations. Onboarding and offboarding handled securely and consistently."
    },
    {
      icon: Activity,
      title: "Monitoring & Maintenance",
      description: "Automated monitoring and alerting, plus proactive maintenance, to reduce downtime. We catch issues before they become problems."
    },
    {
      icon: RefreshCw,
      title: "Updates & Patch Management",
      description: "Operating systems and core apps kept current. Security patches deployed promptly to reduce vulnerability windows."
    },
    {
      icon: Shield,
      title: "Security Settings Management",
      description: "Baseline hardening and secure configuration management. Consistent security posture maintained over time."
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
      description: "Ongoing phishing simulations and training to turn your staff into your first line of defense.",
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

  const trustFacts = [
    { icon: Lock, title: "Security alert monitoring", text: "24/7 MDR on Enterprise or as a paid add-on" },
    { icon: MapPin, title: "Arizona local engineering team", text: "Chandler / East Valley operator" },
    { icon: Shield, title: "8 blocks", text: "Assessed & protected" },
    { icon: Activity, title: "RTO / RPO defined", text: "SLA commitments set in your agreement" },
  ];

  const whyFacts = [
    { icon: Clock, value: "Assessment-led", label: "Engagement", description: "Prioritize before you buy" },
    { icon: Shield, value: "Client-owned", label: "Access model", description: "Credentials & tenants stay yours" },
    { icon: Phone, value: "Human support", label: "Service desk", description: "Accountable issue ownership" },
    { icon: Award, value: "Security-first", label: "Operating model", description: "IT + cyber together" },
  ];

  return (
    <PageTemplate
      layout="chapters"
      eyebrow="Managed IT & cybersecurity"
      title="What do you need from IT?"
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
            Explore thirteen solution families, plus {THIRD_LANE_NAME} devices and licenses for teams under 30 users.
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
          <ChapterHeader
            tone="well"
            eyebrow="Operating models"
            title="Compare the four ProActive plans"
            lede="Compare the included support, backup and security services. We confirm actual scope and site requirements after an assessment."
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
          <ChapterHeader
            tone="paper"
            eyebrow="Baseline vs depth"
            title="What every model starts from"
            lede="Service desk, endpoint foundation, identity guidance, and a documented environment are the baseline. DE CoreStack Network and endpoint backup typically arrive at Office. Security operations, awareness training, and BCDR posture typically arrive at Business. Unified posture reporting and deeper governance typically arrive at Enterprise."
          />
          <FeatureGrid
            tone="paper"
            items={foundationServices.map((s) => ({ icon: s.icon, title: s.title, text: s.description }))}
          />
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
          <ChapterHeader
            tone="well"
            eyebrow="Security"
            title="Security & Threat Containment"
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
          <ChapterHeader
            tone="paper"
            eyebrow="Governance"
            title="Compliance & Strategy"
            lede="Governance, audit readiness, and executive IT guidance for regulated industries."
          />
          <FeatureGrid
            tone="paper"
            columns={2}
            items={complianceServices.map((s) => ({ icon: s.icon, title: s.title, text: s.description, tag: s.tier }))}
          />
        </Container>
      </Chapter>

      <FactStrip facts={trustFacts} label="Why businesses choose the ProActive Ecosystem" />
      <Chapter tone="signal" data-testid="solutions-why">
        <Container>
          <ChapterHeader tone="paper" eyebrow="Why DE" title="Why Arizona Businesses Choose Us" layout="stack" />
          <IndexedList
            tone="paper"
            columns={2}
            items={whyFacts.map((f) => ({ title: f.value, text: `${f.label}. ${f.description}` }))}
          />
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
