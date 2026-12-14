// Base system first, so each section stylesheet (imported by its section) wins ties, as in the mocks.
import "./v10.css";
import { MegaMenu } from "@/components/MegaMenu";
import { FullPageScrollProvider, ScrollSectionAuto } from "@/components/FullPageScroll";
import { SiteBottomBar } from "@/components/SiteBottomBar";
import { useSEO } from "@/hooks/useSEO";
import { V10Hero } from "./sections/01-hero";
import { V10WhyWeExist } from "./sections/02-why-we-exist";
import { V10ThreatsAreReal } from "./sections/03-threats-are-real";
import { V10WhatWeTackle } from "./sections/04-what-we-tackle";
import { V10Services } from "./sections/05-services";
import { V10EightBlocks } from "./sections/06-eight-blocks";
import { V10ClientProof } from "./sections/07-client-proof";
import { V10WhyArizona } from "./sections/08-why-arizona";
import { V10Team } from "./sections/09-team";
import { V10Industries } from "./sections/10-industries";
import { V10Pricing } from "./sections/11-pricing";
import { V10ThreatsInsights } from "./sections/12-threats-insights";
import { V10LeadForm } from "./sections/13-lead-form";
import { V10Faq } from "./sections/14-faq";
import { V10NextStep } from "./sections/15-next-step";
import { V10ContactFooter } from "./sections/16-contact-footer";
// Light "dashboard" treatment (Joe, 2026-10-02): last, so it wins over the section sheets.
import "./v10-dashboard.css";
import { useRef } from "react";
import { useSpotlight } from "./useSpotlight";

/**
 * Digerati Experts homepage, Version 8: Version 7 copied as-is (Version 7 stays
 * frozen at /version-7) with Joe's 2026-10-03 section notes applied here only.
 * Joe: "one main version based on version 7 but with my preferences included",
 * keeping the other two (the live homepage and Version 7) as they are.
 *
 * Version 7 origin: the live homepage, section by section,
 * built from Joe's reviewed section mockups (PR #315,
 * artifacts/design-concepts/homepage-sections-2026-10/).
 *
 * Joe, 2026-10-01: "mock up every section … make it look how it should look";
 * round 2: one assessment form and one newsletter, the one-row pronunciation,
 * keep the industries photo hover ("a lot of subtle work can be lost so be
 * careful"), and "upgrade the bar on the bottom with autohide features that are
 * not annoying"; then "continue".
 *
 * Real site chrome (MegaMenu, the unified bottom bar with autohide on), the live
 * section ids so the spy row and the dock work, every fact read from the file
 * that already carries it, forms posting to the live endpoints.
 * The homepage at / since Joe, 2026-10-03 ("its approved. do it."): it carries
 * the homepage title, description, canonical and structured data. The previous
 * homepage is kept at /version-0 and Version 7 at /version-7; /version-8 is a
 * 301 to /.
 *
 * Each section sits in a `v10s-NN` wrapper and its stylesheet is scoped to it:
 * the mocks were standalone pages, so class names repeat across sections
 * (`.lead` is both the team column and the lead-form grid).
 */
const sections: { id: string; label: string; theme: "dark" | "light"; showInNav?: boolean }[] = [
  { id: "hero", label: "Home", theme: "dark" },
  { id: "stats", label: "Why DE", theme: "dark" },
  { id: "challenges", label: "Problems", theme: "light", showInNav: false },
  { id: "services", label: "How It Works", theme: "dark" },
  { id: "protection", label: "Protect", theme: "light", showInNav: false },
  { id: "testimonials", label: "Proof", theme: "dark", showInNav: false },
  { id: "trust", label: "Trust", theme: "light", showInNav: false },
  { id: "team", label: "Team", theme: "dark", showInNav: false },
  { id: "industries", label: "Industries", theme: "dark" },
  { id: "pricing", label: "Packages", theme: "dark" },
  { id: "insights", label: "Insights", theme: "dark", showInNav: false },
  { id: "faq", label: "FAQ", theme: "light", showInNav: false },
  { id: "cta", label: "Next step", theme: "light", showInNav: false },
  { id: "contact", label: "Contact", theme: "dark" },
];

export default function HomepageV10(): JSX.Element {
  const rootRef = useRef<HTMLDivElement>(null);
  useSpotlight(rootRef);
  useSEO({
    title: "Managed Security Service Provider",
    description: "Arizona MSP/MSSP. Cybersecurity-first managed IT, emergency incident response for active clients, as stated in your signed agreement, and a Cyber Risk Assessment that matches the operating model to your environment.",
    canonical: "/",
  });
  return (
    <FullPageScrollProvider sections={sections} enableOnMobile={false}>
      <div className="v10 min-h-screen bg-[#050312]" ref={rootRef}>
        <MegaMenu />
        <SiteBottomBar autohide />
        <main id="main-content" tabIndex={-1} className="contents">
          <ScrollSectionAuto id="hero" chapter>
            <div className="v10s-01"><V10Hero /></div>
            <div className="v10s-02"><V10WhyWeExist /></div>
          </ScrollSectionAuto>
          <ScrollSectionAuto id="stats" chapter>
            <div className="v10s-03"><V10ThreatsAreReal /></div>
          </ScrollSectionAuto>
          <ScrollSectionAuto id="challenges">
            <div className="v10s-04"><V10WhatWeTackle /></div>
          </ScrollSectionAuto>
          <ScrollSectionAuto id="services" chapter>
            <div className="v10s-05"><V10Services /></div>
          </ScrollSectionAuto>
          <ScrollSectionAuto id="protection">
            <div className="v10s-06"><V10EightBlocks /></div>
          </ScrollSectionAuto>
          <ScrollSectionAuto id="testimonials">
            <div className="v10s-07"><V10ClientProof /></div>
          </ScrollSectionAuto>
          <ScrollSectionAuto id="trust">
            <div className="v10s-08"><V10WhyArizona /></div>
          </ScrollSectionAuto>
          <ScrollSectionAuto id="team">
            <div className="v10s-09"><V10Team /></div>
          </ScrollSectionAuto>
          <ScrollSectionAuto id="industries" chapter>
            <div className="v10s-10"><V10Industries /></div>
          </ScrollSectionAuto>
          <ScrollSectionAuto id="pricing" chapter>
            <div className="v10s-11"><V10Pricing /></div>
          </ScrollSectionAuto>
          <ScrollSectionAuto id="insights">
            <div className="v10s-12"><V10ThreatsInsights /></div>
            <div className="v10s-13"><V10LeadForm /></div>
          </ScrollSectionAuto>
          <ScrollSectionAuto id="faq" chapter>
            <div className="v10s-14"><V10Faq /></div>
          </ScrollSectionAuto>
          <ScrollSectionAuto id="cta">
            <div className="v10s-15"><V10NextStep /></div>
          </ScrollSectionAuto>
          <ScrollSectionAuto id="contact" chapter className="scroll-mt-20">
            <div className="v10s-16"><V10ContactFooter /></div>
          </ScrollSectionAuto>
        </main>
      </div>
    </FullPageScrollProvider>
  );
}
