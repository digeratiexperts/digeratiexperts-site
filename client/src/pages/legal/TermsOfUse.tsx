import { LegalDocumentLayout } from "@/components/LegalDocumentLayout";
import { FileText, Shield, AlertTriangle, Scale, Clock, DollarSign } from "lucide-react";
import { PRIMARY_PHONE, formatAddressOneLine, hasPublicPhone, COMPANY } from "@/data/companyContact";
import { MDR_TIER_LINE, MONITORING_BASE_LINE, SLA_TARGETS_LINE } from "@shared/publicServiceClaims";
import { AGREEMENT_PATHS, AGREEMENT_PUBLISH_DATE } from "./agreementTerms";

const NON_PAYMENT_STAGES: ReadonlyArray<readonly [string, string]> = [
  ["Day 5", "Payment reminder."],
  ["Day 20", "Written notice of suspension."],
  [
    "Day 31",
    "Digerati Experts may suspend client-facing services (help desk and support, projects, on-site work, and new requests). Network and security monitoring (NOC and SOC), backups, and agents keep running.",
  ],
  [
    "Day 45",
    "Written notice that the NOC and SOC services are at risk of shut-off, giving 7 days to pay (14 days for regulated clients, such as clients with a Business Associate Agreement).",
  ],
  ["Day 52 (Day 59 for regulated clients)", "If still unpaid, Digerati Experts may shut off the NOC and SOC services."],
  ["Day 55 or later", "Digerati Experts may terminate for non-payment under the MSA."],
];

