import { industryStories } from "./industryStories";
import { IndustryPage, type Sector } from "./IndustryPage";

const sector: Sector = {
  name: "Nonprofits",
  canonical: "/industries/nonprofits",
  seo: "IT & Cybersecurity for Nonprofits",
  title: "IT for nonprofits.",
  subtitle: "Make onboarding and offboarding easier for staff and volunteers while protecting donor records and keeping costs visible.",
  heroTest: "button-hero-nonprofit",
  finalTest: "button-schedule-nonprofit",
  id: "nonprofits",
  story: industryStories["nonprofits"],
  scenario: "Which invitations are still open?",
  situation: "The coordinator needs an attendance record for thank-you notes. Finance needs a separate report to reconcile gifts. Once the teams have their copies, the coordinator checks for open invitations.",
  document: "Event closeout",
  steps: [
    {
      action: "Separate the records",
      owner: "Event coordinator",
      task: "Hand off follow-up to the right people.",
      entry: "Development accepted the attendance list. Finance confirmed it could open the reconciliation report.",
      reason: "Named owners reduce the chance that the only working copy stays in a volunteer’s personal account."
    },
    {
      action: "Retire temporary access",
      owner: "System owner",
      task: "Review every guest and shared link.",
      entry: "Event roles removed. Two invitation links were still active and have been withdrawn.",
      reason: "An expired volunteer account may leave behind a separate link that still opens the guest list."
    },
    {
      action: "Keep a record",
      owner: "Director",
      task: "File the review with the event records.",
      entry: "Access review signed off. The next event plan now includes an end date for volunteer accounts.",
      reason: "Keep the review date and responsible person on file without distributing donor details in the summary."
    }
  ],
  work: "Support the people behind each program.",
  services: [
    [
      "managed-workplace",
      "Staff, volunteers and board members",
      "Use separate roles for volunteers, donor database users and financial approvers. Give temporary access an end date."
    ],
    [
      "compliance-reports",
      "Evidence for grants",
      "Translate a funder’s questions into an evidence list. Gather training records, vendor reviews and recovery procedures without circulating donor lists."
    ],
    [
      "vcio-strategy",
      "A budget the board can review",
      "Separate ongoing support, project work and equipment costs. Check nonprofit licensing eligibility and plan for seasonal changes in staffing."
    ]
  ],
  checklist: "Could you account for every donor list?",
  items: [
    "We know who can export our donor records.",
    "Event volunteers receive only the access their task needs.",
    "A named person closes temporary accounts and links.",
    "Finance checks changes to vendor payment information independently.",
    "We have tested recovery of key fundraising records.",
    "The board can see recurring expenses separately from project costs."
  ],
  source: "small",
  firstCall: "Choose a program or event. Describe how staff, volunteers and partners work together, and what your next budget needs to cover.",
  questions: "Questions nonprofit directors ask",
  faqs: [
    {
      question: "Is there a nonprofit rate?",
      answer: "DE offers eligible 501(c)(3) organizations a 20% managed IT discount. Ask us to confirm eligibility and show the discount and any separate costs in your written proposal."
    },
    {
      question: "Can we keep donated software and equipment?",
      answer: "We review licensing, support status and the work each item does. We can also check nonprofit programs for Microsoft, Google, Adobe and Salesforce. Each vendor makes its own eligibility decisions."
    },
    {
      question: "Can you help with a grant review?",
      answer: "Bring the funder’s questions with personal information removed. We can identify the records your team has and the gaps to address before submission. The funder decides what it accepts."
    }
  ],
  invitation: "Bring one program and a budget question."
};

export default function Nonprofits() {
  return <IndustryPage sector={sector} />;
}
