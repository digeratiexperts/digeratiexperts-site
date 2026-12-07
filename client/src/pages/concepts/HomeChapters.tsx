// Concept v4 (Exploration Mode, 2026-10-18): chapter layout at /concepts/home-chapters.
// Renders every section of the live homepage (HomepageV8) in full, in the same order, so no content is lost.
// The chapter shell (sticky chapter nav, chapter rhythm) is the new layer; section components are reused as-is.
// Not the production homepage. The live / is HomepageV8 and stays unchanged until Joe picks.
import "../versions/v8/v8.css";
import "./home-chapters.css";
import "../versions/v8/v8-dashboard.css";
import { useRef, createRef, type RefObject } from "react";
import { useActiveChapter, useClosing, useHandoff, useNavDock, usePlateParallax } from "./chapterChrome";
import { ChapterRail } from "./ChapterRail";
import { useCardObjects } from "./CardObjects";
import { useTheme, ThemeToggle } from "./ThemeToggle";
import { Link } from "wouter";
import { ArrowRight } from "lucide-react";
import { PRIMARY_PHONE, PUBLIC_PHONE_CTA } from "@/data/companyContact";
import { MegaMenu } from "@/components/MegaMenu";
import { SiteBottomBar } from "@/components/SiteBottomBar";
import { useSEO } from "@/hooks/useSEO";
import { OrganizationJsonLd, WebSiteJsonLd } from "@/components/JsonLd";
import { useSpotlight } from "../versions/v8/useSpotlight";
import { V8Hero } from "../versions/v8/sections/01-hero";
import { V8WhyWeExist } from "../versions/v8/sections/02-why-we-exist";
import { V8ThreatsAreReal } from "../versions/v8/sections/03-threats-are-real";
import { V8WhatWeTackle } from "../versions/v8/sections/04-what-we-tackle";
import { V8Services } from "../versions/v8/sections/05-services";
import { V8EightBlocks } from "../versions/v8/sections/06-eight-blocks";
import { V8ClientProof } from "../versions/v8/sections/07-client-proof";
import { V8WhyArizona } from "../versions/v8/sections/08-why-arizona";
import { V8Team } from "../versions/v8/sections/09-team";
import { V8Industries } from "../versions/v8/sections/10-industries";
import { V8Pricing } from "../versions/v8/sections/11-pricing";
import { V8ThreatsInsights } from "../versions/v8/sections/12-threats-insights";
import { V8LeadForm } from "../versions/v8/sections/13-lead-form";
import { V8Faq } from "../versions/v8/sections/14-faq";
import { V8NextStep } from "../versions/v8/sections/15-next-step";
import { V8ContactFooter } from "../versions/v8/sections/16-contact-footer";
import { PhoneLink } from "@/components/PhoneLink";

// Same section order and ids as HomepageV8, so every section is present.
const chapters = [
  { id: "hero", label: "Home", render: () => <><div className="v8s-01"><V8Hero /></div><div className="v8s-02"><V8WhyWeExist /></div></> },
  { id: "stats", label: "Why DE", render: () => <div className="v8s-03"><V8ThreatsAreReal /></div> },
  { id: "challenges", label: "Problems", render: () => <div className="v8s-04"><V8WhatWeTackle /></div> },
  { id: "services", label: "How it works", render: () => <div className="v8s-05"><V8Services /></div> },
  { id: "protection", label: "Protect", render: () => <div className="v8s-06"><V8EightBlocks /></div> },
  { id: "testimonials", label: "Proof", render: () => <div className="v8s-07"><V8ClientProof /></div> },
  { id: "trust", label: "Trust", render: () => <div className="v8s-08"><V8WhyArizona /></div> },
  { id: "team", label: "Team", render: () => <div className="v8s-09"><V8Team /></div> },
  { id: "industries", label: "Industries", render: () => <div className="v8s-10"><V8Industries /></div> },
  { id: "pricing", label: "Packages", render: () => <div className="v8s-11"><V8Pricing /></div> },
  { id: "insights", label: "Insights", render: () => <><div className="v8s-12"><V8ThreatsInsights /></div><div className="v8s-13"><V8LeadForm /></div></> },
  { id: "faq", label: "FAQ", render: () => <div className="v8s-14"><V8Faq /></div> },
  { id: "cta", label: "Next step", render: () => <div className="v8s-15"><V8NextStep /></div> },
  { id: "contact", label: "Contact", render: () => <div className="v8s-16"><V8ContactFooter /></div> },
];

const chapterIds = chapters.map((c) => c.id);

const navItems = ["hero", "stats", "services", "pricing", "testimonials", "team", "insights", "contact"];

// Card rows that become horizontal rails on this page (content unchanged). Selector = the existing grid.
const rails: Record<string, { selector: string; label: string }> = {
  industries: { selector: ".ind-rail", label: "industry" },
  testimonials: { selector: ".proof-cells", label: "outcome" },
};

// ILLUSTRATIVE kie.ai plates (abstract, no people, no text), faint atmosphere behind three chapters.
const plates: Record<string, string> = {
  hero: "/concepts/monday/light-hero.webp",
  stats: "/concepts/monday/light-section.webp",
  protection: "/concepts/monday/light-dark-stage.webp",
  contact: "/concepts/monday/light-close.webp",
};

