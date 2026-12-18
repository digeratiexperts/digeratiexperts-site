import { CANONICAL_CSRA_ONE_TIME } from "@shared/canonicalCsra";
import { formatPrice, formatUserPrice, pricing } from "./pricing";

/**
 * Paid-media and search landing pages.
 * Copy is sourced from existing DE offers (ProActive tiers, CSRA, standalone,
 * co-managed, industries). Do not invent clients, ratings, or outcomes here.
 */
export type CampaignSlug =
  | "cyber-risk-assessment"
  | "managed-it"
  | "ransomware-readiness"
  | "co-managed-it"
  | "healthcare-it"
  | "cyber-insurance"
  | "email-security"
  | "proactive-business";

export type CampaignStake = { title: string; body: string };
export type CampaignStep = { title: string; body: string };
export type CampaignFaq = { question: string; answer: string };

export interface CampaignPage {
  slug: CampaignSlug;
  /** Short label for /go index and ads */
  offerName: string;
  eyebrow: string;
  headline: string;
  lede: string;
  seoTitle: string;
  seoDescription: string;
  audience: string;
  stakes: CampaignStake[];
  includes: string[];
  process: CampaignStep[];
  fitFor: string[];
  fitNot: string[];
  faqs: CampaignFaq[];
  pricingNote: string;
  relatedAssetSlug?: string;
  relatedBriefSlug?: string;
  deeperHref: string;
  deeperLabel: string;
}

const csra = formatPrice(CANONICAL_CSRA_ONE_TIME);

