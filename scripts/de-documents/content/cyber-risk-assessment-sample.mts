import type { Doc } from "../system/families.mts";
import { BOOK, NO_NAMES } from "./shared.mts";
import {
  findingsListHtml,
  roadmapHtml,
  type ReportFinding,
} from "../../../shared/deReportVisuals";

const FINDINGS: ReportFinding[] = [
  {
    id: "F-01",
    domainId: "identity",
    severity: "act_now",
    title: "Privileged and shared accounts are not consistently covered by MFA",
    found: "MFA is enabled for some users, but privileged accounts and shared accounts are not consistently enforced.",
    why: "A single stolen password could expose email, cloud files, administrative portals or client data.",
    fix: "Confirm MFA coverage for every user and administrator, and remove or vault shared accounts.",
    effort: "First 30 days",
  },
  {
    id: "F-02",
    domainId: "devices",
    severity: "improve",
    title: "Workstations have mixed protection and an incomplete inventory",
    found: "Workstations have mixed protection status and inconsistent device inventory.",
    why: "Unknown or unmanaged devices increase ransomware and data-exposure risk.",
    fix: "Standardize endpoint protection and keep a complete device inventory.",
    effort: "Days 31–60",
  },
  {
    id: "F-03",
    domainId: "backup",
    severity: "act_now",
    title: "Backups exist, but restores are not evidenced",
    found: "Backups exist, but restore testing and retention evidence are not documented.",
    why: "The company may not know whether it can recover after ransomware, deletion, hardware failure or cloud account compromise.",
    fix: "Run a restore test, record the time taken, and repeat on a schedule.",
    effort: "First 30 days",
  },
  {
    id: "F-04",
    domainId: "email",
    severity: "improve",
    title: "Phishing controls and training are inconsistent",
    found: "Phishing controls and user training are inconsistent.",
    why: "Employees remain a high-risk entry point for credential theft and business email compromise.",
    fix: "Standardize email protection and run regular, measured awareness training.",
    effort: "Days 31–60",
  },
  {
    id: "F-05",
    domainId: "network",
    severity: "improve",
    title: "Remote access has no documented secure access model",
    found: "Remote access and branch connectivity are handled without a documented secure access model.",
    why: "Operational growth may create hidden risk across users, sites and vendors.",
    fix: "Document and apply a secure remote-access model for users, sites and vendors.",
    effort: "Days 31–60",
  },
];

