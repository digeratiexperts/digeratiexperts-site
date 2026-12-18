import { useRef } from "react";
import { ArrowUpRight, Expand, X, Headphones, KeyRound, Laptop, Mail, ShieldAlert, Wifi } from "lucide-react";
import { PageTemplate } from "@/components/PageTemplate";
import {
  Chapter,
  ChapterHeader,
  ClosingCta,
  Container,
  FaqChapter,
  HeroActions,
  buttonPrimary,
  textLinkClass,
} from "@/components/site/chapters";
import { useSEO } from "@/hooks/useSEO";
import { PRIMARY_PHONE, phoneAction, hasPublicPhone } from "@/data/companyContact";
import { openMspAdvisor } from "@/lib/openMspAdvisor";
import { PORTAL_TICKETS } from "@/lib/portalUrls";
import { PhoneLink } from "@/components/PhoneLink";
import { pricing } from "@/data/pricing";

/**
 * Help Desk: paid support for businesses without a ProActive plan, and for work a
 * plan doesn't cover (MSP website research, 2026-11-11: /help-desk was a 404 and the
 * non-managed lane had no page). No price is published here because none exists in
 * the canonical pricing data yet; the page says so plainly and routes to a request.
 * Response-time promises live in agreements (about/Support.tsx), so none are made here.
 */

const STEPS = [
  {
    title: "Tell us what's wrong",
    text: "Open a ticket, or call. A two-line description is enough to start.",
    meta: "Ticket or phone",
  },
  {
    title: "Join a secure session",
    text: "We send a session link. You approve the connection, and you can end it at any time.",
    meta: "Remote session",
  },
  {
    title: "Review the work",
    text: "Review the changes with your technician and test the task that was giving you trouble.",
    meta: "Documented",
  },
];

const HELP_WITH = [
  { icon: KeyRound, title: "Accounts, passwords and MFA", text: "Lockouts, resets, and a new phone for your authenticator." },
  { icon: Mail, title: "Email and Microsoft 365", text: "Mail flow, mailboxes, shared calendars, and licenses." },
  { icon: Laptop, title: "Computers and printers", text: "Slow computers, failed updates, software installs and printers that stop responding." },
  { icon: Wifi, title: "Wi-Fi and connectivity", text: "Dropped connections, Wi-Fi issues, and trouble reaching the office network." },
  { icon: ShieldAlert, title: "Something looks off", text: "A suspicious email, a strange login alert, or a pop-up you didn't expect." },
  { icon: Headphones, title: "How do I…?", text: "Quick answers so your team gets back to work." },
];

const FAQS = [
  {
    question: "Is Help Desk the same as a ProActive plan?",
    answer:
      "No. A ProActive plan is managed IT: day-to-day support, security, and planning under a service agreement. Help Desk is paid, on-request support for businesses without a plan and for work a plan doesn't cover.",
  },
  {
    question: "What does Help Desk cost?",
    answer:
      "We confirm the rate and the expected scope with you before any work starts. Ask for current Help Desk rates when you open your ticket or call.",
  },
  {
    question: "Do you work on Macs as well as Windows?",
    answer: "Yes. Remote sessions run on Windows and macOS.",
  },
  {
    question: "We keep calling. Is there a better option?",
    answer: `Usually, yes. If you need help every month, a ProActive plan covers day-to-day support at a published per-user price (ProActive IT starts at $${pricing.it.user} per user per month), with security built in.`,
  },
  {
    question: "Can you work alongside our own IT person?",
    answer:
      "Yes. For one-off help, use Help Desk. For an ongoing split of duties, Co-Managed IT puts who owns what in writing.",
  },
];

const deskImage = "/images/evidence/de-desk-shell.webp";
const deskCaption = "DE Desk · Real, details removed";
const deskAlt = "DE Desk support panel with a separate incident route and choices for account, email, device and network problems.";

function DeskPreview() {
  const zoom = useRef<HTMLDialogElement>(null);
  return (
    <figure className="mx-auto w-full max-w-[20rem]" data-classification="SANITIZED_REAL" data-testid="desk-product-preview">
      <figcaption className="mb-3 text-sm font-semibold text-white">{deskCaption}</figcaption>
      <button
        type="button"
        aria-haspopup="dialog"
        className="group block w-full rounded-2xl text-left text-white"
        onClick={() => zoom.current?.showModal()}
        data-testid="enlarge-desk-preview"
      >
        <img
          src={deskImage} alt={deskAlt} width={880} height={1520} loading="lazy" decoding="async"
          className="block h-auto w-full rounded-2xl"
        />
        <span className="mt-1 flex min-h-11 items-center gap-2 text-sm font-semibold text-[#ffa2c9] group-hover:underline">
          <Expand size={16} aria-hidden="true" /> Enlarge screenshot
        </span>
      </button>
      <p className="text-sm leading-relaxed text-white/75">
        Contact details removed. Availability shown is from the time of capture.
      </p>
      <dialog
        ref={zoom}
        aria-labelledby="desk-preview-caption"
        data-classification="SANITIZED_REAL"
        className="fixed inset-0 m-auto max-h-[92dvh] w-[min(94vw,39rem)] max-w-none overflow-auto rounded-2xl bg-[#171721] text-white backdrop:bg-black/80"
      >
        <div className="sticky top-0 flex items-center justify-between gap-3 bg-[#171721] px-4 py-2">
          <p id="desk-preview-caption" className="text-sm font-semibold">{deskCaption}</p>
          <button type="button" aria-label="Close screenshot" className="grid h-11 w-11 shrink-0 place-items-center rounded-lg hover:bg-white/10"
            onClick={() => zoom.current?.close()}><X size={22} aria-hidden="true" /></button>
        </div>
        <img src={deskImage} alt={deskAlt} width={880} height={1520} loading="lazy"
          className="block h-auto w-full rounded-2xl" />
      </dialog>
    </figure>
  );
}