export const CAMPAIGNS: CampaignPage[] = [
  {
    slug: "cyber-risk-assessment",
    offerName: "Cyber Risk Assessment",
    eyebrow: "Start here",
    headline: "Which security gaps should you fix first?",
    lede: "See how a missing step when an employee leaves can put client files at risk. Our assessment ranks findings and shows who can fix each one.",
    seoTitle: "Cyber Risk Assessment for Arizona Businesses",
    seoDescription:
      "Book a Cyber Risk Assessment conversation with Digerati Experts. We review identity, endpoints, email, and backups before recommending ProActive, standalone, or co-managed work.",
    audience: "Arizona business owners and IT leads deciding where to spend their security budget.",
    stakes: [
      {
        title: "Gaps show up during an incident",
        body: "Most businesses discover missing MFA, unmanaged devices, or untested backups during an outage, a phishing event, or a painful insurance questionnaire — not in a planning meeting.",
      },
      {
        title: "Tools without ownership still fail",
        body: "Buying another product does not tell you who reviews alerts, who can restore, or what happens if an admin account is taken over.",
      },
      {
        title: "Headcount alone can hide risk",
        body: "A small clinic and a design studio may have the same headcount and very different recovery needs. We ask which services your staff need first after an outage.",
      },
    ],
    includes: [
      "A 30-minute working conversation about your environment and constraints",
      "An initial review of sign-ins, devices, email and backups",
      "A written recommendation for managed IT, a specific project or help for your internal team",
      `When a formal documented CSRA is the right next step, that engagement is ${csra} one-time — not credited toward a later ProActive agreement`,
    ],
    process: [
      {
        title: "Book the conversation",
        body: "Use the scheduling page. No package is required to start. You can also call.",
      },
      {
        title: "Review the systems you use",
        body: "We ask who looks after access, devices, email and backups, and where responsibilities are unclear.",
      },
      {
        title: "Agree on responsibilities",
        body: "You see which tasks we recommend that Digerati Experts handle and which ones stay with your team.",
      },
    ],
    fitFor: [
      "Arizona small and growing businesses comparing managed IT and security options",
      "Teams preparing for cyber insurance, a client questionnaire, or a provider switch",
      "Internal IT leads who want an outside read before buying more tools",
    ],
    fitNot: [
      "Organizations looking for a free SOC 2 or HIPAA certification from an MSP",
      "Buyers who want a hardware catalog without an operating recommendation",
    ],
    faqs: [
      {
        question: "Is the first conversation the same as the $2,500 CSRA?",
        answer: `No. The booking page is a no-obligation working session. The documented Cybersecurity Risk Assessment is a scoped product at ${csra} when that deliverable is the right next step. DE does not auto-credit that fee toward a later ProActive agreement.`,
      },
      {
        question: "Do I have to buy a ProActive package afterward?",
        answer:
          "No. We can recommend a specific project, a standalone service, co-managed support or a ProActive plan.",
      },
      {
        question: "What if we already have an MSP?",
        answer:
          "Say so. Co-managed and standalone paths exist specifically so we do not replace a team or a provider you intend to keep.",
      },
    ],
    pricingNote: `The first call is free. A written Cyber Risk Assessment is a separate ${csra} service.`,
    relatedAssetSlug: "cyber-risk-assessment-sample",
    relatedBriefSlug: "cyber-risk-operating-brief",
    deeperHref: "/resources/briefs/cyber-risk-operating-brief",
    deeperLabel: "Read the operating brief",
  },
  {
    slug: "managed-it",
    offerName: "Managed IT",
    eyebrow: "ProActive Ecosystem",
    headline: "What should your IT plan cover?",
    lede: "Compare four ProActive plans for day-to-day support, account access, device management and security. Pick a plan to see its starting price and monthly minimum.",
    seoTitle: "Managed IT and Cybersecurity for Arizona | ProActive Ecosystem",
    seoDescription:
      "ProActive IT, Office, Business, and Enterprise from Digerati Experts. Assessment-led managed IT with published per-user floors and monthly minimums.",
    audience: "Businesses that want one provider to manage everyday IT and security.",
    stakes: [
      {
        title: "Recurring issues cost staff time",
        body: "If a printer fails every Monday, paying for another reset leaves the underlying problem in place. We track repeat requests and document the cause.",
      },
      {
        title: "An alert needs a person to act on it",
        body: "When someone reports a suspicious message, your support team needs to see related account and device alerts.",
      },
      {
        title: "Keep the records you need to change providers",
        body: "You own your technology, data and keys. Your documentation and access should move with you.",
      },
    ],
    includes: [
      `${pricing.it.label}: ${formatUserPrice("it")}, ${formatPrice(pricing.it.monthlyMinimum)}/mo minimum — service desk, endpoint foundation, identity guidance, documented baseline`,
      `${pricing.office.label}: ${formatUserPrice("office")}, ${formatPrice(pricing.office.monthlyMinimum)}/mo minimum — adds DE CoreStack Network, stronger identity, email anti-phishing, endpoint backup, annual review`,
      `${pricing.business.label}: ${formatUserPrice("business")}, ${formatPrice(pricing.business.monthlyMinimum)}/mo minimum — adds threat detection, awareness training, BCDR posture, compliance reporting support`,
      `${pricing.enterprise.label}: ${formatUserPrice("enterprise")}, ${formatPrice(pricing.enterprise.monthlyMinimum)}/mo minimum — adds unified posture reporting, advanced compliance reporting, custom BCDR support, quarterly reviews`,
    ],
    process: [
      {
        title: "Start with an assessment",
        body: "We do not quote a tier from headcount alone. Environment complexity, locations, and recovery needs change the fit.",
      },
      {
        title: "Choose one plan",
        body: "Choose the plan that covers your needs. Office and Business cannot be combined on one agreement.",
      },
      {
        title: "Documented ownership",
        body: "You keep your credentials, accounts and written records so you can manage a provider change.",
      },
    ],
    fitFor: [
      "Arizona offices that have outgrown a technician-on-call model",
      "Leadership that wants security and IT in one conversation",
      "Teams comparing starting prices before requesting proposals",
    ],
    fitNot: [
      "Organizations that only need a single product and already own the rest of the stack — see Standalone Services",
      "Internal IT departments that want to keep daily ownership — see Co-Managed IT",
    ],
    faqs: [
      {
        question: "Are those prices final?",
        answer:
          "They are published starting rates and monthly minimums. Final pricing depends on users, endpoints, locations, infrastructure, backup, and compliance — confirmed after the Cyber Risk Assessment.",
      },
      {
        question: "Is backup included at every tier?",
        answer:
          "Endpoint backup is part of ProActive Office and above. Fuller BCDR posture is part of ProActive Business and Enterprise. IT is the entry baseline and does not include backup.",
      },
    ],
    pricingNote: "We confirm your scope and pricing after an assessment.",
    relatedAssetSlug: "proactive-ecosystem-overview",
    relatedBriefSlug: "proactive-operating-brief",
    deeperHref: "/pricing",
    deeperLabel: "See Plans & Pricing",
  },
  {
    slug: "ransomware-readiness",
    offerName: "Ransomware readiness",
    eyebrow: "Recoverability",
    headline: "How long would a restore take?",
    lede: "A backup log can tell you that a copy exists. A recovery test shows how quickly your team can get back to work and which files it can use.",
    seoTitle: "Ransomware Readiness and Backup for Arizona Businesses",
    seoDescription:
      "Assess whether ransomware would encrypt your backups and whether Arizona operations can restore. Digerati Experts connects backup, identity, and response.",
    audience: "Teams that need to verify recovery times, offsite copies and after-hours responsibilities.",
    stakes: [
      {
        title: "Ransomware targets recovery systems",
        body: "If admin credentials are weak or the network is flat, backup consoles and file shares are in reach. Sync folders are not a disaster-recovery plan.",
      },
      {
        title: "MFA alone does not stop the event",
        body: "MFA is one identity layer. Compromised sessions, unmanaged devices, and untested restores still produce downtime.",
      },
      {
        title: "The first 24 hours decide the cost",
        body: "Without named contacts, isolation steps, and a restore order, even good backups turn into confusion.",
      },
    ],
    includes: [
      "A readiness conversation covering identity, endpoints, email, and backup exposure",
      "A clear distinction between file sync, endpoint backup, and business continuity",
      "A comparison of endpoint backup in Office with recovery planning in Business or Enterprise",
      "Standalone backup/BCDR scope when you are not ready for a full ecosystem",
    ],
    process: [
      {
        title: "Tell us what you think you can restore",
        body: "We ask when someone last restored a file or system and what happened during the test.",
      },
      {
        title: "Find the actual failure points",
        body: "Identity, network reachability, and untested copies usually matter more than buying a second backup brand.",
      },
      {
        title: "Document the next 30/60/90 days",
        body: "If a formal CSRA is scoped, the sample report format shows how findings become a sequenced plan.",
      },
    ],
    fitFor: [
      "Businesses that cannot state RPO/RTO in language leadership understands",
      "Teams renewing cyber insurance and being asked about backups and MFA",
      "Offices that have never run a restore test",
    ],
    fitNot: [
      "Anyone expecting DE to guarantee an insurance payout or legal outcome",
    ],
    faqs: [
      {
        question: "Do you sell backup as a standalone service?",
        answer:
          "Yes. Standalone Services can cover a defined backup or BCDR role after scope is documented. It does not automatically mean Digerati Experts owns every IT issue in the environment.",
      },
      {
        question: "Is this a ransomware statistic page?",
        answer:
          "No. We do not publish unsourced percentages. The work is whether your environment can isolate, restore, and operate.",
      },
    ],
    pricingNote: "We confirm backup coverage after assessment. It depends on your ProActive plan or separate agreement.",
    relatedAssetSlug: "backup-bcdr-checklist",
    relatedBriefSlug: "ransomware-readiness-brief",
    deeperHref: "/solutions/backup-disaster-recovery",
    deeperLabel: "Read Backup & DR",
  },
  {
    slug: "co-managed-it",
    offerName: "Co-Managed IT",
    eyebrow: "Internal IT kept",
    headline: "Where does your IT team need backup?",
    lede: "Keep your internal team in charge. Decide together which requests, access changes and security alerts Digerati Experts should handle.",
    seoTitle: "Co-Managed IT for Teams That Already Have IT Staff",
    seoDescription:
      "Co-Managed IT from Digerati Experts extends internal teams with helpdesk, security, and kits — without replacing the staff you already have.",
    audience: "IT leads who need extra hands, monitoring or security support.",
    stakes: [
      {
        title: "Hiring another generalist is slow",
        body: "Another employee does not automatically add after-hours monitoring, documented recovery, or a second set of eyes on identity.",
      },
      {
        title: "A full MSP can collide with your team",
        body: "If daily ownership should stay internal, a ProActive Ecosystem package is the wrong product. Co-managed exists so that conflict is designed out.",
      },
      {
        title: "Undefined RACI creates ticket wars",
        body: "The engagement only works when who owns patching, who owns the helpdesk, and who owns incident triage is written down.",
      },
    ],
    includes: [
      "Collaboration mode: shared ticketing with DE-owned monitoring, patching, or incident triage where scoped",
      "Kits mode: pre-provisioned devices your internal team deploys",
      "Ability to add specific layers — endpoint, email, identity, helpdesk assist — without stacking a second ProActive package",
      "A documented split of responsibilities before work starts",
    ],
    process: [
      {
        title: "Name what your team will keep",
        body: "List the requests your staff already handle well and any coverage gaps that keep coming up.",
      },
      {
        title: "Choose where to add support",
        body: "Decide whether you need extra Help Desk capacity, security operations, backups or preconfigured devices.",
      },
      {
        title: "Write down who responds",
        body: "Record who takes the ticket, who approves changes and who gets the call when an issue escalates.",
      },
    ],
    fitFor: [
      "Internal IT that is stretched on tickets or after-hours coverage",
      "Security-conscious teams that want a partner without giving up admin keys",
    ],
    fitNot: [
      "Businesses with no internal IT who need full operating ownership — that is ProActive",
    ],
    faqs: [
      {
        question: "Is Co-Managed a cheaper ProActive Business?",
        answer:
          "No. Co-Managed IT supports your existing team. A ProActive plan gives Digerati Experts responsibility for day-to-day IT.",
      },
    ],
    pricingNote: "Co-Managed IT is quoted separately from ProActive plans and requires a Cyber Risk Assessment. Existing clients can also use the Client Marketplace.",
    relatedAssetSlug: "co-managed-it-datasheet",
    deeperHref: "/solutions/co-managed-it",
    deeperLabel: "See Co-Managed IT",
  },
  {
    slug: "healthcare-it",
    offerName: "Healthcare IT",
    eyebrow: "Arizona practices",
    headline: "Keep patient records available through every shift.",
    lede: "We help Arizona practices manage sign-ins, backup tests and access records. Your practice remains responsible for compliance and certification.",
    seoTitle: "Healthcare IT and HIPAA Security for Arizona Practices",
    seoDescription:
      "HIPAA-aligned managed IT for Arizona practices from Digerati Experts. Assessment-led access, backup, and documentation support — not a certification badge.",
    audience: "Medical and dental offices reviewing how staff access patient information.",
    stakes: [
      {
        title: "Access can outlast a shift",
        body: "Shared accounts, old vendor logins and unmanaged laptops can leave records accessible to people who no longer need them.",
      },
      {
        title: "Backups have to restore clinical systems",
        body: "Imaging, practice management, and email are the business. Untested copies are not a continuity plan.",
      },
      {
        title: "Partners ask for evidence",
        body: "We help organize control records for payers and partners. Your legal counsel interprets the requirements.",
      },
    ],
    includes: [
      "An assessment-led read of identity, endpoints, email, and backups in the practice",
      "A recommendation for ProActive depth or a standalone role (backup, awareness, reporting)",
      "Documentation support that helps with insurance and partner questionnaires",
      "Explicit limits: DE does not sign you off as HIPAA-certified",
    ],
    process: [
      {
        title: "Describe a typical shift",
        body: "Locations, imaging, remote providers, and who administers Microsoft 365 matter more than a brand name.",
      },
      {
        title: "Prioritize interruptions to patient care",
        body: "Identify which account, email or recovery issues prevent staff from doing their jobs.",
      },
      {
        title: "Keep ownership with the practice",
        body: "Credentials and documentation stay yours.",
      },
    ],
    fitFor: [
      "Arizona practices that need IT and security handled behind the front desk",
      "Groups preparing for an insurance or partner review",
    ],
    fitNot: [
      "Organizations seeking a HIPAA certification issued by Digerati Experts",
    ],
    faqs: [
      {
        question: "Do you certify us for HIPAA?",
        answer:
          "No. Framework names describe customer requirements. DE helps implement and document technical controls. Certification and legal opinions are not an MSP product.",
      },
    ],
    pricingNote: "We assess your practice before confirming ProActive pricing.",
    relatedAssetSlug: "compliance-risk-reports-overview",
    deeperHref: "/industries/healthcare",
    deeperLabel: "Healthcare industry page",
  },
  {
    slug: "cyber-insurance",
    offerName: "Cyber insurance readiness",
    eyebrow: "Evidence, not a badge",
    headline: "What can you show your cyber insurer?",
    lede: "Bring your renewal questionnaire. We’ll help match each answer to a record, identify gaps and plan the work. Your insurer decides coverage.",
    seoTitle: "Cyber Insurance Readiness for Small Businesses",
    seoDescription:
      "Prepare MFA, backups, awareness, and evidence for cyber insurance reviews with Digerati Experts. Assessment-led — not a coverage guarantee.",
    audience: "Finance and operations leads completing a carrier questionnaire.",
    stakes: [
      {
        title: "Applications now ask how you operate",
        body: "The application may ask about MFA, device protection, email authentication, recovery tests and employee training.",
      },
      {
        title: "A missing control at renewal is expensive",
        body: "Finding the gap after the application is already in underwriting leaves no time to remediate or document a compensating process.",
      },
      {
        title: "An MSP cannot promise the policy",
        body: "Carriers decide coverage. Counsel interprets the contract. DE can implement and organize the IT and security work those conversations depend on.",
      },
    ],
    includes: [
      `Cybersecurity Risk Assessment at ${csra} when a documented baseline is the right artifact`,
      "Mapping of identity, endpoint, email, backup, and awareness gaps that questionnaires typically touch",
      "A roadmap: implement, document a compensating process, or phase the work",
      "Optional policy templates and awareness training from the store",
    ],
    process: [
      {
        title: "Bring the questionnaire if you have it",
        body: "We work from the questions you were actually asked.",
      },
      {
        title: "Separate missing controls from missing evidence",
        body: "Sometimes the control exists and nobody can find the screenshot. Sometimes it does not exist.",
      },
      {
        title: "Sequence the work",
        body: "Identity and backup usually move before a new reporting package.",
      },
    ],
    fitFor: [
      "Businesses facing a new application or a tighter renewal",
      "Teams that want evidence-supporting reporting without claiming a DE-held SOC 2 badge",
    ],
    fitNot: [
      "Anyone asking DE to guarantee a policy, a claim payment, or a legal opinion",
    ],
    faqs: [
      {
        question: "Will this get us approved?",
        answer:
          "We cannot say that. Insurance decisions belong to carriers and policy terms. We can help you implement and document the technical side.",
      },
    ],
    pricingNote: `A formal Cyber Risk Assessment costs ${csra}. Reporting options vary between ProActive Business and Enterprise.`,
    relatedAssetSlug: "compliance-risk-reports-overview",
    relatedBriefSlug: "cyber-insurance-brief",
    deeperHref: "/resources/blog/cyber-insurance-requirements-small-businesses",
    deeperLabel: "Read the insurance article",
  },
  {
    slug: "email-security",
    offerName: "Email security",
    eyebrow: "Identity + mail",
    headline: "Would your team catch a fake invoice?",
    lede: "An email can look familiar even when the payment instructions have changed. Look at a sample message, then review how your team checks the sender and approves payments.",
    seoTitle: "Email Security and Phishing Defense for Arizona Businesses",
    seoDescription:
      "Email security beyond spam filtering from Digerati Experts — MFA, authentication, and operating response after a mailbox is compromised.",
    audience: "Offices seeing invoice fraud, lookalike domains or unexpected mailbox rules.",
    stakes: [
      {
        title: "A familiar sender can be compromised",
        body: "A message may come from a real vendor account that someone else controls.",
      },
      {
        title: "A request can bypass normal approval",
        body: "A new payment destination deserves another check, even when the email belongs to an existing conversation.",
      },
      {
        title: "Mail can keep forwarding after a reset",
        body: "A hidden rule can keep sending copies of messages to another address after a password change.",
      },
    ],
    includes: [
      "A read of MFA, admin access, and email authentication (including a scoped DMARC check when that product is the right first step)",
      "How email sits inside ProActive Office and above (advanced anti-phishing) versus a standalone role",
      "Awareness training alongside account and mailbox controls",
      "A recommendation that names what you already own versus what is missing",
    ],
    process: [
      {
        title: "Review a past mailbox incident",
        body: "We look at rules, forwarding settings and who had administrator access at the time.",
      },
      {
        title: "Fix identity before buying another filter",
        body: "If admin MFA and mailbox audit are weak, a new gateway will not hold.",
      },
      {
        title: "Document the approval path",
        body: "Technical controls fail when anyone can change bank details from a single compromised inbox.",
      },
    ],
    fitFor: [
      "Arizona offices running Microsoft 365 that have never reviewed mailbox audit or authentication",
      "Teams hit by invoice fraud or a lookalike domain",
    ],
    fitNot: [
      "Buyers who only want a consumer spam app with no identity work",
    ],
    faqs: [
      {
        question: "Can we buy email security alone?",
        answer:
          "Standalone and Client Marketplace options exist. They do not replace a full ProActive engagement unless that is the documented scope.",
      },
    ],
    pricingNote: "Anti-phishing coverage varies by plan from ProActive Office upward. We quote standalone services separately.",
    relatedAssetSlug: "proactive-office-ecosystem-datasheet",
    deeperHref: "/resources/blog/email-security-more-than-spam-filtering",
    deeperLabel: "Read the email security article",
  },
  {
    slug: "proactive-business",
    offerName: "ProActive Business",
    eyebrow: `${pricing.business.label}`,
    headline: "When should you move from Office to Business?",
    lede: "Compare ProActive Office and Business if a lost mailbox, a system outage or missing records would interrupt client work. Start with recovery, security reporting and monthly cost.",
    seoTitle: "ProActive Business Managed IT and Security",
    seoDescription:
      "ProActive Business from Digerati Experts: threat detection, awareness, BCDR posture, and compliance reporting support. Published floor $245/user/mo with a $5,400/mo minimum.",
    audience: "Growing teams that need more recovery and reporting support than Office provides.",
    stakes: [
      {
        title: "What changes beyond Office?",
        body: "Business includes threat detection, awareness training and disaster recovery planning in the same agreement.",
      },
      {
        title: "Plan for two reviews each year",
        body: "The Business plan includes technology and security reviews every six months.",
      },
    ],
    includes: [
      `Published floor ${formatUserPrice("business")} with a ${formatPrice(pricing.business.monthlyMinimum)}/mo minimum`,
      "Security operations and threat detection alongside Office services",
      "Security awareness training",
      "Backup and disaster recovery planning",
      "Compliance and risk reporting support",
      "Technology and security reviews twice a year",
    ],
    process: [
      {
        title: "Compare the options",
        body: "The assessment helps determine whether Office, Business, Enterprise or a standalone service fits your needs.",
      },
      {
        title: "Select one ProActive plan",
        body: "We can quote individual add-ons. A service agreement covers one ProActive plan at a time.",
      },
    ],
    fitFor: [
      "Businesses where downtime or a mailbox compromise would halt revenue",
      "Teams that need help preparing risk reports and evidence for clients",
    ],
    fitNot: [
      "Very small, simple environments that only need the IT or Office baseline",
    ],
    faqs: [
      {
        question: "Can we start on Office and upgrade later?",
        answer:
          "Yes. There is a documented upgrade path. We do not sell two ProActive packages at once.",
      },
    ],
    pricingNote: `${formatUserPrice("business")}, ${formatPrice(pricing.business.monthlyMinimum)}/mo minimum. Confirmed after assessment.`,
    relatedAssetSlug: "proactive-business-ecosystem-datasheet",
    relatedBriefSlug: "proactive-operating-brief",
    deeperHref: "/solutions/proactive-business-ecosystem",
    deeperLabel: "ProActive Business details",
  },
];

export const campaignBySlug = (slug: string): CampaignPage | undefined =>
  CAMPAIGNS.find((campaign) => campaign.slug === slug);

export const CAMPAIGN_SLUGS = CAMPAIGNS.map((campaign) => campaign.slug);
