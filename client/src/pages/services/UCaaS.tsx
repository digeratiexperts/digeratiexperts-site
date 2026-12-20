import { ServiceHeading } from "../solutions/ServiceHeading";
import { useState } from "react";
import { PageTemplate } from "@/components/PageTemplate";
import {
  Phone,
  MapPin,
  Building2,
  Archive,
  Hash,
  GitBranch,
  Shield,
  Video,
  FileText,
  BarChart3,
  type LucideIcon,
} from "lucide-react";
import { useSEO } from "@/hooks/useSEO";
import { ServiceJsonLd, BreadcrumbJsonLd } from "@/components/JsonLd";
import { CTA } from "@/lib/ctaCopy";

import {
  Chapter,
  Container,
  CheckList,
  ClosingCta,
  HeroActions,
  bodyClass,
  cardDark,
  inkClass,
  type ChapterTone,
} from "@/components/site/chapters";

const testSlug = (t: string) => t.toLowerCase().replace(/\s+/g, "-");

function ServiceRows({
  items,
  tone,
  testPrefix,
}: {
  items: { icon: LucideIcon; title: string; description: string }[];
  tone: ChapterTone;
  testPrefix: string;
}) {
  return (
    <ul className={tone === "paper" ? "divide-y divide-black/15" : "divide-y divide-white/20"}>
      {items.map(({title,description,icon:Icon}) => (
        <li key={title} className="grid gap-2 py-5 md:grid-cols-[1fr_2fr] md:gap-10"
          data-testid={`${testPrefix}-${testSlug(title)}`}>
          <h3 className={`flex items-start gap-3 text-xl font-semibold leading-snug ${inkClass(tone)}`}>
            <Icon className="mt-1 h-5 w-5 shrink-0" aria-hidden="true" />{title}
          </h3>
          <p className={`max-w-[64ch] pl-8 text-base leading-relaxed md:pl-0 ${bodyClass(tone)}`}>{description}</p>
        </li>
      ))}
    </ul>
  );
}

const callRoutes = [
  {label:"Open", destination:"Front desk", fallback:"Ring the backup group if no one picks up."},
  {label:"Busy", destination:"Overflow queue", fallback:"Offer a callback when all lines are in use."},
  {label:"Closed", destination:"After-hours menu", fallback:"Route urgent calls to the on-call number and take a message for routine requests."},
];

function PhoneExample() {
  const [active, select] = useState(0);
  const route=callRoutes[active];
  return <figure className="bg-[#171721] p-6 text-white md:p-10">
    <figcaption className="flex items-center gap-3 text-xl font-semibold"><Phone aria-hidden="true" size={23}/>Example call routing</figcaption>
    <div role="group" aria-label="Office availability" className="my-6 flex flex-wrap gap-1">
      {callRoutes.map(({label},i)=><button key={label} type="button" aria-pressed={i===active}
        className="min-h-12 grow border border-white/30 px-3 font-semibold hover:border-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white aria-pressed:bg-white aria-pressed:text-[#171721]"
        onClick={()=>select(i)}>{label}</button>)}
    </div>
    <div role="status" className="grid min-h-36 content-start gap-2">
      <span className="text-base text-white/80">Incoming calls go to</span>
      <strong className="text-3xl leading-tight text-[#ff93c6]">{route.destination}</strong>
      <p className="max-w-[42ch] text-base leading-relaxed">{route.fallback}</p>
    </div>
  </figure>;
}

