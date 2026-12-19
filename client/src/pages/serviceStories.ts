/** Illustrative examples. No live customer, ticket, incident or performance data. */
export type ServiceStory = {
  headline: string;
  opener: string;
  record: string;
  phases: [string, string, string][];
  handoff: string;
  related: [string, string, string];
};

export const stories: Record<string, ServiceStory> = {
  "managed-it-support": {
    headline: "Two people lose access to the same folder.",
    opener: "One ticket looks like a sign-in problem. The second points to a shared cause. Here’s what the office manager should be able to see.",
    record: "Service Desk ticket",
    phases: [
      ["Connect the requests", "Check who is affected and what still works. Keep the two callers on one thread so they get the same updates.", "Two reports · Project folder unavailable"],
      ["Find the owner", "Review recent changes with the person who controls the folder. Confirm who should have access before changing permissions.", "Owner confirmed · Access list reviewed"],
      ["Confirm the fix", "Have both people open the folder from their usual devices. Record the cause and add a check to the next team change.", "Both users confirmed access · Follow-up assigned"],
    ],
    handoff: "Bring an example of a recurring support problem and tell us who handles it today.",
    related: ["Co-managed IT", "/solutions/co-managed-it", "Already have an IT lead? Decide which requests stay with your team."],
  },
  "managed-workplace": {
    headline: "A new hire starts on Monday.",
    opener: "The manager knows the role. The employee needs a laptop, the right apps and a working sign-in. Follow the request from approval to handoff.",
    record: "New hire checklist",
    phases: [
      ["Before the start date", "The manager confirms the employee’s role, start date and approved applications. Finance approves any new licenses.", "Role confirmed · Design team"],
      ["Prepare the equipment", "Assign a managed laptop and set up the agreed applications, email and group memberships.", "Device assigned · Team mailbox prepared"],
      ["Check the first sign-in", "Walk through sign-in and confirm the employee can reach the project workspace. Keep any remaining request with a named owner.", "Project workspace verified · One license pending"],
    ],
    handoff: "Tell us how often you hire and who approves devices, email and app access.",
    related: ["Managed IT support", "/solutions/managed-it-support", "See who takes over if the employee needs help after onboarding."],
  },
  "co-managed-it": {
    headline: "Your only IT lead is on vacation.",
    opener: "A business application stops working. A written handoff tells the office who can investigate, who can authorize a change and when to call the vendor.",
    record: "Shared support agreement",
    phases: [
      ["Your team sets priorities", "The office manager identifies the affected staff and the work that has stopped. The backup approver confirms the priority.", "Business owner · Office manager"],
      ["DE works the escalation", "DE checks the covered systems and coordinates the vendor response within the agreed scope. Changes outside that scope go to the approver.", "Technical owner · DE and application vendor"],
      ["Return the record", "Your team receives the sequence of events, what changed, who confirmed recovery and what still needs attention.", "Handoff · IT lead to review the vendor follow-up"],
    ],
    handoff: "Bring the parts of IT your team wants to keep and the work you would like to share.",
    related: ["Support coverage", "/solutions/managed-it-support", "Compare a shared arrangement with day-to-day support."],
  },
  "cloud-backup": {
    headline: "A shared spreadsheet was overwritten.",
    opener: "The file still exists. The office needs the version from before the change. A recovery record shows how to check which version is usable.",
    record: "File restore record",
    phases: [
      ["Identify the version", "Confirm the file owner, location and last time the figures were correct. Check which recovery points are available.", "Requested version · Before the payroll edit"],
      ["Restore a copy", "Recover the chosen version to a separate location so the current file stays intact while the owner checks the contents.", "Recovered copy · Awaiting owner review"],
      ["Verify the contents", "The owner opens the recovered copy and checks the missing worksheet. Record the result and any gaps in backup coverage.", "Worksheet verified · Original left intact"],
    ],
    handoff: "List the files and cloud applications you could least afford to lose.",
    related: ["Disaster recovery", "/solutions/backup-disaster-recovery", "Plan the order in which whole applications and servers come back."],
  },
  "backup-disaster-recovery": {
    headline: "Which system has to come back first?",
    opener: "An office cannot process orders while its server is down. A recovery exercise reveals which systems the order desk depends on.",
    record: "Recovery exercise",
    phases: [
      ["Define the business target", "Identify how long the order desk can pause and how much recent order data the business could recreate.", "Priority workflow · Order entry"],
      ["Test the sequence", "Restore dependencies and the application in a test environment. Record the elapsed time and the date of the recovered data.", "Sequence · Sign-in, database, order application"],
      ["Check real work", "Ask the order desk to open a sample order. Compare the results with the agreed targets and assign any corrective work.", "Review · Rehearse order entry with a second operator"],
    ],
    handoff: "Tell us what your team must be able to do first after an outage.",
    related: ["Cloud backup", "/solutions/cloud-backup", "See how recovery of a single file differs from restoring a business service."],
  },
  "security-awareness": {
    headline: "A supplier says its bank details changed.",
    opener: "A team can practice this decision without moving any money. The exercise follows the request from the inbox to the person authorized to approve it.",
    record: "Training exercise",
    phases: [
      ["Spot the decision", "The supplier’s name is familiar, but the destination account is new. In this exercise the bookkeeper pauses the change and flags the message for review.", "Scenario · New payment instructions"],
      ["Practice reporting", "The accounts lead calls the supplier using the number already on file and records who confirmed the request.", "Payment change held · Verification requested"],
      ["Review the friction", "The backup approver checks the verification record. If nobody is authorized to cover the absence, the payment stays on hold.", "Next exercise · Practice coverage when the approver is away"],
    ],
    handoff: "Bring one high-risk decision your staff makes by email.",
    related: ["Threat detection", "/solutions/threat-detection", "See how a reported message can become a technical investigation."],
  },
  "threat-detection": {
    headline: "An unfamiliar sign-in appears.",
    opener: "A travel day and a stolen account can look similar. Follow an example review from the first alert to a decision the account owner can understand.",
    record: "Incident review",
    phases: [
      ["Review the signal", "Check the account, device and related activity. Note what is known and what still needs confirmation.", "Alert · Unfamiliar sign-in for a sales account"],
      ["Confirm the context", "Contact the user through an agreed channel. Follow the response plan if the activity is unexpected.", "User response · Activity not recognized"],
      ["Document the response", "Record the approved actions, check restored access with the user and assign any follow-up review.", "Follow-up · Review activity during the affected period"],
    ],
    handoff: "Tell us who receives alerts today and who can approve a response after hours.",
    related: ["Security operations", "/solutions/security-operations", "Look beyond one alert to recurring patterns and reporting."],
  },
  "security-operations": {
    headline: "The same alert keeps returning.",
    opener: "A monthly review should explain what changed. In this example, repeated alerts arrive at the same time every week.",
    record: "Operations review",
    phases: [
      ["Group related events", "Compare the dates and affected devices. Ask the application owner whether a recurring business process matches the pattern.", "Pattern · Weekly activity on the same devices"],
      ["Review the cause", "Compare the evidence with the approved maintenance schedule. Document the explanation and any remaining exceptions.", "Finding · One device outside the maintenance group"],
      ["Track the exception", "Assign a follow-up to the device owner. Keep the unresolved item visible in the next review.", "Open item · Confirm the device owner and intended use"],
    ],
    handoff: "Bring a recent alert summary and the questions it left unanswered.",
    related: ["Unified security", "/solutions/unified-security", "See how identity, devices, email and backups fit together."],
  },
  "vcio-strategy": {
    headline: "Three contracts renew in the same month.",
    opener: "Finance sees three invoices. Your staff uses two tools for the same job. An IT review makes the trade-offs visible before renewal.",
    record: "Technology roadmap",
    phases: [
      ["Inventory the commitments", "Identify owners, notice deadlines, actual usage and any services that rely on the products.", "Review · File sharing, backup and collaboration"],
      ["Compare the options", "Weigh the cost of renewal against migration, training, data retention and the disruption of changing tools.", "Decision pending · Compare migration effort"],
      ["Assign a decision date", "Name a business owner for the decision and schedule the review before the earliest cancellation deadline.", "Owner · Finance lead with IT input"],
    ],
    handoff: "Bring the next renewal date or investment decision on your calendar.",
    related: ["Compliance reports", "/solutions/compliance-reports", "Document the evidence behind a budget or risk decision."],
  },
  "data-encryption": {
    headline: "A client requests a large file.",
    opener: "The usual email attachment is too large. An employee needs a convenient way to deliver the file without widening access to the entire client folder.",
    record: "File sharing review",
    phases: [
      ["Clarify the request", "Confirm the intended recipient, the approved material and how long they need access.", "Request · One approved project file"],
      ["Choose the delivery method", "Review approved sharing tools with the file owner and agree on a delivery method for this recipient.", "Delivery · Restricted project link"],
      ["Review access", "Check that the recipient can open the file. Assign a review date so temporary access is reconsidered when the project ends.", "Owner · Project lead at closeout"],
    ],
    handoff: "Identify a document that regularly moves between your office and a client.",
    related: ["Managed workplace", "/solutions/managed-workplace", "Connect document access to roles, devices and staff changes."],
  },
  "compliance-reports": {
    headline: "An insurer asks for evidence.",
    opener: "A renewal questionnaire asks when account access was last reviewed. A useful answer links the review to a date, an owner and any open exceptions.",
    record: "Evidence register",
    phases: [
      ["Identify the request", "Confirm which accounts and review period the question covers. List the people responsible for the evidence.", "Request · Last quarterly access review"],
      ["Check the evidence", "Compare the documented decision with the account inventory. Flag anything missing rather than assuming the review was complete.", "Open item · One application lacks owner sign-off"],
      ["Assign the follow-up", "Ask the application owner for a dated decision. The business reviews the final response before submitting it.", "Status · Awaiting business approval"],
    ],
    handoff: "Tell us which questionnaire or reporting deadline you’re working toward.",
    related: ["Security training", "/solutions/security-awareness", "See an example of documenting training and follow-up."],
  },
  "unified-security": {
    headline: "A departing employee used five different apps.",
    opener: "Disabling one account only answers part of the question. A shared review connects the employee’s sign-in, work device and application access.",
    record: "Access review",
    phases: [
      ["Map the accounts", "Review the employee’s approved applications with their manager and note any separate accounts.", "Inventory · Four linked apps and one separate account"],
      ["Coordinate the handoff", "Agree on ownership of shared work, device return and the timing of each change with the manager.", "Handoff · Manager to confirm ownership"],
      ["Check remaining access", "Review the evidence from each system. Assign an owner to any account whose status remains uncertain.", "Exception · Vendor confirmation pending"],
    ],
    handoff: "Tell us which systems have separate owners or are hardest to reconcile.",
    related: ["Security operations", "/solutions/security-operations", "Explore how recurring exceptions enter an operations review."],
  },
  "professional-services": {
    headline: "Which files can the contractor open?",
    opener: "The project lead shares the working drawings, then checks the contractor’s view. The estimate stays private. When the job ends, the lead confirms the handoff and removes access.",
    record: "Project access record",
    phases: [
      ["Define the boundary", "Confirm the project owner, approved materials, required tools and end date for the engagement.", "Scope · One project workspace"],
      ["Test the workflow", "Check that the contractor can reach the approved version of the plans and submit work to the correct location.", "Check · Current drawings visible"],
      ["Close the engagement", "Confirm that the project lead has the final deliverables and review the contractor’s remaining access.", "Closeout · Project lead to verify handoff"],
    ],
    handoff: "Tell us how employees, consultants and clients collaborate across locations.",
    related: ["Data protection", "/solutions/data-encryption", "Review your options for sensitive files and external sharing."],
  },
  "proactive-ecosystem": {
    headline: "The second office changes the plan.",
    opener: "A firm is adding a location with its own network and a shared business application. Headcount alone cannot explain the change in scope.",
    record: "Service planning review",
    phases: [
      ["Check the footprint", "List both locations, staff, internet connections, vendor agreements and devices that need support.", "Footprint · Two offices with a shared application"],
      ["Find dependencies", "Identify what stops working if either connection goes down. Confirm which office needs a local recovery option.", "Dependency · Shared order entry"],
      ["Compare coverage", "Review site minimums, user rates, operating hours, recovery needs and optional work with your decision-maker.", "Decision · Compare options before signing the lease"],
    ],
    handoff: "Bring the number of people, locations and applications your business depends on.",
    related: ["Compare plans", "/pricing", "Estimate monthly costs for your sites and team."],
  },
};
