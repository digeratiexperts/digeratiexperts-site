import { industryStories } from "./industryStories";
import { IndustryPage, type Sector } from "./IndustryPage";

const sector: Sector = {
  name: "Accounting & Finance",
  canonical: "/industries/accounting-finance",
  seo: "IT & Cybersecurity for Accounting Firms",
  title: "IT for accounting firms.",
  subtitle: "Protect tax records and client portals. Keep workstations, file transfers and backups ready for filing season.",
  heroTest: "button-hero-accounting",
  finalTest: "button-schedule-accounting",
  id: "accounting",
  story: industryStories["accounting-finance"],
  scenario: "What needs to change hands before five?",
  situation: "The reviewer needs to open both folders before the preparer signs out. Transfer ownership first, then close each account and check the laptop back in.",
  document: "Seasonal access log",
  steps: [
    {
      action: "Transfer the work",
      owner: "Tax manager",
      task: "Assign a reviewer before closing access.",
      entry: "Reassigned both folders. The reviewer opened the pending returns and the supporting workpapers.",
      reason: "A quick handoff helps keep a deadline from depending on a former employee’s account."
    },
    {
      action: "End access",
      owner: "IT lead",
      task: "Close each sign-in path.",
      entry: "Disabled the account, ended active sessions and confirmed removal with the tax software vendor.",
      reason: "The firm’s email account and its hosted tax software may have separate sign-in controls."
    },
    {
      action: "Reconcile the records",
      owner: "Office manager",
      task: "Match the access list to the roster.",
      entry: "Laptop returned. The final review found one group still sharing a client folder. Access removed.",
      reason: "A dated record gives the next reviewer a place to start and identifies a gap to fix before next season."
    }
  ],
  work: "Get ahead of the next filing deadline.",
  services: [
    [
      "managed-workplace",
      "Seasonal staff and client portals",
      "Prepare laptops and assign access to tax software by role. Track each temporary account from its start date to the final review."
    ],
    [
      "compliance-reports",
      "Evidence for your security plan",
      "Document how your firm protects workpapers, verifies payment changes and reviews vendors. Collect records for written plans and insurer questions."
    ],
    [
      "backup-disaster-recovery",
      "Recovery during filing season",
      "Test a sample workpaper and its supporting files. Identify what the hosted provider restores and which exports the practice must retain."
    ]
  ],
  checklist: "Is your firm ready for filing season?",
  items: [
    "Every seasonal worker has a named account and an end date.",
    "Staff can share tax documents through a protected channel.",
    "We know who approves changes to refund or payment details.",
    "Staff have tested a restore of a sample client folder.",
    "A named person maintains our written security plan.",
    "We keep records of access reviews and staff training."
  ],
  source: "accounting",
  firstCall: "Choose a deadline and tell us which software, people and vendors must be available that day. Keep client data out of the discussion.",
  questions: "Questions accounting firms ask",
  faqs: [
    {
      question: "Do we have to replace our tax software?",
      answer: "We start with your current tools, hosting agreements and vendor support paths. Any recommended replacement needs a clear reason, cost and migration plan."
    },
    {
      question: "Can you help with our written security plan?",
      answer: "We can map the systems, safeguards, owners and evidence that support the plan. Your practice reviews the resulting document with its advisers."
    },
    {
      question: "Can this wait until after busy season?",
      answer: "We can separate urgent findings from work that can be scheduled later. Your firm chooses change windows and approves work before it starts."
    }
  ],
  invitation: "Put your busiest week on the agenda."
};

export default function Accounting() {
  return <IndustryPage sector={sector} />;
}
