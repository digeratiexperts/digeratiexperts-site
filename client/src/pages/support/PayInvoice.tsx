import { useEffect, useState } from "react";
import { PageTemplate } from "@/components/PageTemplate";
import { CreditCard, Lock, Download, Zap, Shield } from "lucide-react";
import { useSEO } from "@/hooks/useSEO";
import { phoneAction } from "@/data/companyContact";
import { COMPANY } from "@/data/companyContact";
import { loadCardCheckoutAvailable } from "@/lib/invoicePaymentAvailability";
import {
  Chapter,
  Container,
  ClosingCta,
  FactStrip,
  HeroActions,
} from "@/components/site/chapters";

const PORTAL_LOGIN = "https://portal.digeratiexperts.com/portal/login";
const PORTAL_INVOICES = "https://portal.digeratiexperts.com/portal/invoices";

export default function PayInvoice() {
  const [cardCheckout, setCardCheckout] = useState(false);

  useEffect(() => {
    let cancelled = false;
    loadCardCheckoutAvailable().then((available) => {
      if (!cancelled) setCardCheckout(available);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useSEO({
    title: "Pay Invoice | Digerati Experts",
    description: cardCheckout
      ? "View Digerati Experts invoices in the Client Portal. Card checkout is available after you sign in. This page does not process payments."
      : "View Digerati Experts invoices in the Client Portal. Card checkout is not connected on the site yet. This page does not process payments.",
    canonical: "/support/pay-invoice",
  });

  const methods = [
    {
      icon: CreditCard,
      title: "Credit/Debit Card",
      features: cardCheckout
        ? ["Visa, MasterCard, Amex", "Processed in the Client Portal", "Secure payment gateway"]
        : [
            "Not connected in the Client Portal yet",
            "This page does not charge a card",
            `Email ${COMPANY.billingEmail} with the invoice number`,
          ],
    },
    {
      icon: Lock,
      title: "Bank transfer",
      features: [
        "ACH, wire, and check are arranged with billing",
        "Not collected on this page",
        "Ask support for the instructions on your invoice",
      ],
    },
  ];

  const features = [
    { icon: Download, title: "Download Invoices", desc: "View and download all invoices and receipts in the portal" },
    { icon: Zap, title: "No Auto-Pay yet", desc: "Invoice payments in the Client Portal are one-time. Automatic Auto-Pay setup is not available yet." },
    { icon: Shield, title: "Secure Payments", desc: cardCheckout ? "Encrypted checkout through the Client Portal" : "Invoices stay in the Client Portal. Card checkout is not connected yet" },
    { icon: CreditCard, title: "Payment History", desc: "Complete transaction records in your account" },
  ];

  return (
    <PageTemplate
      layout="chapters"
      eyebrow="Support · Billing"
      title="Pay Your Invoice"
      subtitle={cardCheckout
        ? "Sign in to review open invoices and pay by card in the Client Portal."
        : "Sign in to review open invoices. Contact billing for payment instructions."}
      breadcrumbs={[{ label: "Support", href: "/about/support" }, { label: "Pay Invoice" }]}
      actions={
        <div className="flex flex-col gap-3 sm:flex-row">
          <HeroActions
            primary={{ label: "Sign in to Client Portal", href: PORTAL_LOGIN, testId: "button-portal-login-pay" }}
            secondary={{ label: "Go to Invoices", href: PORTAL_INVOICES, testId: "button-portal-invoices" }}
          />
        </div>
      }
      heroAsideOnMobile
      heroAside={
        <section className="action-billing">
          <h2>Payment options</h2>
          <dl>
            {methods.map(({ title, features, icon: Icon }) => (
              <div key={title}>
                <dt><Icon aria-hidden="true" size={20}/>{title}</dt>
                <dd><ul>{features.map(feature => <li key={feature}>{feature}</li>)}</ul></dd>
              </div>
            ))}
          </dl>
          <a href={`mailto:${COMPANY.billingEmail}`}>Email billing</a>
          <p>Include your invoice number. Leave out card and bank details.</p>
        </section>
      }
    >
      <Chapter tone="paper" seam={false} pattern="none">
        <Container className="action-ledger">
          <section>
            <h2>Pay invoices in the Client Portal</h2>
            <p>This page does not process payments. Sign in to the Client Portal to view open invoices.
              {cardCheckout
                ? " Card checkout is available after you sign in."
                : " Card checkout is not connected yet. Contact billing for payment instructions."}
            </p>
            <a href={PORTAL_LOGIN}>portal.digeratiexperts.com/portal/login</a>
          </section>
          <dl>
            {features.map(({ icon: Icon, title, desc }) => (
              <div key={title}><dt><Icon aria-hidden="true" size={18} />{title}</dt><dd>{desc}</dd></div>
            ))}
          </dl>
        </Container>
      </Chapter>

      <FactStrip
        label="Payment security"
        facts={[
          { title: "Encrypted checkout", text: "TLS in transit" },
          { title: "Security questionnaires", text: "Available on request" },
          { title: "Framework alignment", text: "HIPAA · SOC 2 · insurance" },
        ]}
      />

      <ClosingCta
        tone="surface"
        eyebrow="Billing help"
        title="Having Trouble?"
        lede="Our MSP billing support team is ready to help with any payment questions or issues."
        showPhone={false}
        primary={{ label: "Contact Support", href: "/support/submit-ticket", testId: "button-support-payment" }}
        secondary={phoneAction("Call Us", "button-call-payment")}
      />
    </PageTemplate>
  );
}
