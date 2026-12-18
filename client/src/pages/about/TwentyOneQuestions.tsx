import { useState } from "react";
import { Check, ChevronDown, Printer } from "lucide-react";
import { PageTemplate } from "@/components/PageTemplate";
import { Chapter, Container, ClosingCta } from "@/components/site/chapters";
import { useSEO } from "@/hooks/useSEO";
import { CTA } from "@/lib/ctaCopy";
import { COMPANY, PRIMARY_PHONE, phoneAction, hasPublicPhone } from "@/data/companyContact";

const questions = [
  "Do they answer calls live and provide multiple ways to reach support with clear escalation?",
  "Do they publish written response targets and resolution priorities for critical vs routine issues?",
  "Do they communicate in plain English and tie tech to business outcomes?",
  "Do they run regular Cyber Risk Assessments with a prioritized roadmap?",
  "Do they provide vCIO-style reviews with recurring reports and Technology Business Reviews?",
  "Do they deliver transparent invoices and clearly define what is included vs out-of-scope?",
  "Do they carry insurance that protects YOU (E&O, liability, workers comp) with proof?",
  "Do they guarantee projects with clear scope, timeline, exclusions, and risks in a formal SOW?",
  "Do they provide true 24/7 monitoring of endpoints, servers, and network?",
  "Do they offer a modern managed security stack (EDR + SOC + email security + user training)?",
  "Do they deliver complete, updated IT documentation (assets, network, IAM, vendor records)?",
  "Do they have depth across disciplines so you're not dependent on one person?",
  "Do they manage Identity & Access (MFA, SSO, provisioning) as a core service?",
  "Do they enforce Zero Trust basics (device health, least privilege, conditional access)?",
  "Do they protect users where work happens: browser security, phishing resistance, data-loss controls?",
  "Do they monitor BOTH local and cloud backups and perform scheduled test restores?",
  "Do they maintain an incident response and disaster recovery playbook tailored to you?",
  "Is their help desk local/US-based — and will you know who's working your tickets?",
  "Do they manage your modern workplace (MDM, SaaS, Microsoft/Google, Teams) cohesively?",
  "Do they understand SMB compliance and offer defined modules (HIPAA, FTC, GDPR, cyber insurance)?",
  "Are they experienced with your line-of-business apps and own vendor coordination end-to-end?"
];

const labels = ["Company A", "Company B", "Company C"];

export default function TwentyOneQuestions() {
  useSEO({
    title: "21 Questions Before Hiring an IT Company",
    description:
      "21 questions Arizona businesses should ask before hiring an IT support company. Use this comparison chart to evaluate MSPs.",
    canonical: "/about/21-questions",
  });

  const [names, setNames] = useState(labels.map(() => ""));
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [confirmReset, setConfirmReset] = useState(false);
  const reviewed = questions.filter((_, row) => labels.some((_, col) => !!answers[`${row}-${col}`])).length;
  const provider = (col: number) => names[col].trim() || labels[col];

  return (
    <PageTemplate
      layout="chapters"
      eyebrow="Provider comparison worksheet"
      title="21 questions to ask an IT provider"
      subtitle="Compare up to three providers with Digerati Experts. Record what each company confirms and flag anything you still need in writing."
      breadcrumbs={[{ label: "About" }, { label: "21 Questions" }]}
      actions={
        <>
          <button type="button" className="de-print-sheet" onClick={() => window.print()}>
            <Printer size={19} aria-hidden />Print comparison
          </button>
          <a href="#provider-checklist" className="de-sheet-jump">Start comparing</a>
        </>
      }
    >
      <Chapter tone="paper" seam={false} id="provider-checklist" className="de-provider-sheet">
        <Container>
          <div className="de-sheet-tools">
            <div>
              <h2>Who are you comparing?</h2>
              <p>Entries stay on this page. Print a copy before leaving.</p>
            </div>
            <div>
              <output>{reviewed} of {questions.length} questions reviewed</output>
              {confirmReset ? (
                <>
                  <button type="button" onClick={() => {
                    setNames(labels.map(() => ""));
                    setAnswers({});
                    setConfirmReset(false);
                  }}>Clear all entries</button>
                  <button type="button" onClick={() => setConfirmReset(false)}>Cancel</button>
                </>
              ) : (
                <button type="button" disabled={!reviewed && !names.some(Boolean)} onClick={() => setConfirmReset(true)}>Reset</button>
              )}
            </div>
          </div>
          <div className="de-provider-names">
            {labels.map((name, col) => (
              <label key={name}>
                {name}
                <input type="text" autoComplete="off" value={names[col]} placeholder="Provider name" maxLength={38}
                  onChange={({ target }) => setNames((current) => current.map((value, i) => i === col ? target.value : value))} />
              </label>
            ))}
          </div>
          <table data-testid="comparison-table" aria-label="21 questions comparison table">
            <thead>
              <tr>
                <th scope="col">Question</th>
                {labels.map((label, col) => <th key={label} scope="col">{provider(col)}</th>)}
                <th scope="col">Digerati Experts</th>
              </tr>
            </thead>
            <tbody>
              {questions.map((question, index) => (
                <tr key={question}>
                  <th scope="row" data-testid={`question-${index}`}>
                    <span>{String(index + 1).padStart(2, "0")}</span>
                    {question}
                  </th>
                  {labels.map((label, col) => {
                    const key = `${index}-${col}`;
                    const answer = answers[key] ?? "";
                    return (
                      <td key={label}>
                        <span className="de-mobile-provider">{provider(col)}</span>
                        <div className="de-answer">
                          <select value={answer} aria-label={`${provider(col)}, question ${index + 1}`}
                            onChange={({ target }) => setAnswers((current) => ({ ...current, [key]: target.value }))}>
                            <option value="">—</option>
                            <option>Yes</option>
                            <option>No</option>
                            <option>Verify</option>
                          </select>
                          <ChevronDown size={16} aria-hidden />
                          <span className="de-print-answer">{answer}</span>
                        </div>
                      </td>
                    );
                  })}
                  <td>
                    <span className="de-mobile-provider">Digerati Experts</span>
                    {index === 17 ? (
                      <span data-testid="special-note">Chandler-based &amp; US only</span>
                    ) : (
                      <span><Check className="mx-auto" strokeWidth={3} aria-hidden data-testid={`check-${index}`} /><span className="sr-only">Yes</span></span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <button type="button" className="de-print-sheet" onClick={() => window.print()}>
            <Printer size={19} aria-hidden />Print comparison
          </button>
        </Container>
      </Chapter>

      <div data-testid="heading-cta">
        <ClosingCta
          tone="well"
          title="Ready to experience the Digerati Experts difference?"
          lede={
            <>
              Call now for your FREE 30-Day Risk-Free Pilot.
              <br />
              Serving Phoenix, Scottsdale, Tempe, Chandler, Mesa &amp; Surrounding Areas
            </>
          }
          primary={{ label: CTA.primary, href: "/book", testId: "button-schedule" }}
          secondary={phoneAction(PRIMARY_PHONE.display, "link-phone")}
        />
      </div>

      <Chapter tone="well" compact>
        <Container>
          <div className="text-center">
            <p className="font-semibold text-white">
              DIGERATI EXPERTS | {hasPublicPhone() && <>{PRIMARY_PHONE.display} | </>}{COMPANY.email}
            </p>
            <p className="mt-1 text-sm text-white/60">
              Serving Phoenix Metro Area | Chandler, Arizona | www.digeratiexperts.com
            </p>
          </div>
        </Container>
      </Chapter>
    </PageTemplate>
  );
}
