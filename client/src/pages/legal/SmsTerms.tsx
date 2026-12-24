import { LegalDocumentLayout } from "@/components/LegalDocumentLayout";
import { MessageSquare } from "lucide-react";
import { PRIMARY_PHONE } from "@/data/companyContact";

const h2 = "text-2xl font-bold text-[#1A1228] mb-4";
const p = "text-[#3A3448] mb-4";
const link = "font-semibold text-de-magenta-paper-ink underline underline-offset-2";

export default function SmsTerms() {
  return (
    <LegalDocumentLayout
      title="SMS Terms"
      subtitle="Digerati Experts Alerts"
      description="Terms for the Digerati Experts Alerts text messaging program: what we send, how to opt in, message frequency, and how to get help or opt out."
      canonical="/legal/sms-terms"
      icon={<MessageSquare className="h-5 w-5" />}
    >
      <div className="mb-10">
        <h2 className={h2}>1. Program Name</h2>
        <p className={p}>
          The program is called <strong>Digerati Experts Alerts</strong>. It is operated by Digerati Experts, Chandler, Arizona.
        </p>
      </div>

      <div className="mb-10">
        <h2 className={h2}>2. What We Send</h2>
        <p className={p}>If you opt in, Digerati Experts may text you about:</p>
        <ul className="list-disc pl-6 text-[#3A3448] mb-4 space-y-1">
          <li>Quote follow-ups</li>
          <li>Appointment reminders</li>
          <li>Account updates</li>
          <li>Support ticket updates</li>
          <li>Service alerts</li>
        </ul>
      </div>

      <div className="mb-10">
        <h2 className={h2}>3. How You Opt In</h2>
        <p className={p}>
          You can opt in by checking the optional SMS consent box on a Digerati Experts web form that asks for your phone number, or by texting <strong>START</strong> to {PRIMARY_PHONE.display}. The consent box is never required to submit a form or to buy anything. Consent is not a condition of purchase.
        </p>
      </div>

      <div className="mb-10">
        <h2 className={h2}>4. Message Frequency and Rates</h2>
        <p className={p}>Message frequency varies. Msg &amp; data rates may apply.</p>
      </div>

      <div className="mb-10">
        <h2 className={h2}>5. How to Opt Out or Get Help</h2>
        <p className={p}>
          Reply <strong>STOP</strong> to cancel at any time. Reply <strong>HELP</strong> for help. You can also call {PRIMARY_PHONE.display} or use our{" "}
          <a href="/contact" className={link}>contact page</a>.
        </p>
      </div>

      <div className="mb-10">
        <h2 className={h2}>6. Carriers</h2>
        <p className={p}>Carriers are not liable for delayed or undelivered messages.</p>
      </div>

      <div className="mb-10">
        <h2 className={h2}>7. Privacy</h2>
        <p className={p}>
          No mobile information will be shared with third parties or affiliates for marketing or promotional purposes. Text messaging originator opt-in data and consent will not be shared with any third parties, except service providers who help us deliver messages. See our{" "}
          <a href="/legal/privacy-policy" className={link}>Privacy Policy</a>.
        </p>
      </div>

      <div className="mb-10">
        <h2 className={h2}>8. Contact</h2>
        <p className={p}>
          Digerati Experts, Chandler, Arizona. Phone: {PRIMARY_PHONE.display}.{" "}
          <a href="/contact" className={link}>Contact Digerati Experts</a>.
        </p>
      </div>
    </LegalDocumentLayout>
  );
}
