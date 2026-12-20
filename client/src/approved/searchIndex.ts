import { blogs, resources } from "@/data/resourceRegistry";

/** Handpicked public destinations. Never index signed-in, internal, or confirmation pages. */
export const sections = ["Services", "Industries", "Store", "Resources", "Support", "Company"] as const;
export type Section = (typeof sections)[number];
export type SearchPage = { section: Section; title: string; href: string; keywords?: string };

function group(section: Section, entries: [string, string, string?][]): SearchPage[] {
  return entries.map(([href, title, keywords]) => ({ section, href, title, keywords }));
}

const pages = [
  ...group("Services", [
    ["/solutions", "Explore IT services", "solutions managed msp cybersecurity"],
    ["/solutions/managed-it-support", "Managed IT support", "fully managed msp outsourced help desk"],
    ["/solutions/co-managed-it", "Co-managed IT", "internal team shared comanaged"],
    ["/solutions/security-operations", "Security operations", "cybersecurity soc mssp detection"],
    ["/solutions/backup-disaster-recovery", "Backup and disaster recovery", "restore ransomware continuity bcdr"],
    ["/solutions/switching-it-providers", "Switch IT providers", "switching change migration onboarding msp"],
    ["/solutions/managed-workplace", "Managed workplace", "devices email onboarding employees access"],
    ["/solutions/cloud-backup", "Cloud backup", "backups restore data"],
    ["/solutions/threat-detection", "Threat detection and response", "mdr cybersecurity ransomware"],
    ["/solutions/unified-security", "Unified security", "cybersecurity devices accounts"],
    ["/solutions/security-awareness", "Security awareness training", "phishing employees"],
    ["/solutions/data-encryption", "Data encryption and control", "files protection privacy"],
    ["/solutions/compliance-reports", "Compliance and risk reports", "audit evidence insurance"],
    ["/solutions/vcio-strategy", "vCIO and IT strategy", "planning budget advisory"],
    ["/services/ucaas", "Business phones and meetings", "ucaas voice voip communications"],
    ["/pricing", "Compare plans and pricing", "estimate monthly cost rates packages prices users sites calculator"],
    ["/de-ecosystem-matrix-offical", "Service matrix", "search compare coverage included services plans capabilities features"],
    ["/ecosystem-pricing", "ProActive service categories and add-ons", "ecosystem pricing service matrix tiers compare packages"],
    ["/quote-wizard", "Find a plan", "quote wizard recommendation"],
    ["/book", "Book a 30-minute conversation", "cyber risk assessment schedule consultation appointment call meeting"],
    ["/solutions/proactive-ecosystem", "ProActive plan overview", "ecosystem plans packages"],
    ["/solutions/proactive-it-ecosystem", "ProActive IT plan"],
    ["/solutions/proactive-office-ecosystem", "ProActive Office plan"],
    ["/solutions/proactive-business-ecosystem", "ProActive Business plan"],
    ["/solutions/proactive-enterprise-ecosystem", "ProActive Enterprise plan"],
    ["/solutions/standalone-services", "Standalone services", "individual services"],
    ["/solutions/efficiency-before-ai", "Efficiency before AI", "automation artificial intelligence"],
    ["/go", "Explore common business needs"],
    ["/go/cyber-risk-assessment", "Cyber Risk Assessment", "review second opinion"],
    ["/go/managed-it", "When to use managed IT"],
    ["/go/ransomware-readiness", "Ransomware readiness"],
    ["/go/co-managed-it", "When to use co-managed IT"],
    ["/go/healthcare-it", "Healthcare IT planning"],
    ["/go/cyber-insurance", "Cyber insurance preparation"],
    ["/go/email-security", "Email security", "fraud phishing"],
    ["/go/proactive-business", "Explore ProActive Business"],
    ["/go/ai-background-check", "AI background check"],
  ]),
  ...group("Industries", [
    ["/industries", "Industries we serve"],
    ["/industries/law-firms", "Law firms", "attorneys lawyers legal privilege trust accounts wire fraud"],
    ["/industries/accounting-finance", "Accounting and finance", "accountants cpa tax"],
    ["/industries/healthcare", "Healthcare practices", "patient clinic medical doctors hipaa"],
    ["/industries/animal-hospitals", "Animal hospitals", "veterinary veterinarians vets pets"],
    ["/industries/real-estate", "Real estate firms", "brokers realtors property"],
    ["/industries/nonprofits", "Nonprofits", "non profit charity donors volunteers"],
    ["/industries/professional-services", "Professional services"],
  ]),
  ...group("Support", [
    ["/support/submit-ticket", "Submit a support ticket", "help problem issue outage emergency incident"],
    ["/about/support", "Client support options", "service desk response times escalation get help"],
    ["/support/system-status", "System status and outage help", "interruption service desk incident downtime"],
    ["/support/knowledge-base", "Support knowledge base", "help faq troubleshooting answers"],
    ["/help-desk", "On-demand help desk", "helpdesk technical support"],
    ["/support/remote-support", "Remote support", "session technician"],
    ["/support/pay-invoice", "Pay an invoice", "bill billing payment"],
  ]),
  ...group("Store", [
    ["/store", "Explore the store", "shop order services products request quote solution equipment"],
    ["/store/solutions/endpoint-devices", "Computers and devices", "endpoint laptop desktop workstation pc setup"],
    ["/store/solutions/it-operations", "IT operations and support"],
    ["/store/solutions/identity-access", "Identity and access", "login mfa password authentication"],
    ["/store/solutions/email-collaboration", "Email and collaboration", "mailbox productivity"],
    ["/store/solutions/cybersecurity-operations", "Cybersecurity operations", "soc"],
    ["/store/solutions/network-connectivity", "Networks and connectivity", "wifi wi fi firewall internet router"],
    ["/store/solutions/backup-continuity", "Backup and business continuity"],
    ["/store/solutions/compliance-risk", "Compliance and risk readiness"],
    ["/store/solutions/security-awareness", "Security awareness and human risk"],
    ["/store/solutions/business-communications", "Business communications", "phones video voice"],
    ["/store/solutions/hardware-lifecycle", "Hardware and lifecycle", "equipment replacement"],
    ["/store/solutions/documentation-standards", "Documentation and standards"],
    ["/store/solutions/technology-strategy", "Technology strategy and advisory"],
  ]),
  ...group("Resources", [
    ["/resources/checklists", "Printable checklists", "security readiness backup continuity pdf download"],
    ["/resources/reports", "Sample reports", "assessment compliance quarterly review"],
    ["/resources", "Resource library", "downloads tools guides document pdf flipbook reader"],
    ["/the-box", "The Digerati Experts Box", "buyer toolkit assessment checklist rates"],
    ["/resources/downtime-calculator", "Downtime cost calculator", "estimate outage"],
    ["/resources/security-checklist", "Security checklist", "interactive self check assessment"],
    ["/resources/datasheets", "Service datasheets"],
    ["/resources/briefs", "Executive briefs"],
    ["/resources/briefs/cyber-risk-operating-brief", "Cyber risk operating brief"],
    ["/resources/briefs/ransomware-readiness-brief", "Ransomware readiness brief"],
    ["/resources/briefs/cyber-insurance-brief", "Cyber insurance brief"],
    ["/resources/briefs/proactive-operating-brief", "ProActive operating brief"],
    ["/resources/blog", "The Digerati Experts Journal", "de blog articles"],
    ["/resources/security-updates", "Security updates", "news threat alerts advisories cve cisa vulnerabilities"],
    ["/resources/videos", "Training topics and webinars", "videos classes learning sessions"],
    ["/resources/cyber-facts", "Cybersecurity facts"],
    ["/resources/ebook/defending-digital-realm", "Defending the Digital Realm", "ebook"],
    ["/resources/case-studies", "Case studies", "example incidents team practice scenarios"],
    ["/events", "Events"],
    ["/events/cyber-insurance-renewal-readiness", "Cyber insurance renewal readiness", "event"],
    ["/events/holiday-invoice-fraud-and-phishing", "Holiday invoice fraud and phishing", "event"],
  ]),
  ...resources.filter(r => r.status === "ready-draft" && /^\/resources\/(reports|datasheets|checklists)\/[a-z0-9-]+$/.test(r.route))
    .map((r): SearchPage => ({
      section: "Resources", title: r.title.replace(/^Digerati Experts /, ""), href: r.route, keywords: r.type + " pdf download",
    })),
  ...blogs.filter(b => /^[a-z0-9-]+$/.test(b.slug)).map((b): SearchPage => ({
    section: "Resources", title: b.title, href: "/resources/blog/" + b.slug, keywords: "blog journal article " + b.category,
  })),
  ...group("Company", [
    ["/locations", "Greater Phoenix service areas", "city map locations service area"],
    ["/", "Digerati Experts home", "homepage"],
    ["/contact", "Contact Digerati Experts", "call phone hours location address email"],
    ["/about/team", "Meet the team", "founder joe joseph petro"],
    ["/about/mission-values", "Our mission and values", "about"],
    ["/about/guarantee", "Managed services guarantee"],
    ["/about/client-bill-of-rights", "Client bill of rights"],
    ["/about/21-questions", "21 questions to ask an IT provider"],
    ["/about/compliance", "Our compliance approach"],
    ["/about/compliance-certifications", "Compliance frameworks we support", "standards regulations hipaa pci certifications"],
    ["/about/insurance", "Cyber insurance evidence checklist", "carrier renewal controls documents readiness"],
    ["/about/press", "Press and media"],
    ["/trust/trust-center", "Trust Center", "security practices"],
    ["/trust/vulnerability-disclosure", "Report a vulnerability", "disclosure"],
    ["/trust/accessibility", "Accessibility"],
    ["/legal/privacy-policy", "Privacy policy", "data cookies"],
    ["/legal/terms-of-use", "Terms of use"],
    ["/legal/msa", "Master services agreement", "contract msa"],
    ["/legal/invoice-terms", "Invoice terms"],
    ["/legal/archive", "Legal archive"],
    ["/legal/sla", "Service level agreement", "sla response"],
    ["/legal/aup", "Acceptable use policy", "aup"],
    ["/legal/dpa", "Data processing agreement", "dpa"],
    ["/legal/sample-sow", "Sample statement of work", "sow"],
  ]),
  ...["Chandler", "Phoenix", "Mesa", "Gilbert", "Tempe", "Scottsdale"].map((city): SearchPage => ({
    section: "Company", title: city + ", Arizona", href: "/locations/" + city.toLowerCase() + "-az", keywords: "local IT services area locations",
  })),
];

