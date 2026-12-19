import { industryStories } from "./industryStories";
import { IndustryPage, type Sector } from "./IndustryPage";

const sector: Sector = {
  name: "Real Estate",
  canonical: "/industries/real-estate",
  seo: "IT & Cybersecurity for Real Estate",
  title: "IT for real estate firms.",
  subtitle: "Secure listing access and shared documents, and verify changes to payment instructions before closing.",
  heroTest: "button-hero-real-estate",
  finalTest: "button-schedule-real-estate",
  id: "property",
  story: industryStories["real-estate"],
  scenario: "Which portal did escrow send?",
  situation: "The transaction coordinator checks with escrow using a number already in the closing file. The second link is unfamiliar to them, too. The agent needs to reach the buyer before any documents change hands.",
  document: "Closing file review",
  steps: [
    {
      action: "Stop and flag the message",
      owner: "Agent",
      task: "Pause the upload and the transfer.",
      entry: "Buyer reported an unfamiliar link. Escrow contact and transaction coordinator notified separately.",
      reason: "The message asks for two sensitive actions. The transaction team needs to account for both."
    },
    {
      action: "Check with escrow",
      owner: "Coordinator",
      task: "Use the escrow number already on record.",
      entry: "Escrow confirmed the link was not theirs. The original portal is still in use.",
      reason: "Calling an established number avoids relying on contact details supplied in the new message."
    },
    {
      action: "Close the loop",
      owner: "Broker",
      task: "Confirm the next step with everyone involved.",
      entry: "Buyer reached by phone. No ID or funds sent. IT asked to review mailbox activity and external links.",
      reason: "Documenting what was shared gives the brokerage and its response team a common starting point."
    }
  ],
  work: "Keep control of the transaction across offices and devices.",
  services: [
    [
      "security-awareness",
      "Closing instructions",
      "Rehearse how an agent responds to a last-minute change. Establish trusted contacts and a clear escalation path for questionable messages."
    ],
    [
      "data-encryption",
      "Deal rooms and signatures",
      "Review who can open contracts, identification records and signing links. Limit external access and document when to close it."
    ],
    [
      "managed-workplace",
      "Mobile agents",
      "Prepare devices for field use, protect sign-ins and revoke access when agents leave. Agree on how to recover transaction files before a closing deadline."
    ]
  ],
  checklist: "Can your team verify the next closing?",
  items: [
    "We establish trusted contact numbers before closing day.",
    "Agents know how to report a suspicious request for money or ID.",
    "Staff use a second sign-in factor for email and deal rooms.",
    "Shared deal links have an owner and a review date.",
    "We review access when agents move teams or leave.",
    "We have tested access to a recovered transaction file."
  ],
  source: "wire",
  firstCall: "Describe how an offer becomes a closing packet and where the handoffs feel uncertain. Leave buyer names, IDs and account details out.",
  questions: "Questions brokers ask",
  faqs: [
    {
      question: "Does this replace our title or escrow provider?",
      answer: "No. We help define the brokerage’s side of the handoff and confirm the contacts, tools and verification steps with the providers you use."
    },
    {
      question: "Can you work with independent agents?",
      answer: "Yes. We first separate brokerage accounts from personally owned devices and agree on what the brokerage may manage. Your agents see the proposed boundaries before enrollment."
    },
    {
      question: "Can you help with retention and disclosure records?",
      answer: "We can help document access, retention settings and signing histories. Your compliance lead sets the retention and disclosure rules for each transaction."
    }
  ],
  invitation: "Walk us through your next closing."
};

export default function RealEstate() {
  return <IndustryPage sector={sector} />;
}