export const cyberRiskSample: Doc = {
  slug: "cyber-risk-assessment-sample",
  family: "report",
  file: "assets/resources/reports/cyber-risk-assessment-sample.pdf",
  docId: "DE-RP-CRA",
  edition: "2026.12",
  title: "Cyber Risk Assessment Sample Report (EXAMPLE) | Digerati Experts",
  kicker: "Sample report",
  h1: "Cyber Risk Assessment",
  subtitle: "A practical view of business technology risk, security gaps and prioritized remediation.",
  keywords: "Digerati Experts, Cyber Risk Assessment, sample report, example, cybersecurity, remediation roadmap",
  example: true,
  cta: {
    label: "Schedule a Cyber Risk Assessment",
    detail: "Receive findings specific to your business, in this format, with a remediation roadmap you can act on.",
    ...BOOK,
  },
  scopeNote: `Sample report. The organization, observations, rating and roadmap are illustrative and describe no real client. ${NO_NAMES}`,
  brief: {
    k: "Sample report · Cyber Risk Assessment",
    q: "A practical view of business technology risk, security gaps and prioritized remediation.",
    bottomLabel: "Sample bottom line",
    bottom:
      "Overall sample risk rating: **Moderate to High.** The exposure sits in identity security, backup validation, email protection, endpoint visibility and outdated network assumptions.",
    bottomDetail:
      "This sample shows the type of business-facing output Digerati Experts can provide after a Cyber Risk Assessment. It is not a client-specific finding. The gauge and grid use example values; four of the nine domains were not in the original sample and are marked Not assessed.",
    rating: {
      label: "Moderate to High",
      needleAt: 45,
      caption: "EXAMPLE rating — not a client score",
    },
    domains: [
      { id: "identity", status: "act_now" },
      { id: "email", status: "improve" },
      { id: "devices", status: "improve" },
      { id: "backup", status: "act_now" },
      { id: "network", status: "improve" },
      { id: "cloud", status: "not_assessed" },
      { id: "people", status: "not_assessed" },
      { id: "policy", status: "not_assessed" },
      { id: "alerts", status: "not_assessed" },
    ],
    takeaways: [
      { b: "Start with identity and recovery.", s: "Confirm MFA coverage, backup recoverability, endpoint protection and administrative access controls." },
      { b: "Fix in a 30 / 60 / 90-day sequence.", s: "Access and recovery first, then standardization, then reporting, training and review cadence." },
      { b: "Show risk, not raw tool data.", s: "What is exposed, why it matters, and what should be fixed first." },
    ],
    toc: true,
  },
  blocks: [
    {
      t: "section",
      title: "Executive risk summary",
      body: [
        {
          t: "p",
          text: "The purpose of a Cyber Risk Assessment is to translate technical gaps into business risk, operational exposure and a prioritized remediation roadmap. The assessment should not overwhelm leadership with raw tool data; it should show what is exposed, why it matters and what should be fixed first.",
        },
        {
          t: "table",
          head: ["Summary item", "Sample result"],
          rowHeader: true,
          widths: ["30%", "70%"],
          rows: [
            ["Overall risk rating", "Moderate to High"],
            ["Primary exposure themes", "Identity security, backup validation, email protection, endpoint visibility and outdated network assumptions"],
            ["Recommended first action", "Confirm MFA coverage, backup recoverability, endpoint protection and administrative access controls"],
          ],
          caption: "EXAMPLE content. Not a finding about any organization.",
        },
      ],
    },
    {
      t: "section",
      title: "Sample risk findings",
      intro: "Each observation is paired with why it matters and a practical fix. These five cards restate the sample findings from the previous edition; they are not new observations.",
      body: [{ t: "html", html: findingsListHtml(FINDINGS) }],
    },
    {
      t: "section",
      title: "Priority remediation roadmap",
      intro: "The sequence is the same 30 / 60 / 90-day plan as the previous sample, shown here as Now, Next and Later.",
      body: [{
        t: "html",
        html: roadmapHtml(
          [
            { lane: "now", title: "First 30 days", detail: "Verify MFA for all users and administrators, remove stale accounts, validate backup restore capability and document critical systems." },
            { lane: "next", title: "Days 31–60", detail: "Standardize endpoint protection, patching, email security and secure remote access." },
            { lane: "later", title: "Days 61–90", detail: "Build recurring reporting, user security training, compliance evidence and an executive technology review cadence." },
          ],
          { example: true },
        ),
      }],
    },
    {
      t: "section",
      title: "Assessment deliverables",
      body: [{
        t: "list",
        items: [
          "Executive risk summary",
          "Technical findings summary",
          "Priority remediation roadmap",
          "Identity, endpoint, email, backup and network observations",
          "Recommended service model: a targeted standalone service or broader ProActive Ecosystem coverage",
        ],
      }],
    },
    {
      t: "editorial",
      inline: true,
      sections: [
        {
          rail: "Limitations",
          id: "limitations",
          h: "How to read this sample",
          paras: [
            "This sample shows the type of business-facing output Digerati Experts can provide after a Cyber Risk Assessment. It is not a client-specific finding.",
          ],
          list: [
            "The organization, observations, risk rating and roadmap are illustrative. They describe no real client.",
            "A real assessment reports what is found in your environment, so its findings, rating and sequence will differ.",
            "The roadmap shows the shape of prioritized remediation, not a commitment to particular dates or outcomes.",
            "The nine-domain grid is the standard layout for this report family. Four domains (cloud, people, policy, alerts) were not in the original five-area sample and are marked Not assessed.",
            "The gauge shows the sample word rating. It is not a published numeric score.",
          ],
        },
      ],
      close: true,
    },
  ],
};
