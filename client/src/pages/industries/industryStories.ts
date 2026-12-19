// One fictional situation per destination. The directory and the opening
// of the guide share a headline so a filtered visit keeps its context.
export const industryStories = {
  "accounting-finance": {
    name: "Accounting and finance",
    headline: "The workpaper left behind after tax season",
    lead: "A seasonal preparer leaves at five. The tax manager finds two client folders that only the preparer can open.",
  },
  healthcare: {
    name: "Healthcare practices",
    headline: "The morning the schedule went blank",
    lead: "Patients are arriving. Both reception desks have lost the appointment list, and the phones are still ringing.",
  },
  "law-firms": {
    name: "Law firms",
    headline: "A new account number before the wire deadline",
    lead: "A bookkeeper is about to release a settlement when an email arrives in the existing thread. The sender wants the money sent to a different bank.",
  },
  nonprofits: {
    name: "Nonprofits",
    headline: "The guest list that outlasted the gala",
    lead: "On Monday, a volunteer opens Saturday’s check-in link to look up a missing name. The entire attendance list is still there.",
  },
  "professional-services": {
    name: "Professional services",
    headline: "A contractor joins the project midweek",
    lead: "The deadline moves up. A contractor needs the working drawings, but the same workspace holds the firm’s internal estimates.",
  },
  "real-estate": {
    name: "Real estate",
    headline: "Two closing links for one buyer",
    lead: "On the drive home from the final walkthrough, a buyer calls the agent. A second portal is asking for a photo ID and offering new wire instructions.",
  },
  "animal-hospitals": {
    name: "Veterinary practices",
    headline: "Where did the X-ray go?",
    lead: "The technician sees the new study at the imaging station. In the exam room, the veterinarian can open only last year’s images.",
  },
} as const;
