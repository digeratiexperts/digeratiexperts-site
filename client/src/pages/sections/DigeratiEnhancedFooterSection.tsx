import { ChevronDown, Linkedin, Instagram, CheckCircle, Send, Loader2 } from "lucide-react";
import { useState } from "react";
import { Link } from "wouter";
import { useToast } from "@/hooks/use-toast";
import { COMPANY, COMPANY_SOCIAL, PRIMARY_PHONE, hasPublicPhone } from "@/data/companyContact";
import { CTA } from "@/lib/ctaCopy";
import { BookingLink } from "@/components/BookingButton";
import "./DirectoryFooter.css";
import { DE_LOGO_REVERSE } from '@/lib/brandAssets';

const FooterLink = ({ href, children, testId }: { href: string; children: React.ReactNode; testId: string }) => {
  const isExternal = /^https?:\/\//i.test(href);
  return (
    <a
      href={href}
      {...(isExternal ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      className="-my-1 inline-block py-1 text-base text-white/75 underline decoration-transparent underline-offset-4 transition-colors hover:text-white hover:decoration-[#D3126A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D3126A] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--de-bg)]"
      data-testid={testId}
    >
      {children}
    </a>
  );
};

const clientLinks = [
  { name: "Client Portal", href: "https://portal.digeratiexperts.com/portal/login" },
  { name: "Submit Ticket", href: "/support/submit-ticket" },
  { name: "Remote Support", href: "/support/remote-support" },
  { name: "Pay Invoice", href: "/support/pay-invoice" },
];

const serviceLinks = [
  { name: "Plans & pricing", href: "/pricing" },
  { name: "Managed IT", href: "/solutions/managed-it-support" },
  { name: "Cybersecurity", href: "/solutions/security-operations" },
  { name: "Compliance & Risk", href: "/solutions/compliance-reports" },
  { name: "Backup & DR", href: "/solutions/backup-disaster-recovery" },
];

const resourceLinks = [
  { name: "Industry guides", href: "/industries" },
  { name: "DE Journal", href: "/resources/blog" },
  { name: "Cyber Facts", href: "/resources/cyber-facts" },
  { name: "Knowledge Base", href: "/support/knowledge-base" },
  { name: "Contact", href: "/contact" },
];

const trustLegalLinks = [
  { name: "Trust Center", href: "/trust/trust-center" },
  { name: "Client Bill of Rights", href: "/about/client-bill-of-rights" },
  { name: "Vulnerability Disclosure", href: "/trust/vulnerability-disclosure" },
  { name: "Privacy", href: "/legal/privacy-policy" },
  { name: "Terms", href: "/legal/terms-of-use" },
  { name: "SMS Terms", href: "/legal/sms-terms" },
  { name: "Chain of Custody", href: "/legal/chain-of-custody" },
  { name: "MSA", href: "/legal/msa" },
  { name: "SLA", href: "/legal/sla" },
];

const footerColumns = [
  { title: "Client", links: clientLinks, testIdPrefix: "footer-client" },
  { title: "Services", links: serviceLinks, testIdPrefix: "footer-service" },
  { title: "Resources", links: resourceLinks, testIdPrefix: "footer-resource" },
  { title: "Trust & Legal", links: trustLegalLinks, testIdPrefix: "footer-trust-legal" },
];

/**
 * The public Store (Door 2) passes variant="store": the assessment CTA gives way
 * to a way back to the buyer's draft, and the page's own primary stays the one
 * magenta action on screen (docs/STORE-EXPERIENCE-SOURCE-OF-TRUTH.md §16.2).
 * The workspace path is written out so the entry chunk never imports Store code.
 */
const STORE_WORKSPACE_PATH = "/store/solution";

/**
 * Door 2 pages never print the word "SLA" in visible text (§12(a), grep-gated
 * by §14.21). Only the store variant hides it; the default footer keeps it.
 */
const STORE_HIDDEN_LEGAL = new Set(["SLA"]);

export const DigeratiEnhancedFooterSection = ({
  variant = "default",
  storeBack = { label: "Back to Your Solution", href: STORE_WORKSPACE_PATH },
}: {
  variant?: "default" | "store";
  /** The store variant's link; the confirmation points at the Store because its draft was just sent. */
  storeBack?: { label: string; href: string };
} = {}): JSX.Element => {
  const currentYear = new Date().getFullYear();
  const { toast } = useToast();
  const [openColumn, setOpenColumn] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleNewsletterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;

    setIsSubmitting(true);
    try {
      const response = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.error || "Failed to subscribe");
      }
      toast({
        title: "Successfully Subscribed!",
        description: "You'll receive our security updates and expert insights.",
        variant: "default",
      });
      setEmail("");
      setIsSubscribed(true);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to subscribe. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const socialLinks = [
    { ...COMPANY_SOCIAL.linkedin, icon: Linkedin, testId: "footer-linkedin" },
    { ...COMPANY_SOCIAL.instagram, icon: Instagram, testId: "footer-instagram" },
  ];

  return (
    <footer className="de-directory-footer de-dark-well relative border-t border-[var(--de-hairline)]">
      <div className="relative z-10 mx-auto w-full max-w-[var(--de-canvas)] px-5 pt-12 sm:px-8 lg:px-10 lg:pt-16 xl:px-12">
        <div className="de-footer-top">
          <div className="de-footer-brand">
            <img
              src={DE_LOGO_REVERSE}
              alt="Digerati Experts Logo"
              width={2048} height={776}
              className="mb-4 h-12 w-auto"
              data-testid="logo-footer"
            />
            <p className="mt-1 text-base text-white/75">
              Managed IT and cybersecurity
            </p>
            <p className="mt-1 text-base text-white/75">
              <a
                href="/locations/chandler-az"
                className="transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D3126A] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--de-bg)]"
                data-testid="footer-brand-chandler"
              >
                Chandler, Arizona
              </a>
            </p>
            {/* Phone and email on every page's footer (Joe, 2026-10-14), read from the one
                NAP source so a number change never misses the footer. City only, no street (PR 532). */}
            <address className="mt-3 space-y-2 not-italic">
              {hasPublicPhone() && (
                <p>
                  <FooterLink href={PRIMARY_PHONE.telHref} testId="footer-phone">
                    <span className="sr-only">Call </span>
                    {PRIMARY_PHONE.display}
                  </FooterLink>
                </p>
              )}
              <p>
                <FooterLink href={`mailto:${COMPANY.email}`} testId="footer-email">
                  <span className="sr-only">Email </span>
                  {COMPANY.email}
                </FooterLink>
              </p>
            </address>

            {variant === "store" ? (
              <Link
                href={storeBack.href}
                className="mt-5 inline-flex min-h-11 items-center justify-center rounded-lg border border-white/25 px-5 text-base font-semibold text-white transition-colors hover:border-white/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ec4899] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--de-bg)]"
                data-testid="footer-back-to-solution"
              >
                {storeBack.label}
              </Link>
            ) : (
              <BookingLink
                source="footer"
                className="mt-5 inline-flex min-h-11 items-center justify-center rounded-lg bg-[#D3126A] px-5 text-base font-semibold text-white transition-colors hover:bg-[#e01874] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D3126A] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--de-bg)]"
                data-testid="footer-cta-assessment"
              >
                {CTA.primary}
              </BookingLink>
            )}

          </div>

          <nav className="de-footer-nav" aria-label="Footer">
            {footerColumns.map((column) => (
              <div key={column.title} className="de-footer-group">
                <h3>
                  <span>{column.title}</span>
                  <button type="button" aria-expanded={openColumn === column.title}
                    aria-controls={column.testIdPrefix + "-links"}
                    onClick={() => setOpenColumn(v => v === column.title ? null : column.title)}>
                    {column.title} <ChevronDown size={18} aria-hidden="true" />
                  </button>
                </h3>
                <ul id={column.testIdPrefix + "-links"}>
                  {(variant === "store" ? column.links.filter((item) => !STORE_HIDDEN_LEGAL.has(item.name)) : column.links).map((item, index) => (
                    <li key={item.name}>
                      <FooterLink href={item.href} testId={`${column.testIdPrefix}-${index}`}>
                        {item.name}
                      </FooterLink>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>

        <div className="de-footer-bar">
            <div id="newsletter" className="de-footer-news scroll-mt-36">
              <h4 className="text-base font-semibold text-white">
                Security updates
              </h4>
              <p className="mb-3 text-base text-white/75">
                Get email tips on protecting your business.
              </p>
              {isSubscribed ? (
                <div className="flex items-center gap-2 text-white">
                  <CheckCircle className="h-5 w-5" aria-hidden="true" />
                  <span className="text-base">Thank you for subscribing!</span>
                </div>
              ) : (
                <form onSubmit={handleNewsletterSubmit} className="flex flex-col gap-3 sm:flex-row">
                  <label htmlFor="footer-newsletter-email" className="sr-only">
                    Email address
                  </label>
                  <input
                    id="footer-newsletter-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Your email address"
                    required
                    disabled={isSubmitting}
                    className="h-11 min-h-11 min-w-0 rounded-lg border border-de-hairline bg-de-raised px-4 sm:flex-1 text-base text-white placeholder:text-white/65 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D3126A]"
                    data-testid="footer-newsletter-input"
                  />
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-white px-5 text-base font-semibold text-[#1A1228] transition-colors hover:bg-white/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D3126A] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--de-bg)] disabled:opacity-60"
                    data-testid="footer-newsletter-submit"
                  >
                    {isSubmitting ? (
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <Send className="h-4 w-4" aria-hidden="true" />
                    )}
                    <span>Subscribe</span>
                  </button>
                </form>
              )}
            </div>

            <div className="de-footer-social flex items-center gap-2">
              {socialLinks.map((social) => (
                <a
                  key={social.name}
                  href={social.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-de-hairline text-white/75 transition-colors hover:border-white/25 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D3126A] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--de-bg)]"
                  aria-label={social.name}
                  data-testid={social.testId}
                >
                  <social.icon className="h-4 w-4" aria-hidden="true" />
                </a>
              ))}
            </div>
        </div>

        <div className="de-footer-meta">
          <p className="text-base text-white/70">
            <span>© {currentYear} {COMPANY.legalName}</span>
            <span aria-hidden="true"> · </span>
            <a
              href="/locations/chandler-az"
              className="transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D3126A] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--de-bg)]"
              data-testid="footer-bottom-chandler"
            >
              Chandler, Arizona
            </a>
            <span aria-hidden="true"> · </span>
            <a
              href="/trust/accessibility"
              className="transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D3126A] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--de-bg)]"
              data-testid="footer-bottom-accessibility"
            >
              Accessibility
            </a>
            <span aria-hidden="true"> · </span>
            <a
              href="/trust/trust-center"
              className="transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D3126A] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--de-bg)]"
              data-testid="footer-bottom-security"
            >
              Security
            </a>
            <span aria-hidden="true"> · </span>
            <button
              type="button"
              className="transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D3126A] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--de-bg)]"
              data-testid="footer-cookie-preferences"
              onClick={() => window.dispatchEvent(new CustomEvent("de-open-cookie-preferences"))}
            >
              Cookie preferences
            </button>
          </p>
        </div>
      </div>
    </footer>
  );
};
