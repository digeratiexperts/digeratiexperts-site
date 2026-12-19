import { industryStories } from "./industryStories";
import { IndustryPage, type Sector } from "./IndustryPage";

const sector: Sector = {
  name: "Law Firms",
  canonical: "/industries/law-firms",
  seo: "IT & Cybersecurity for Law Firms",
  title: "IT for Arizona law firms.",
  subtitle: "Keep client files private, check wire instructions and give attorneys secure access to casework in court and at the office.",
  heroTest: "button-hero-law",
  finalTest: "button-schedule-law",
  id: "law",
  story: industryStories["law-firms"],
  scenario: "Should the bookkeeper release the funds?",
  situation: "The matter lead calls the recipient using the number in the file. The recipient never requested a change. Follow the decision from the first hold to the partner’s review.",
  document: "Trust account review",
  steps: [
    {
      action: "Pause the transfer",
      task: "Flag the change before release.",
      owner: "Bookkeeper",
      entry: "Payment held. New bank details arrived by email after the settlement was approved.",
      reason: "The thread looks familiar. The payment instructions still need an independent check."
    },
    {
      action: "Verify by phone",
      task: "Call a number already on file.",
      owner: "Matter lead",
      entry: "The recipient confirmed by phone that no change was requested. Escalated to the partner.",
      reason: "Using an established contact keeps the sender of the suspicious message out of the verification step."
    },
    {
      action: "Record the decision",
      task: "Keep the payment on hold.",
      owner: "Approving partner",
      entry: "Change rejected. The original email went to IT for review. A second approver must clear any new request.",
      reason: "The file now shows who checked, what they learned and who has authority to release the payment."
    }
  ],
  work: "Protect each matter from intake through settlement.",
  services: [
    [
      "data-encryption",
      "Protect privileged material",
      "Limit case folders to the matter team. Review sharing links, encrypted mail and access records when a partner or associate changes assignments."
    ],
    [
      "security-operations",
      "Watch the mailboxes behind payments",
      "Review sign-in alerts, suspicious forwarding rules and mail authentication. Practice a callback and second approval with the trust account team."
    ],
    [
      "backup-disaster-recovery",
      "Prepare for court deadlines",
      "Select a critical filing, test recovery with a nonconfidential copy and agree on recovery targets with your document system provider."
    ]
  ],
  checklist: "Can you show how a matter stays private?",
  items: [
    "We name who can open each restricted matter.",
    "We review external links before sharing client documents.",
    "Staff use individual accounts and a second sign-in factor.",
    "Payment changes require an independent callback and approval.",
    "Our last recovery test showed that a case file could be opened.",
    "Staff know who leads the response to a misdirected email."
  ],
  source: "wire",
  firstCall: "Tell us how a filing, settlement or new matter moves through the firm. No client names or case files are needed.",
  questions: "Questions managing partners ask",
  faqs: [
    {
      question: "Will this interrupt billable work?",
      answer: "We agree on change windows around hearings and filing deadlines. We can pilot a change with one matter team before proposing a wider rollout."
    },
    {
      question: "Can we keep our current IT provider?",
      answer: "Yes. Your provider can help collect evidence and implement the findings. We can also share responsibility for agreed security or recovery tasks."
    },
    {
      question: "What can we give our insurer or ethics counsel?",
      answer: "Agree on the evidence list first. It might include access reviews, training records, a recovery test and an incident plan. Your counsel interprets professional obligations and the carrier decides what it accepts."
    }
  ],
  invitation: "Which part of your practice needs a second look?"
};

export default function LawFirms() {
  return <IndustryPage sector={sector} />;
}
