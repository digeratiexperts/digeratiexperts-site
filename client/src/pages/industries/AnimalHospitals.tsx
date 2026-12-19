import { industryStories } from "./industryStories";
import { IndustryPage, type Sector } from "./IndustryPage";

const sector: Sector = {
  name: "Animal Hospitals",
  canonical: "/industries/animal-hospitals",
  seo: "IT & Cybersecurity for Veterinary Practices",
  title: "IT for veterinary practices.",
  subtitle: "Keep the front desk, treatment rooms and imaging systems connected. Give rotating staff the right access to practice records.",
  heroTest: "button-hero-vet",
  finalTest: "button-schedule-call",
  id: "veterinary",
  story: industryStories["animal-hospitals"],
  scenario: "Trace the missing study.",
  situation: "The team checks a sample image at each stop. That gives both software vendors the same starting point and the practice manager one ticket to follow.",
  document: "Imaging support log",
  steps: [
    {
      action: "Locate the interruption",
      owner: "Technician",
      task: "Separate capture from delivery.",
      entry: "A sample study appears on the imaging workstation. The exam room can open older studies only.",
      reason: "Knowing what still works helps the support team narrow the investigation without interrupting other rooms."
    },
    {
      action: "Coordinate the vendors",
      owner: "IT lead",
      task: "Assign one person to follow the handoff.",
      entry: "The imaging vendor is checking the transfer queue. Practice software support has the same ticket reference.",
      reason: "Both vendors can follow the same timeline. Staff know who will provide the next update."
    },
    {
      action: "Verify in the room",
      owner: "Practice manager",
      task: "Confirm the result where staff need it.",
      entry: "Test image opened in the exam room. The team reconciled pending studies and recorded the support contacts.",
      reason: "The clinic can confirm the full workflow before the ticket closes."
    }
  ],
  work: "Connect the front desk, imaging station and treatment rooms.",
  services: [
    [
      "managed-it-support",
      "Practice systems and imaging",
      "Keep a support inventory for your practice management system, imaging tools and billing applications. Coordinate outages across locations and vendors."
    ],
    [
      "managed-workplace",
      "Relief staff and shared stations",
      "Give rotating staff their own sign-ins. Review remote support access, device protection and who can reach client and payment systems."
    ],
    [
      "backup-disaster-recovery",
      "Recovery across locations",
      "Confirm which records and images the software provider backs up. Test a sample restore and document the order in which systems should return."
    ]
  ],
  checklist: "Can each shift reach the tools it needs?",
  items: [
    "Every location has an up-to-date vendor contact list.",
    "Relief staff use individual accounts with an end date.",
    "Staff know how to report a missing image or record.",
    "We know who can reach payment systems and client details.",
    "Our backup plan covers both practice records and images.",
    "A team member has opened a restored sample at a clinic workstation."
  ],
  source: "small",
  firstCall: "Tell us about the handoff that slows down your busiest shift. Bring the names of your practice and imaging systems, without client records.",
  questions: "Questions veterinary teams ask",
  faqs: [
    {
      question: "Can we keep our practice management system?",
      answer: "We start with the software and hardware you use today. We confirm vendor support and maintenance windows before proposing changes."
    },
    {
      question: "How would you support a second hospital?",
      answer: "We map each location’s connectivity, local devices and shared applications. Then we identify what can be supported centrally and what requires an on-site visit."
    },
    {
      question: "Can you review our payment terminals?",
      answer: "We can check connectivity, account access and the boundary between clinic equipment and the payment network. Your payment processor confirms its own requirements."
    }
  ],
  invitation: "Which handoff slows down your clinic?"
};

export default function AnimalHospitals() {
  return <IndustryPage sector={sector} />;
}