const normalize = (value: string) => value.toLowerCase()
  .replace(/\bwi[ -]fi\b/g, "wifi")
  .replace(/\bcyber[ -]security\b/g, "cybersecurity")
  .replace(/[^a-z0-9]+/g, " ").trim();
const index = pages.map(page => {
  const title = normalize(page.title);
  const words = normalize([title, page.section, page.keywords, page.href, page.section === "Industries" ? "IT support services cybersecurity" : ""].join(" ")).split(" ");
  return { page, title, words };
});
const shortcuts = ["/book", "/pricing", "/support/submit-ticket", "/resources/reports/cyber-risk-assessment-sample", "/store"]
  .flatMap(href => pages.filter(page => page.href === href));

/** No query strings leave this component. Rank complete words above prefix matches. */
export function searchPages(query: string, section?: Section): SearchPage[] {
  if (!query.trim() && !section) return shortcuts;
  const phrase = normalize(query);
  if (!phrase && query.trim()) return [];
  const full = phrase.split(" ");
  const meaningful = full.filter(t => !["the", "a", "an", "to", "for", "of", "my", "and", "in"].includes(t));
  const tokens = meaningful.length ? meaningful : full;
  return index
    .filter(({ page, words }) => (!section || page.section === section)
      && tokens.every(term => words.some(word => word.startsWith(term))))
    .map(({ page, title, words }) => {
      const exact = tokens.filter(term => words.includes(term)).length;
      const direct = page.href === "/solutions" && phrase === "it"
        || page.href === "/support/submit-ticket" && ["support", "help"].includes(phrase)
        || page.href === "/resources/reports/cyber-risk-assessment-sample" && ["report", "sample"].includes(phrase)
        || page.href === "/solutions/security-operations" && phrase === "cybersecurity";
      const score = (direct ? 40 : title === phrase ? 30 : title.startsWith(phrase) ? 20 : title.includes(phrase) ? 10 : 0) + exact;
      return { page, score };
    })
    .sort((a, b) => b.score - a.score)
    .map(({ page }) => page);
}