function SupportRoutes() {
  return (
    <Chapter tone="well" seam={false} aria-labelledby="desk-options-heading">
      <Container>
        <div className="grid items-center gap-10 md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] lg:gap-20">
          <div className="max-w-xl">
            <ChapterHeader tone="well" layout="stack" eyebrow="DE Desk" title="Where to start"
              titleId="desk-options-heading" className="mb-4 md:mb-4" />
            <div className="divide-y divide-white/20 border-t border-white/20 text-white">
              {hasPublicPhone() && (
                <div className="pt-5 pb-3">
                  <h3 className="text-xl font-semibold">Work stopped or a breach is underway?</h3>
                  <p className="mt-2 leading-relaxed text-white/80">
                    Call now. For after-hours emergencies, managed clients should use the number in their agreement.
                  </p>
                  <PhoneLink className={textLinkClass("well") + " min-h-11"}>
                    Call {PRIMARY_PHONE.display} <ArrowUpRight size={16} aria-hidden="true" />
                  </PhoneLink>
                </div>
              )}
              <div className="py-6">
                <h3 className="text-xl font-semibold">Report a new issue</h3>
                <p className="mt-2 leading-relaxed text-white/80">
                  Choose a category in DE Desk. For a suspicious login or email, select “Possible security incident.”
                  Leave out passwords, one-time codes and private records.
                </p>
                <button type="button" className={buttonPrimary("well") + " mt-4"}
                  onClick={() => openMspAdvisor({ tab: "ticket" })} data-testid="helpdesk-open-desk">
                  Open DE Desk <ArrowUpRight size={17} aria-hidden="true" />
                </button>
              </div>
              <div className="pt-5">
                <h3 className="text-xl font-semibold">Already have a ticket?</h3>
                <p className="mt-2 leading-relaxed text-white/80">Sign in to check the original request and its updates.</p>
                <a href={PORTAL_TICKETS} className={textLinkClass("well") + " min-h-11"}>
                  View my tickets <ArrowUpRight size={16} aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>
          <DeskPreview />
        </div>
      </Container>
    </Chapter>
  );
}

export default function HelpDesk() {
  useSEO({
    title: "IT Help Desk for Arizona Businesses",
    description:
      "Paid, on-request IT support from Digerati Experts for businesses without a managed plan and for work a plan doesn't cover. Open a ticket or arrange a remote session.",
    canonical: "/help-desk",
  });

  return (
    <PageTemplate
      layout="chapters"
      eyebrow="Support · Help Desk"
      title="IT help for a one-time issue."
      subtitle="Pay for help when you need it, including work outside your ProActive plan. We confirm the rate before we start."
      breadcrumbs={[{ label: "Support", href: "/about/support" }, { label: "Help Desk" }]}
      actions={
        <div className="flex flex-col gap-3 sm:flex-row">
          <HeroActions
            primary={{ label: "Open a ticket", href: "/support/submit-ticket", testId: "button-helpdesk-ticket" }}
            secondary={phoneAction(`Urgent? Call ${PRIMARY_PHONE.display}`, "button-helpdesk-call")}
          />
        </div>
      }
      heroAsideOnMobile
      heroAside={
        <section className="action-topics">
          <h2>What’s happening?</h2>
          {HELP_WITH.map(({ icon: Icon, title, text }) => (
            <details key={title}>
              <summary><Icon aria-hidden="true" size={20} />{title}</summary>
              <p>{text}</p>
            </details>
          ))}
        </section>
      }
    >
      <SupportRoutes />

      <Chapter tone="paper">
        <Container>
          <ChapterHeader
            tone="paper"
            eyebrow="Remote support"
            title="What happens after you ask for help?"
            lede="If we need to see your screen, your technician will arrange a remote session with you."
          />
          <ol className="action-handoff">
            {STEPS.map(step => (
              <li key={step.title}>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </li>
            ))}
          </ol>
          <p className="mt-10 text-base text-[#3a3448]">
            Already have a session code?{" "}
            <a href="/support/remote-support" className={textLinkClass("paper")} data-testid="link-helpdesk-remote">
              Go to Remote Support
            </a>
          </p>
        </Container>
      </Chapter>

      <Chapter tone="surface">
        <Container>
          <section className="action-desk-fit">
            <h2>Who can use the Help Desk?</h2>
            <dl>
              <div><dt>No plan</dt><dd>Request help without a managed contract.</dd></div>
              <div><dt>Current client</dt><dd>Get a quote for work outside your agreement.</dd></div>
              <div><dt>Internal IT</dt><dd>Ask for extra help or a second opinion.</dd></div>
            </dl>
          </section>
        </Container>
      </Chapter>

      <Chapter tone="paper">
        <Container>
          <ChapterHeader
            tone="paper"
            eyebrow="Upgrade path"
            title="Need ongoing support?"
            lede="ProActive plans put day-to-day support, security, and planning under one agreement, at a published per-user price. Start with a short call and we'll tell you straight whether a plan makes sense."
            link={{ label: "See plans and pricing", href: "/pricing" }}
          />
        </Container>
      </Chapter>

      <FaqChapter faqs={FAQS} title="Help Desk questions" />

      <ClosingCta
        tone="well"
        eyebrow="Need help now"
        title="Tell us what's wrong. We'll take it from there."
        lede="Open a ticket and we'll pick it up, or call if it can't wait."
        primary={{ label: "Open a ticket", href: "/support/submit-ticket", testId: "button-helpdesk-closing" }}
      />
    </PageTemplate>
  );
}
