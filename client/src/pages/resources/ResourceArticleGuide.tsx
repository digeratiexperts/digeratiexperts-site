import { Link } from "wouter";

type EditorialGuide = {
  type: "comparison" | "questions" | "workshop" | "sequence";
  title: string;
  lines: [string, string][];
  label: string;
  href: string;
};

const guides: Record<string, EditorialGuide> = {
  "what-a-cyber-risk-assessment-finds-before-attackers-do": {
    type: "questions", title: "Reading an assessment",
    lines: [["Evidence", "What did the reviewer actually see?"], ["Impact", "Which part of the business could stop working?"], ["Decision", "Who owns the next step?"]],
    label: "Open the sample report", href: "/resources/reports/cyber-risk-assessment-sample",
  },
  "multilayer-ransomware-defense-arizona-businesses": {
    type: "sequence", title: "Trace an example incident",
    lines: [["Inbox", "An employee receives a convincing invoice."], ["Account", "Someone tries to sign in as the employee."], ["Files", "Which shared folders could that account reach?"]],
    label: "Review access controls", href: "/resources/security-checklist",
  },
  "can-ransomware-encrypt-your-backups": {
    type: "comparison", title: "Two different records",
    lines: [["Backup log", "When did the copy finish?"], ["Restore log", "Which files did someone open and verify?"]],
    label: "See the continuity checklist", href: "/resources/checklists/backup-bcdr-checklist",
  },
  "first-24-hours-after-ransomware-attack": {
    type: "workshop", title: "A question for your next drill",
    lines: [["Scenario", "Your email is unavailable. How would staff reach the person coordinating recovery?"]],
    label: "Review the recovery brief", href: "/resources/briefs/ransomware-readiness-brief",
  },
  "why-mfa-alone-does-not-stop-ransomware": {
    type: "comparison", title: "Separate the questions",
    lines: [["Identity", "Who can sign in?"], ["Permissions", "What can that person change once inside?"]],
    label: "Review access and devices", href: "/resources/security-checklist",
  },
  "email-security-more-than-spam-filtering": {
    type: "sequence", title: "Walk through a payment change",
    lines: [["Message", "A familiar supplier sends new instructions."], ["Decision", "Who verifies the change with the supplier?"], ["Record", "Where is the approval recorded?"]],
    label: "Explore email security", href: "/go/email-security",
  },
  "arizona-smb-cybersecurity-checklist": {
    type: "questions", title: "For each open item",
    lines: [["Priority", "What would interrupt the business?"], ["Owner", "Who can make the change?"], ["Proof", "How will you check the result?"]],
    label: "Work through the checklist", href: "/resources/security-checklist",
  },
  "cyber-insurance-requirements-small-businesses": {
    type: "workshop", title: "Bring one renewal question",
    lines: [["Example", "If the application asks about backup testing, who can show the last restore record?"]],
    label: "Read the insurance brief", href: "/resources/briefs/cyber-insurance-brief",
  },
  "managed-it-pricing-phoenix-chandler": {
    type: "questions", title: "Read beyond the rate",
    lines: [["Scale", "Which users and sites are included?"], ["Minimum", "What becomes the monthly floor?"], ["Extras", "What gets quoted separately?"]],
    label: "Compare published plans", href: "/pricing",
  },
  "managed-it-vs-break-fix-it": {
    type: "comparison", title: "When does the work start?",
    lines: [["Break-fix", "You report a problem and request a repair."], ["Managed IT", "You agree on ongoing responsibilities in advance."]],
    label: "Review managed support", href: "/solutions/managed-it-support",
  },
  "co-managed-it-vs-hiring-another-it-employee": {
    type: "comparison", title: "What does the team need?",
    lines: [["Hiring", "Which duties call for a dedicated employee?"], ["Co-managed IT", "Which responsibilities can a partner share?"]],
    label: "Explore co-managed IT", href: "/go/co-managed-it",
  },
  "standalone-it-services-vs-full-managed-it-ownership": {
    type: "comparison", title: "Compare the handoff",
    lines: [["Single service", "Who owns the systems outside this scope?"], ["Managed coverage", "Who coordinates work across providers?"]],
    label: "See standalone services", href: "/solutions/standalone-services",
  },
  "questions-before-switching-it-providers": {
    type: "sequence", title: "Plan the handover",
    lines: [["Before", "Who holds administrator access?"], ["During", "Who takes calls while accounts move?"], ["After", "Who confirms the old access is closed?"]],
    label: "Plan a provider change", href: "/solutions/switching-it-providers",
  },
  "shadow-ai-is-the-new-shadow-it": {
    type: "workshop", title: "Ask a department lead",
    lines: [["Discussion", "Which AI tools did your team use this week, and what information went into them?"]],
    label: "Review AI use at work", href: "/go/ai-background-check",
  },
  "chatgpt-copilot-gemini-claude-business-data-security": {
    type: "questions", title: "Before sharing a document",
    lines: [["Account", "Who owns this workspace?"], ["Content", "Does the document contain client records?"], ["Approval", "Who authorized this use?"]],
    label: "Explore an AI review", href: "/go/ai-background-check",
  },
  "hipaa-cmmc-nist-cyber-insurance-managed-it-discipline": {
    type: "workshop", title: "Take one control into a meeting",
    lines: [["Example", "Can you trace a former employee’s departure from the HR notice to the final access review?"]],
    label: "Explore compliance reporting", href: "/solutions/compliance-reports",
  },
};

export function ResourceArticleGuide({ slug }: { slug: string }) {
  const guide = guides[slug];
  if (!guide) return null;
  return (
    <aside className={`journal-guide journal-${guide.type}`} aria-label={guide.title}>
      <h2>{guide.title}</h2>
      <dl>
        {guide.lines.map(([term, note]) => <div key={term}><dt>{term}</dt><dd>{note}</dd></div>)}
      </dl>
      <Link href={guide.href}>{guide.label}</Link>
    </aside>
  );
}
