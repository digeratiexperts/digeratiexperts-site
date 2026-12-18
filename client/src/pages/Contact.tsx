import { Container } from "@/components/site/chapters";
import { MegaMenu } from "@/components/MegaMenu";
import { DigeratiContactSection } from "@/pages/sections/DigeratiContactSection";
import { DigeratiEnhancedFooterSection } from "@/pages/sections/DigeratiEnhancedFooterSection";
import { useSEO } from "@/hooks/useSEO";
import { PRIMARY_PHONE, hasPublicPhone } from "@/data/companyContact";
import { EmailDomainNotice } from "@/components/EmailDomainNotice";

export default function Contact() {
  useSEO({
    title: "Contact",
    description:
      `Contact Digerati Experts in Chandler, Arizona. ${hasPublicPhone() ? `Call ${PRIMARY_PHONE.display} or send` : "Send"} a message for a Cyber Risk Assessment.`,
    canonical: "/contact",
  });

  return (
    <div className="min-h-screen bg-[#050312]">
      <MegaMenu />
      <main id="main-content" tabIndex={-1} className="de-nav-clear action-contact">
        <nav aria-label="Contact options" className="action-contact-routing">
          <Container>
            <button type="button" onClick={() => {
              const field = document.querySelector<HTMLInputElement>('[data-testid="input-contact-name"]');
              field?.focus({ preventScroll: true });
              field?.scrollIntoView({ block: "center" });
            }}>Send a message</button>
            <a href="/support/submit-ticket">Open a support ticket</a>
            <a href="/support/remote-support">Join a remote session</a>
          </Container>
        </nav>
        <DigeratiContactSection headingAs="h1" quiet />
        <div className="mx-auto max-w-3xl px-5 pb-16 sm:px-6 md:pb-20">
          <EmailDomainNotice />
        </div>
      </main>
      <DigeratiEnhancedFooterSection />
    </div>
  );
}