export function HomeChapters(): JSX.Element {
  const rootRef = useRef<HTMLDivElement>(null);
  const { theme, toggle } = useTheme();
  const sectionRefs = useRef<Record<string, RefObject<HTMLElement>>>(
    Object.fromEntries(chapters.map((c) => [c.id, createRef<HTMLElement>()])),
  );
  useSpotlight(rootRef);
  useCardObjects(rootRef);
  useSEO({
    title: "Concept: chapter homepage",
    description: "Review concept. Not the live homepage.",
    canonical: "/",
    noIndex: true,
  });

  // Shared chrome and the Scrollcraft layer (chapterChrome.ts; scrollcraft/builds/home-mesh/BRIEF.md).
  usePlateParallax();
  useNavDock();
  useHandoff();
  const active = useActiveChapter(chapterIds, "hero");
  const closing = useClosing("cta");

  return (
    <div className="v8 hc min-h-screen" ref={rootRef} data-theme={theme}>
      <OrganizationJsonLd />
      <WebSiteJsonLd />
      <MegaMenu />
      <SiteBottomBar autohide />
      <main id="main-content" tabIndex={-1} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--section-gap)' }}>
        <nav className={`hc-nav${closing ? " is-closing" : ""}`} aria-label="Sections">
          <ul aria-hidden={closing || undefined}>
            {navItems.map((id) => {
              const c = chapters.find((x) => x.id === id);
              return (
                <li key={id}>
                  <a href={`#${id}`} tabIndex={closing ? -1 : undefined} className={`hc-nav__link${active === id ? " is-active" : ""}`} aria-current={active === id ? "location" : undefined}>
                    {c?.label}
                  </a>
                </li>
              );
            })}
          </ul>
          <Link href="/book" className="hc-nav__principal" aria-hidden={!closing || undefined} tabIndex={closing ? undefined : -1}>
            <img src="/images/founder/joe-petro-studio-blazer-white.webp" alt="" width={32} height={32} />
            <span className="hc-nav__principal-copy">
              <span>Get a Cyber Risk Assessment</span>
              <span>Principal-led · Joseph Petro</span>
            </span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <div className="hc-nav__toggle">
            <ThemeToggle theme={theme} onToggle={toggle} />
          </div>
        </nav>
        <section className="hc-poster" aria-labelledby="hc-poster-title">
          <div className="hc-poster__dark" aria-hidden="true" />
          <div className="hc-wrap hc-poster__grid">
            <div className="hc-poster__copy">
              <p className="hc-poster__eyebrow">Arizona MSP · Cybersecurity & Managed IT</p>
              <h1 id="hc-poster-title" className="hc-poster__title">
                Cybersecurity-first IT<br />that powers<br />your <span className="accent-word">business.</span>
              </h1>
              <p className="hc-poster__sub">Managed IT, security and compliance for Arizona businesses that can&rsquo;t afford downtime.</p>
              <div className="hc-poster__actions">
                <Link href="/book" className="hc-poster__btn">Get a Cyber Risk Assessment <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
                <PhoneLink className="hc-poster__call">Call {PRIMARY_PHONE.display}</PhoneLink>
              </div>
            </div>
            <figure className="hc-poster__figure">
              <picture>
                <source srcSet="/images/founder/joe-petro-studio-blazer-white.webp" type="image/webp" />
                <img src="/images/founder/joe-petro-studio-blazer-white.jpg" alt="Joseph Petro, Founder of Digerati Experts" width={900} height={1100} {...({ fetchpriority: "high" } as Record<string, string>)} />
              </picture>
              <figcaption><span>Joseph Petro</span><span>Founder & Chief Technology Strategist</span></figcaption>
            </figure>
            {/* Assessment preview card — laid over portrait's lower corner (mesh style) */}
            <div className="hc-poster__preview" aria-hidden="true">
              <div className="win">
                <div className="win__bar">
                  <div className="win__head">
                    <span className="win__title">Cyber Risk Assessment</span>
                    <span className="v8-meta">Preview</span>
                  </div>
                </div>
                <div className="win__body">
                  <div className="bar" role="progressbar" aria-valuenow={68} aria-valuemin={0} aria-valuemax={100}>
                    <span style={{ width: '68%' }}></span>
                  </div>
                  <div className="tstrip">
                    <ul className="tstrip__items">
                      <li className="tstrip__item">
                        <span className="tstrip__icon"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg></span>
                        <span>Attack Surface</span>
                      </li>
                      <li className="tstrip__item">
                        <span className="tstrip__icon"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/></svg></span>
                        <span>Identity Risk</span>
                      </li>
                      <li className="tstrip__item">
                        <span className="tstrip__icon"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 12V7H5"/><path d="M16 7v5a2 2 0 0 1-2 2h-4"/></svg></span>
                        <span>Data Exposure</span>
                      </li>
                      <li className="tstrip__item">
                        <span className="tstrip__icon"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg></span>
                        <span>Compliance Gaps</span>
                      </li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
        {chapters.map((c, idx) => (
          <section key={c.id} id={c.id} ref={sectionRefs.current[c.id]} className={`hc-section${plates[c.id] ? " hc-section--plate" : ""}`} aria-label={c.label} style={{ paddingTop: idx === 0 ? 0 : 'var(--section-gap)' }}>
            {plates[c.id] && (
              <img className="hc-plate" src={plates[c.id]} alt="" aria-hidden="true" width={1600} height={900} loading={c.id === "hero" ? "eager" : "lazy"} data-depth="0.18" />
            )}
            {c.render()}
            {rails[c.id] && <ChapterRail sectionRef={sectionRefs.current[c.id]} gridSelector={rails[c.id].selector} label={rails[c.id].label} />}
          </section>
        ))}
      </main>
    </div>
  );
}