export default function TermsOfUse() {
  const lastUpdated = AGREEMENT_PUBLISH_DATE;

  return (
    <LegalDocumentLayout
      title="Terms of Service"
      subtitle={`Last Updated: ${lastUpdated}`}
      description="Digerati Experts terms of service governing use of managed security and IT services."
      canonical="/legal/terms-of-use"
      icon={<FileText className="h-5 w-5" />}
    >
            <p className="mb-8 text-lg leading-relaxed text-[#3A3448]">
              Please read these Terms of Service carefully before using Digerati Experts' managed security
              and IT services. These terms govern your use of our services and establish the framework for
              our partnership in protecting your business.
            </p>

            {/* Acceptance */}
            <div className="mb-12">
              <h2 className="text-2xl font-bold text-[#1A1228] mb-4">1. Acceptance of Terms</h2>
              <p className="text-[#3A3448] leading-relaxed">
                By accessing or using Digerati Experts' services, you ("Client," "you," or "your") accept and 
                agree to be bound by these Terms of Service ("Terms"). If you do not agree to these Terms, 
                please do not use our services.
              </p>
              <p className="text-[#3A3448] leading-relaxed mt-4">
                These Terms apply to all users of our services, including visitors to our website, prospective 
                clients, and clients who have executed a Master Service Agreement (MSA) with Digerati Experts.
              </p>
              <p className="text-[#3A3448] leading-relaxed mt-4">
                <strong className="text-[#1A1228]">Important:</strong> For clients who have signed an MSA or Statement of Work (SOW), 
                those specific agreements take precedence over these general Terms of Service in case of conflict.
              </p>
            </div>

            {/* Definitions */}
            <div className="mb-12">
              <h2 className="text-2xl font-bold text-[#1A1228] mb-4">2. Definitions</h2>
              <div className="border border-[var(--de-paper-hairline)] bg-white p-6 rounded-lg">
                <ul className="space-y-3 text-[#3A3448]">
                  <li><strong className="text-[#1A1228]">"Services"</strong> means all managed IT services, managed security services, cybersecurity solutions, compliance support, and related services provided by Digerati Experts.</li>
                  <li><strong className="text-[#1A1228]">"MSP"</strong> means Managed Service Provider.</li>
                  <li><strong className="text-[#1A1228]">"MSSP"</strong> means Managed Security Service Provider.</li>
                  <li><strong className="text-[#1A1228]">"SOC"</strong> means Security Operations Center.</li>
                  <li><strong className="text-[#1A1228]">"PHI"</strong> means Protected Health Information as defined by HIPAA.</li>
                  <li><strong className="text-[#1A1228]">"PCI DSS"</strong> means Payment Card Industry Data Security Standard.</li>
                  <li><strong className="text-[#1A1228]">"SLA"</strong> means Service Level Agreement.</li>
                  <li><strong className="text-[#1A1228]">"Client Environment"</strong> means your IT infrastructure, systems, networks, and devices managed under our Services.</li>
                </ul>
              </div>
            </div>

            {/* Services Description */}
            <div className="mb-12">
              <h2 className="text-2xl font-bold text-[#1A1228] mb-4 flex items-center gap-3">
                <Shield className="h-5 w-5 text-de-magenta-paper-ink" />
                3. Service Description
              </h2>
              
              <h3 className="text-xl font-semibold text-[#1A1228] mb-3 mt-6">3.1 Managed Security Services</h3>
              <p className="text-[#3A3448] mb-4">Our managed security services include:</p>
              <ul className="list-disc pl-6 text-[#3A3448] space-y-2 mb-4">
                <li>{MONITORING_BASE_LINE} {MDR_TIER_LINE}</li>
                <li>Endpoint Detection and Response (EDR)</li>
                <li>Security Information and Event Management (SIEM)</li>
                <li>Vulnerability scanning and management</li>
                <li>Incident response and forensics</li>
                <li>Threat intelligence and analysis</li>
                <li>Security awareness training</li>
              </ul>

              <h3 className="text-xl font-semibold text-[#1A1228] mb-3 mt-6">3.2 Managed IT Services</h3>
              <ul className="list-disc pl-6 text-[#3A3448] space-y-2 mb-4">
                <li>Help desk support and user assistance</li>
                <li>Network monitoring and management</li>
                <li>Server and workstation management</li>
                <li>Patch management and updates</li>
                <li>Cloud infrastructure management</li>
                <li>Backup and disaster recovery</li>
                <li>Microsoft 365 and Google Workspace administration</li>
              </ul>

              <h3 className="text-xl font-semibold text-[#1A1228] mb-3 mt-6">3.3 Compliance Services</h3>
              <ul className="list-disc pl-6 text-[#3A3448] space-y-2">
                <li>HIPAA compliance support and Business Associate Agreements</li>
                <li>PCI DSS compliance assistance and quarterly scans</li>
                <li>NIST Cybersecurity Framework alignment</li>
                <li>Compliance evidence collection and reporting</li>
                <li>Security audits and risk assessments</li>
              </ul>
            </div>

            {/* Service Levels */}
            <div className="mb-12">
              <h2 className="text-2xl font-bold text-[#1A1228] mb-4 flex items-center gap-3">
                <Clock className="h-5 w-5 text-de-magenta-paper-ink" />
                4. Service Level Commitments
              </h2>
              
              <h3 className="text-xl font-semibold text-[#1A1228] mb-3 mt-6">4.1 Response Times</h3>
              <div className="overflow-x-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-de-magenta-ink" tabIndex={0} role="region" aria-label="Service terms table">
                <table className="min-w-full border border-[var(--de-paper-hairline)] bg-white rounded-lg">
                  <thead className="bg-black/5">
                    <tr>
                      <th className="py-3 px-4 text-left text-[#1A1228] font-semibold border-b border-[var(--de-paper-hairline)]">Priority Level</th>
                      <th className="py-3 px-4 text-left text-[#1A1228] font-semibold border-b border-[var(--de-paper-hairline)]">Description</th>
                      <th className="py-3 px-4 text-left text-[#1A1228] font-semibold border-b border-[var(--de-paper-hairline)]">Response Time</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="border-b border-[var(--de-paper-hairline)]">
                      <td className="py-3 px-4 text-[#3A3448]"><strong className="text-[#1A1228]">Critical</strong></td>
                      <td className="py-3 px-4 text-[#3A3448]">Active security breach, complete system outage</td>
                      <td className="py-3 px-4 text-[#3A3448]">15 minutes</td>
                    </tr>
                    <tr className="border-b border-[var(--de-paper-hairline)]">
                      <td className="py-3 px-4 text-[#3A3448]"><strong className="text-[#1A1228]">High</strong></td>
                      <td className="py-3 px-4 text-[#3A3448]">Major functionality impaired, security alert</td>
                      <td className="py-3 px-4 text-[#3A3448]">1 hour</td>
                    </tr>
                    <tr className="border-b border-[var(--de-paper-hairline)]">
                      <td className="py-3 px-4 text-[#3A3448]"><strong className="text-[#1A1228]">Medium</strong></td>
                      <td className="py-3 px-4 text-[#3A3448]">Partial functionality loss, non-critical issues</td>
                      <td className="py-3 px-4 text-[#3A3448]">4 hours</td>
                    </tr>
                    <tr>
                      <td className="py-3 px-4 text-[#3A3448]"><strong className="text-[#1A1228]">Low</strong></td>
                      <td className="py-3 px-4 text-[#3A3448]">Questions, requests, minor issues</td>
                      <td className="py-3 px-4 text-[#3A3448]">Next business day</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <h3 className="text-xl font-semibold text-[#1A1228] mb-3 mt-6">4.2 Service Availability</h3>
              <ul className="list-disc pl-6 text-[#3A3448] space-y-2 mb-4">
                <li><strong className="text-[#1A1228]">Service levels:</strong> {SLA_TARGETS_LINE}</li>
                <li><strong className="text-[#1A1228]">Help Desk:</strong> Available Monday-Friday 7:00 AM - 6:00 PM MST</li>
                <li><strong className="text-[#1A1228]">Emergency Support:</strong> emergency incident response for active clients, as stated in your signed agreement</li>
                <li><strong className="text-[#1A1228]">Scheduled Maintenance:</strong> Announced 5 business days in advance when possible</li>
              </ul>

              <h3 className="text-xl font-semibold text-[#1A1228] mb-3 mt-6">4.3 Service Credits</h3>
              <p className="text-[#3A3448]">
                If we fail to meet our committed response times or service availability, you may be eligible 
                for service credits as specified in your Master Service Agreement.
              </p>
            </div>

            {/* Client Responsibilities */}
            <div className="mb-12">
              <h2 className="text-2xl font-bold text-[#1A1228] mb-4">5. Client Responsibilities</h2>
              <p className="text-[#3A3448] mb-4">To ensure effective service delivery, you agree to:</p>
              
              <h3 className="text-xl font-semibold text-[#1A1228] mb-3 mt-6">5.1 Access and Cooperation</h3>
              <ul className="list-disc pl-6 text-[#3A3448] space-y-2 mb-4">
                <li>Provide remote and on-site access to your IT environment as needed</li>
                <li>Designate a primary contact person for escalations and approvals</li>
                <li>Respond promptly to requests for information or approvals</li>
                <li>Provide accurate asset inventory and network documentation</li>
                <li>Grant administrative credentials necessary for service delivery</li>
              </ul>

              <h3 className="text-xl font-semibold text-[#1A1228] mb-3 mt-6">5.2 Security Best Practices</h3>
              <ul className="list-disc pl-6 text-[#3A3448] space-y-2 mb-4">
                <li>Implement our recommended security policies and procedures</li>
                <li>Ensure employees complete required security awareness training</li>
                <li>Notify us immediately of any suspected security incidents</li>
                <li>Not disable or bypass security controls without authorization</li>
                <li>Maintain current and valid software licenses</li>
              </ul>

              <h3 className="text-xl font-semibold text-[#1A1228] mb-3 mt-6">5.3 Compliance Obligations</h3>
              <ul className="list-disc pl-6 text-[#3A3448] space-y-2">
                <li>Inform us of any applicable compliance requirements (HIPAA, PCI DSS, etc.)</li>
                <li>Execute Business Associate Agreements for HIPAA-covered entities</li>
                <li>Maintain cyber insurance as recommended</li>
                <li>Comply with applicable laws and regulations</li>
              </ul>
            </div>

            {/* Compliance & Regulations */}
            <div className="mb-12 border border-[var(--de-paper-hairline)] border-l-4 border-l-[#D3126A] bg-white p-6 rounded">
              <h2 className="text-2xl font-bold text-[#1A1228] mb-4">6. Compliance and Regulatory Support</h2>
              
              <h3 className="text-xl font-semibold text-[#1A1228] mb-3 mt-6">6.1 HIPAA Compliance</h3>
              <p className="text-[#3A3448] mb-4">
                For healthcare clients handling Protected Health Information (PHI):
              </p>
              <ul className="list-disc pl-6 text-[#3A3448] space-y-2 mb-4">
                <li>We act as a Business Associate under HIPAA regulations</li>
                <li>A Business Associate Agreement (BAA) must be executed before handling PHI</li>
                <li>We implement HIPAA-required administrative, physical, and technical safeguards</li>
                <li>Breach notification follows HIPAA Breach Notification Rule requirements</li>
                <li>We maintain documentation required for compliance audits</li>
              </ul>

              <h3 className="text-xl font-semibold text-[#1A1228] mb-3 mt-6">6.2 PCI DSS Compliance</h3>
              <p className="text-[#3A3448] mb-4">
                For clients who process, store, or transmit payment card data:
              </p>
              <ul className="list-disc pl-6 text-[#3A3448] space-y-2">
                <li>We assist with PCI DSS compliance requirements</li>
                <li>Quarterly vulnerability scans by approved scanning vendor (ASV)</li>
                <li>Network segmentation and cardholder data environment (CDE) protection</li>
                <li>Support for annual Self-Assessment Questionnaire (SAQ) completion</li>
                <li>We maintain our own PCI DSS compliance as a service provider</li>
              </ul>
            </div>

            {/* Payment Terms */}
            <div className="mb-12">
              <h2 className="text-2xl font-bold text-[#1A1228] mb-4 flex items-center gap-3">
                <DollarSign className="h-5 w-5 text-de-magenta-paper-ink" />
                7. Payment Terms
              </h2>

              <p className="text-[#3A3448] mb-4" data-testid="tou-payment-terms-notice">
                This Section 7 applies to new clients from {AGREEMENT_PUBLISH_DATE}. For existing clients, the
                earlier wording applies until 30 days after Digerati Experts gives written notice (Master Services
                Agreement Section 5.7). If you have signed a Master Services Agreement, Order Form, or Statement of
                Work, that agreement controls if it differs from these Terms. See the{" "}
                <a href={AGREEMENT_PATHS.msa} className="underline underline-offset-4">Master Services Agreement</a>,
                the <a href={AGREEMENT_PATHS.invoiceTerms} className="underline underline-offset-4">Invoice Terms</a>,
                and the <a href={`${AGREEMENT_PATHS.archive}#terms-of-use-section-7-prior`} className="underline underline-offset-4">earlier wording</a>.
              </p>

              <h3 className="text-xl font-semibold text-[#1A1228] mb-3 mt-6">7.1 Fees and Billing</h3>
              <ul className="list-disc pl-6 text-[#3A3448] space-y-2 mb-4">
                <li>Services are billed monthly in advance, unless your Order Form or invoice states otherwise.</li>
                <li>Pricing is based on per-user, per-site, or project-based fees as stated in your agreement.</li>
                <li>Invoices are due within 30 days of the invoice date, unless your Order Form states otherwise.</li>
                <li>Accepted payment methods are ACH, wire transfer, check, and credit card (a processing fee may apply).</li>
                <li>
                  Undisputed amounts not paid when due accrue a late charge of 1.5% per month, or the maximum
                  rate allowed by Arizona law if lower. The late charge is simple interest on the unpaid principal only,
                  with no compounding. It accrues daily from the due date until paid. Digerati Experts does not charge
                  a separate flat late fee.
                </li>
                <li>Other fees, such as reinstatement fees, are as stated in your Order Form.</li>
              </ul>

              <h3 className="text-xl font-semibold text-[#1A1228] mb-3 mt-6">7.2 Price Changes</h3>
              <ul className="list-disc pl-6 text-[#3A3448] space-y-2 mb-4">
                <li>Renewal rates may increase by up to 5% per year.</li>
                <li>
                  Digerati Experts states any renewal rate increase in the written renewal reminder it sends before the
                  non-renewal deadline in your agreement (MSA Section 6.2). An increase that is not stated in the
                  renewal reminder does not apply to the next renewal term.
                </li>
                <li>
                  Later versions of the Invoice Terms apply only to future invoices and only after Digerati Experts
                  gives at least 30 days' written notice (MSA Section 5.7).
                </li>
              </ul>

              <h3 className="text-xl font-semibold text-[#1A1228] mb-3 mt-6">7.3 Non-Payment</h3>
              <p className="text-[#3A3448] mb-4">
                If an undisputed amount is not paid when due, Digerati Experts may follow the staged process below.
                Days are counted from the invoice due date.
              </p>
              <div className="overflow-x-auto mb-4">
                <table className="w-full min-w-[30rem] border-collapse text-left text-sm text-[#3A3448]" data-testid="tou-nonpayment-stages">
                  <thead>
                    <tr>
                      <th className="border border-[var(--de-paper-hairline)] bg-black/5 p-2 font-semibold">Day</th>
                      <th className="border border-[var(--de-paper-hairline)] bg-black/5 p-2 font-semibold">Step</th>
                    </tr>
                  </thead>
                  <tbody>
                    {NON_PAYMENT_STAGES.map(([day, step]) => (
                      <tr key={day}>
                        <td className="border border-[var(--de-paper-hairline)] p-2 align-top whitespace-nowrap">{day}</td>
                        <td className="border border-[var(--de-paper-hairline)] p-2 align-top">{step}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <ul className="list-disc pl-6 text-[#3A3448] space-y-2">
                <li>Your recurring fees keep accruing during any suspension or after a shut-off, until the agreement ends.</li>
                <li>
                  To restore services, you pay the undisputed past-due amounts, accrued late charges, and the
                  reinstatement fee and, after a NOC/SOC shut-off, the re-verification fee, as stated in your Order Form.
                </li>
                <li>You keep your own data and access to your accounts at every stage.</li>
                <li>Amounts you dispute in good faith, and written payment arrangements, are handled as your agreement states.</li>
                <li>
                  You remain liable for fees owed under your agreement, including early-termination amounts where it
                  provides for them.
                </li>
                <li>The details are in MSA Section 5.6 and Table 5-1, which control if they differ from this summary.</li>
              </ul>            </div>

            {/* Term and Termination */}
            <div className="mb-12">
              <h2 className="text-2xl font-bold text-[#1A1228] mb-4">8. Term and Termination</h2>
              
              <h3 className="text-xl font-semibold text-[#1A1228] mb-3 mt-6">8.1 Contract Term</h3>
              <ul className="list-disc pl-6 text-[#3A3448] space-y-2 mb-4">
                <li>Initial term: Typically 1-3 years from effective date</li>
                <li>Automatic renewal: Month-to-month or annual unless 90 days' written notice provided</li>
                <li>Early termination fee may apply if terminated before initial term ends</li>
              </ul>

              <h3 className="text-xl font-semibold text-[#1A1228] mb-3 mt-6">8.2 Termination for Cause</h3>
              <ul className="list-disc pl-6 text-[#3A3448] space-y-2 mb-4">
                <li>Either party may terminate for material breach with 30 days to cure</li>
                <li>Immediate termination permitted for: bankruptcy, illegal activities, non-payment (after notice)</li>
                <li>We may terminate immediately if Client's actions compromise security of other clients</li>
              </ul>

              <h3 className="text-xl font-semibold text-[#1A1228] mb-3 mt-6">8.3 Effect of Termination</h3>
              <ul className="list-disc pl-6 text-[#3A3448] space-y-2">
                <li>All outstanding fees become immediately due</li>
                <li>We will provide data export and transition assistance (fees may apply)</li>
                <li>Client data returned or securely destroyed within 30 days per your instruction</li>
                <li>Security monitoring and incident response services cease</li>
                <li>Access to client portal and support systems removed</li>
              </ul>
            </div>

            {/* Warranties and Disclaimers */}
            <div className="mb-12 border border-[var(--de-paper-hairline)] border-l-4 border-l-[#D3126A] bg-white p-6 rounded">
              <h2 className="text-2xl font-bold text-[#1A1228] mb-4 flex items-center gap-3">
                <AlertTriangle className="h-5 w-5 text-amber-700" />
                9. Warranties and Disclaimers
              </h2>
              
              <h3 className="text-xl font-semibold text-[#1A1228] mb-3 mt-6">9.1 Our Warranties</h3>
              <p className="text-[#3A3448] mb-4">We warrant that:</p>
              <ul className="list-disc pl-6 text-[#3A3448] space-y-2 mb-4">
                <li>Services will be performed in a professional and workmanlike manner</li>
                <li>We will use commercially reasonable efforts to provide services as described</li>
                <li>We maintain appropriate certifications and insurance</li>
                <li>Our team members are qualified and trained</li>
              </ul>

              <h3 className="text-xl font-semibold text-[#1A1228] mb-3 mt-6">9.2 Disclaimer</h3>
              <p className="text-[#3A3448] mb-4">
                <strong className="text-[#1A1228]">EXCEPT AS EXPRESSLY STATED, SERVICES ARE PROVIDED "AS IS" WITHOUT WARRANTIES 
                OF ANY KIND, EXPRESS OR IMPLIED.</strong> We do not warrant that:
              </p>
              <ul className="list-disc pl-6 text-[#3A3448] space-y-2">
                <li>Services will be uninterrupted or error-free</li>
                <li>All security threats will be detected or prevented</li>
                <li>All vulnerabilities will be identified</li>
                <li>Your systems will be 100% secure</li>
                <li>Data loss will never occur</li>
              </ul>
              <p className="text-[#3A3448] mt-4">
                <strong className="text-[#1A1228]">No security solution can guarantee complete protection.</strong> Cybersecurity 
                requires ongoing vigilance, and new threats emerge constantly. Our services significantly 
                reduce risk but cannot eliminate it entirely.
              </p>
            </div>

            {/* Limitation of Liability */}
            <div className="mb-12">
              <h2 className="text-2xl font-bold text-[#1A1228] mb-4 flex items-center gap-3">
                <Scale className="h-5 w-5 text-de-magenta-paper-ink" />
                10. Limitation of Liability
              </h2>
              
              <h3 className="text-xl font-semibold text-[#1A1228] mb-3 mt-6">10.1 Liability Cap</h3>
              <p className="text-[#3A3448] mb-4">
                <strong className="text-[#1A1228]">IN NO EVENT SHALL DIGERATI EXPERTS' TOTAL LIABILITY EXCEED THE FEES PAID BY CLIENT 
                IN THE 12 MONTHS PRECEDING THE CLAIM, OR $100,000, WHICHEVER IS GREATER.</strong>
              </p>

              <h3 className="text-xl font-semibold text-[#1A1228] mb-3 mt-6">10.2 Excluded Damages</h3>
              <p className="text-[#3A3448] mb-4">
                <strong className="text-[#1A1228]">WE SHALL NOT BE LIABLE FOR:</strong>
              </p>
              <ul className="list-disc pl-6 text-[#3A3448] space-y-2 mb-4">
                <li>Indirect, incidental, special, consequential, or punitive damages</li>
                <li>Loss of profits, revenue, data, or business opportunities</li>
                <li>Cost of substitute services or equipment</li>
                <li>Damage caused by Client's failure to follow our recommendations</li>
                <li>Breaches resulting from Client's employees, contractors, or third parties</li>
                <li>Force majeure events beyond our reasonable control</li>
                <li>Damages exceeding the liability cap stated above</li>
              </ul>

              <h3 className="text-xl font-semibold text-[#1A1228] mb-3 mt-6">10.3 Exceptions to Limitations</h3>
              <p className="text-[#3A3448]">
                Limitations do not apply to: (a) our gross negligence or willful misconduct, 
                (b) violation of intellectual property rights, (c) breach of confidentiality, 
                (d) indemnification obligations, or (e) amounts not covered by insurance.
              </p>
            </div>

            {/* Indemnification */}
            <div className="mb-12">
              <h2 className="text-2xl font-bold text-[#1A1228] mb-4">11. Indemnification</h2>
              
              <h3 className="text-xl font-semibold text-[#1A1228] mb-3 mt-6">11.1 Client Indemnification</h3>
              <p className="text-[#3A3448] mb-4">
                Client agrees to indemnify and hold Digerati Experts harmless from claims arising from:
              </p>
              <ul className="list-disc pl-6 text-[#3A3448] space-y-2 mb-4">
                <li>Your violation of these Terms or applicable laws</li>
                <li>Your misuse of our services</li>
                <li>Unauthorized access to your systems by your employees or contractors</li>
                <li>Your failure to implement recommended security controls</li>
                <li>Content or data you provide or store</li>
              </ul>

              <h3 className="text-xl font-semibold text-[#1A1228] mb-3 mt-6">11.2 Our Indemnification</h3>
              <p className="text-[#3A3448]">
                We will indemnify you against third-party claims alleging that our services infringe 
                intellectual property rights, subject to notification and cooperation requirements.
              </p>
            </div>

            {/* Insurance */}
            <div className="mb-12">
              <h2 className="text-2xl font-bold text-[#1A1228] mb-4">12. Insurance Requirements</h2>
              <p className="text-[#3A3448] mb-4">Digerati Experts maintains the following insurance coverage:</p>
              <ul className="list-disc pl-6 text-[#3A3448] space-y-2 mb-4">
                <li><strong className="text-[#1A1228]">Cyber Liability Insurance:</strong> $2,000,000 per occurrence</li>
                <li><strong className="text-[#1A1228]">Professional Liability (E&O):</strong> $2,000,000 per occurrence</li>
                <li><strong className="text-[#1A1228]">General Liability:</strong> $1,000,000 per occurrence</li>
                <li><strong className="text-[#1A1228]">Workers' Compensation:</strong> As required by Arizona law</li>
              </ul>
              <p className="text-[#3A3448]">
                Certificates of insurance available upon request. We recommend clients maintain their 
                own cyber liability insurance.
              </p>
            </div>

            {/* Confidentiality */}
            <div className="mb-12">
              <h2 className="text-2xl font-bold text-[#1A1228] mb-4">13. Confidentiality</h2>
              <p className="text-[#3A3448] mb-4">
                Both parties agree to protect each other's confidential information, including:
              </p>
              <ul className="list-disc pl-6 text-[#3A3448] space-y-2 mb-4">
                <li>Trade secrets and proprietary information</li>
                <li>Business operations and strategies</li>
                <li>Financial information</li>
                <li>Customer data and system configurations</li>
                <li>Security vulnerabilities and incident details</li>
              </ul>
              <p className="text-[#3A3448]">
                Confidential information may be disclosed only to employees and contractors with a need 
                to know, and must be returned or destroyed upon termination.
              </p>
            </div>

            {/* Dispute Resolution */}
            <div className="mb-12">
              <h2 className="text-2xl font-bold text-[#1A1228] mb-4">14. Dispute Resolution</h2>
              
              <h3 className="text-xl font-semibold text-[#1A1228] mb-3 mt-6">14.1 Governing Law</h3>
              <p className="text-[#3A3448] mb-4">
                These Terms are governed by the laws of the State of Arizona, without regard to 
                conflict of law principles.
              </p>

              <h3 className="text-xl font-semibold text-[#1A1228] mb-3 mt-6">14.2 Dispute Process</h3>
              <ul className="list-disc pl-6 text-[#3A3448] space-y-2 mb-4">
                <li><strong className="text-[#1A1228]">Step 1:</strong> Good faith negotiation between principals</li>
                <li><strong className="text-[#1A1228]">Step 2:</strong> Mediation before a mutually agreed mediator</li>
                <li><strong className="text-[#1A1228]">Step 3:</strong> Binding arbitration under AAA Commercial Rules</li>
              </ul>

              <h3 className="text-xl font-semibold text-[#1A1228] mb-3 mt-6">14.3 Jurisdiction</h3>
              <p className="text-[#3A3448]">
                Any litigation shall be filed in Maricopa County, Arizona. Both parties consent to 
                personal jurisdiction in Arizona courts.
              </p>
            </div>

            <div className="mb-12">
              <h2 className="text-2xl font-bold text-[#1A1228] mb-4">Text Messaging</h2>
              <p className="text-[#3A3448]">
                If you opt in, Digerati Experts may send you text messages through the Digerati Experts Alerts program. The terms for that program, including how to opt out, are on our{" "}
                <a href="/legal/sms-terms" className="font-semibold text-de-magenta-paper-ink underline underline-offset-2">SMS Terms</a> page.
              </p>
            </div>

            {/* Contact Information */}
            <div className="mb-12 border border-[var(--de-paper-hairline)] bg-white border-l-4 border-l-[#D3126A] p-6 rounded">
              <h2 className="text-2xl font-bold text-[#1A1228] mb-4">15. Contact Information</h2>
              <p className="text-[#3A3448] mb-4">
                For questions about these Terms of Service, please contact:
              </p>
              
              <div className="border border-[var(--de-paper-hairline)] bg-white p-4 rounded-lg">
                <p className="text-[#1A1228] font-semibold mb-2">Digerati Experts - Legal Department</p>
                <p className="text-[#3A3448]"><strong className="text-[#1A1228]">Email:</strong> {COMPANY.legalEmail}</p>
                {hasPublicPhone() && <p className="text-[#3A3448]"><strong className="text-[#1A1228]">Phone:</strong> {PRIMARY_PHONE.display}</p>}
                <p className="text-[#3A3448]"><strong className="text-[#1A1228]">Address:</strong> {formatAddressOneLine()}</p>
              </div>
            </div>

            {/* Effective Date */}
            <div className="mt-12 pt-8 border-t border-[var(--de-paper-hairline)]">
              <p className="text-[#4A4458] text-sm">
                These Terms of Service are effective as of {lastUpdated}.
              </p>
              <p className="text-[#4A4458] text-sm mt-2">
                © {new Date().getFullYear()} Digerati Experts. All rights reserved.
              </p>
            </div>
    </LegalDocumentLayout>
  );
}
