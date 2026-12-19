import { industryStories } from "./industryStories";
import { IndustryPage, type Sector } from "./IndustryPage";

const sector: Sector = {
  name: "Healthcare",
  canonical: "/industries/healthcare",
  seo: "Healthcare IT & HIPAA Security | Arizona Practices",
  title: "IT for healthcare practices.",
  subtitle: "Give staff the access they need at check-in, in exam rooms and at billing. Plan how to keep seeing patients during an outage.",
  heroTest: "button-hero-assessment",
  finalTest: "button-get-assessment",
  id: "healthcare",
  story: industryStories["healthcare"],
  scenario: "Who keeps check-in moving?",
  situation: "The practice manager opens the downtime procedure. One person coordinates the front desk while another works with the scheduling vendor. Use fictional appointments for this drill.",
  document: "Downtime drill",
  steps: [
    {
      action: "Confirm the scope",
      owner: "Front desk",
      task: "Identify what staff can still reach.",
      entry: "Two workstations cannot open scheduling. Phones work. Practice manager and IT notified.",
      reason: "The support team needs the affected systems, time and location. It can start without a patient name or chart."
    },
    {
      action: "Use the approved plan",
      owner: "Practice manager",
      task: "Give the team one source of instructions.",
      entry: "Downtime procedure opened. Assigned a lead for staff updates while IT contacts the vendor.",
      reason: "A written practice procedure gives staff a point of contact and avoids improvised copies of patient data."
    },
    {
      action: "Check the return to service",
      owner: "Application lead",
      task: "Test the workflow before closing the issue.",
      entry: "Sample appointment retrieved. Practice manager assigned reconciliation and scheduled a review of the vendor contact list.",
      reason: "A restored login is only part of recovery. The practice still needs to account for work completed during the outage."
    }
  ],
  work: "Trace patient information through the practice.",
  services: [
    [
      "managed-workplace",
      "Front desk, clinical rooms and billing",
      "Map access to your electronic health record, imaging, email and billing tools. Assign individual accounts and review access after role changes."
    ],
    [
      "security-operations",
      "Devices and vendor connections",
      "Identify unmanaged workstations, remote support paths and suspicious sign-ins. Agree on who reviews alerts and when to contact the practice."
    ],
    [
      "compliance-reports",
      "HIPAA security documentation",
      "Organize risk analysis records, access reviews, business associate agreements and recovery test results for the practice’s privacy and security leads."
    ]
  ],
  checklist: "What could you show during a security review?",
  items: [
    "Our system inventory covers where electronic patient information moves.",
    "We can identify and remove former staff and vendor access.",
    "Shared workstations support individual sign-ins and screen locking.",
    "We know which vendors have access and where agreements are filed.",
    "The team has rehearsed its approved downtime procedure.",
    "A named lead follows up on findings from the last risk analysis."
  ],
  source: "healthcare",
  firstCall: "Describe a scheduling, imaging or billing interruption using fictional details. Do not share patient information in the booking form.",
  questions: "Questions practice managers ask",
  faqs: [
    {
      question: "How do you handle patient information?",
      answer: "Start with system names and roles. We confirm the agreed scope and complete a business associate agreement before any work that gives us access to protected health information. Use the approved secure channel for that work."
    },
    {
      question: "Is the assessment a HIPAA certification?",
      answer: "No. The assessment identifies risks, supporting evidence and recommended actions within a defined scope. Your practice and its advisers determine its obligations."
    },
    {
      question: "Our record system is hosted. What would you check?",
      answer: "We review staff accounts, clinical workstations, email, vendor access and recovery responsibilities. We coordinate application questions with the host and can work alongside your IT provider."
    }
  ],
  invitation: "Which system would your practice miss first?"
};

export default function Healthcare() {
  return <IndustryPage sector={sector} />;
}