export default function UCaaS() {
  useSEO({
    title: "Business Phone Systems | UCaaS Voice & Meetings",
    description: "See how DE manages phone numbers, call routing, emergency location records and video meetings. Compare one-time setup and ongoing service.",
    canonical: "/services/ucaas",
  });

  const brokenItems = [
    {
      icon: GitBranch,
      title: "Routing",
      description: "Call your main number when the front desk is busy. Check where the next call lands."
    },
    {
      icon: MapPin,
      title: "E911",
      description: "Check that the emergency address on file matches the location of each phone."
    },
    {
      icon: Building2,
      title: "Too many vendors",
      description: "Record who handles faults when different providers supply your phones, meetings and fax."
    },
    {
      icon: Archive,
      title: "No retention",
      description: "Check how long each provider keeps recordings and voicemail, and who can retrieve them."
    }
  ];

  const hiddenBillItems = {
    business: [
      "Lost sales from missed or misrouted calls",
      "Wasted time troubleshooting without expert help",
      "Productivity loss during outages",
      "Customer frustration from poor call quality"
    ],
    liability: [
      "Emergency location records for each site",
      "How staff handle calls involving health information",
      "Retrieval of recordings for legal requests",
      "Industry requirements your compliance team identifies"
    ]
  };

  const serviceCards = [
    {
      icon: Hash,
      title: "Number procurement",
      description: "We coordinate number transfers, document each line and set up new direct numbers."
    },
    {
      icon: GitBranch,
      title: "Call flow / IVR",
      description: "Custom auto-attendants, ring groups, hunt groups, and after-hours routing designed around how your team actually works."
    },
    {
      icon: Shield,
      title: "E911 compliance",
      description: "Location records updated for every user, every site. Dispatchable addresses verified quarterly. Full audit trail."
    },
    {
      icon: Video,
      title: "Meetings governance",
      description: "Zoom/Teams/Meet policies enforced across your org. Waiting rooms, passwords, recording rules—all configured to spec."
    },
    {
      icon: FileText,
      title: "Retention policy",
      description: "Call recordings, voicemails, and meeting recordings retained for your compliance window. Automated purge when allowed."
    },
    {
      icon: BarChart3,
      title: "Quality reporting",
      description: "Monthly reports on call quality, uptime, usage patterns, and cost. Actionable insights, not just data dumps."
    }
  ];

  const pricingTiers = [
    {
      name: "SOW Implementation",
      type: "one-time",
      price: "From $1,500",
      description: "One-time project to set up or fix your UCaaS stack",
      features: [
        "Platform audit & gap analysis",
        "Number porting coordination",
        "Call flow design & implementation",
        "E911 address verification",
        "User training session",
        "Documentation & runbook"
      ]
    },
    {
      name: "Managed UCaaS",
      type: "monthly",
      price: "$12/user/mo",
      description: "Ongoing management for your voice and meetings stack",
      features: [
        "Emergency phone system support",
        "User adds/changes/deletes",
        "E911 quarterly audits",
        "Call recording management",
        "Meeting policy enforcement",
        "Monthly quality reports"
      ],
      popular: false
    },
    {
      name: "Managed UCaaS + Platform",
      type: "monthly",
      price: "$35/user/mo",
      description: "Platform licenses and ongoing management",
      features: [
        "Everything in Managed UCaaS",
        "Business phone or Teams Phone license",
        "Unlimited US/CA calling",
        "Voicemail to email",
        "Mobile & desktop apps",
        "Call center queue (add-on)"
      ]
    }
  ];

  const comparisonItems = [
    { feature: "Initial setup", diy: "Set up lines and users", digerati: "Coordinate setup and number transfers" },
    { feature: "E911 compliance", diy: "Check each address", digerati: "Verified quarterly" },
    { feature: "Call flow changes", diy: "Configure or request updates", digerati: "Manage queue and menu changes" },
    { feature: "Retention policy", diy: "Set retention periods", digerati: "Apply your agreed policy" },
    { feature: "Quality issues", diy: "Diagnose call quality", digerati: "Root cause analysis" },
    { feature: "Vendor coordination", diy: "You manage it", digerati: "Coordinate with vendors" },
    { feature: "Cost visibility", diy: "Review vendor invoices", digerati: "Predictable monthly fee" }
  ];

  return (
    <PageTemplate
      layout="chapters"
      title="Business phones and meetings"
      subtitle="We set up business numbers, call routing and video meetings. Choose help with the move or ongoing management."
      breadcrumbs={[
        { label: "Solutions", href: "/solutions" },
        { label: "UCaaS" }
      ]}
      actions={
        <div className="flex flex-col gap-3 sm:flex-row">
          <HeroActions
            primary={{ label: CTA.primary, href: "/book" }}
            secondary={{ label: "See service & cost", href: "#pricing" }}
          />
        </div>
      }
      heroAsideOnMobile
      heroAside={<PhoneExample/>}
    >
      <ServiceJsonLd
        name="Unified Communications (UCaaS)"
        description="We set up business numbers, call routing and video meetings. Choose help with the move or ongoing management."
        url="/services/ucaas"
      />
      <BreadcrumbJsonLd items={[
        { name: "Home", url: "/" },
        { name: "Solutions", url: "/solutions" },
        { name: "UCaaS", url: "/services/ucaas" }
      ]} />

      <Chapter tone="well">
        <Container>
          <ServiceHeading tone="well" title="Where do calls go wrong?" />
          <ServiceRows tone="well" testPrefix="card-broken" items={brokenItems} />
        </Container>
      </Chapter>

      <Chapter tone="paper">
        <Container>
          <ServiceHeading tone="paper" title="What to check before a move" />
          <div className="grid gap-10 md:grid-cols-2 lg:gap-14">
            <div>
              <h3 className="mb-5 font-heading text-xl font-semibold text-[#1A1228]">Business impact</h3>
              <CheckList tone="paper" columns={1} items={hiddenBillItems.business} />
            </div>
            <div>
              <h3 className="mb-5 font-heading text-xl font-semibold text-[#1A1228]">Liability & compliance</h3>
              <CheckList tone="paper" columns={1} items={hiddenBillItems.liability} />
            </div>
          </div>
        </Container>
      </Chapter>

      {/* Section fields follow the Homepage v2 role pattern (signal = how it works, ink = decision). */}
      <Chapter tone="signal">
        <Container>
          <ServiceHeading tone="paper" title="What we set up and manage" />
          <ServiceRows tone="paper" testPrefix="card-service" items={serviceCards} />
        </Container>
      </Chapter>

      <Chapter tone="ink" id="pricing" className="scroll-mt-28">
        <Container>
          <ServiceHeading
            tone="well"
            title="Setup and monthly costs"
            lede="Choose the level of support that fits your business. Start with implementation, add ongoing management, or combine management and licenses."
          />
          <ul className="grid gap-4 md:grid-cols-3 md:gap-5">
            {pricingTiers.map((tier) => (
              <li
                key={tier.name}
                className={`${cardDark} flex flex-col p-6 md:p-7`}
                data-testid={`card-pricing-${testSlug(tier.name)}`}
              >
                <p className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-de-magenta-ink">
                  {tier.type === "one-time" ? "One-Time" : "Monthly"}
                </p>
                <h3 className="mt-2 font-heading text-2xl font-semibold text-white">{tier.name}</h3>
                <p className="mt-2 font-heading text-3xl font-semibold text-white">{tier.price}</p>
                <p className="mt-2 text-sm text-white/70">{tier.description}</p>
                <div className="mt-6 border-t border-[var(--de-hairline)] pt-6">
                  <CheckList tone="well" columns={1} items={tier.features} />
                </div>
              </li>
            ))}
          </ul>
        </Container>
      </Chapter>

      <details className="group bg-[#f6f0ea] text-[#0e0d12] border-y border-[#d8cfc9]">
        <summary className="mx-auto flex max-w-6xl cursor-pointer items-center justify-between gap-4 px-6 py-5 font-heading text-lg font-semibold list-none select-none">
          <span>Compare DIY phone systems vs. Digerati Experts management</span>
          <span className="text-sm font-medium text-[#a00049] group-open:hidden">Expand comparison +</span>
          <span className="hidden text-sm font-medium text-[#a00049] group-open:inline">Hide comparison −</span>
        </summary>
      <Chapter tone="paper">
        <Container>
          <ServiceHeading
            tone="paper"
            title="Who manages each task?"
            lede="Compare running your own phone system with having DE manage it. Your agreement defines the final scope."
          />
          <div className="overflow-hidden rounded-xl border border-[var(--de-paper-hairline)] bg-white text-sm md:text-base">
            <div className="grid grid-cols-2 border-b border-[var(--de-paper-hairline)] bg-[#F3EEE8] md:grid-cols-3 font-semibold">
              <div className="hidden p-3 text-[#3A3448] md:block md:p-4">Feature</div>
              <div className="border-l border-[var(--de-paper-hairline)] p-3 text-center text-[#3A3448] md:p-4">DIY</div>
              <div className="border-l border-[var(--de-paper-hairline)] p-3 text-center text-de-magenta-paper-ink md:p-4">
                Digerati Experts UCaaS
              </div>
            </div>
            {comparisonItems.map((item, index) => (
              <div
                key={item.feature}
                className="grid grid-cols-2 border-b border-[var(--de-paper-hairline)] last:border-b-0 md:grid-cols-3"
                data-testid={`row-comparison-${index}`}
              >
                <div className="col-span-2 bg-[#F3EEE8] p-3 font-medium text-[#1A1228] md:col-span-1 md:bg-white md:p-4">{item.feature}</div>
                <div className="border-l border-[var(--de-paper-hairline)] p-3 text-center text-[#3A3448] md:p-4">{item.diy}</div>
                <div className="border-l border-[var(--de-paper-hairline)] p-3 text-center font-medium text-[#1A1228] md:p-4">
                  {item.digerati}
                </div>
              </div>
            ))}
          </div>
        </Container>
      </Chapter>
      </details>

      <ClosingCta
        title="Ready to fix your phone system?"
        lede="Bring your main number and a list of the people who should answer it to a free 30-minute call."
        primary={{ label: CTA.primary, href: "/book", testId: "button-schedule-call" }}
        phoneTestId="button-call-now"
      />
    </PageTemplate>
  );
}
