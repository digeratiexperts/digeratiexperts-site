import { MegaMenu } from "@/components/MegaMenu";
import { DecisionGuide, Founder } from "./DecisionGuide";
import { DigeratiEnhancedFooterSection } from "@/pages/sections/DigeratiEnhancedFooterSection";
import { OrganizationJsonLd, WebSiteJsonLd } from "@/components/JsonLd";
import { SiteBottomBar } from "@/components/SiteBottomBar";
import { useSEO } from "@/hooks/useSEO";
import { DE_LOGO_REVERSE } from "@/lib/brandAssets";
import "./home.css";

export default function Homepage() {
  useSEO({
    title: "Managed IT Services & Cybersecurity in Arizona",
    description: "Chandler-based managed IT, cybersecurity and independent Cyber Risk Assessments for Arizona businesses.",
    canonical: "/",
  });
  return (
    <>
      <SiteBottomBar autohide />
      <header><MegaMenu /></header>
      <div className="de-home" id="home">
      <OrganizationJsonLd />
      <WebSiteJsonLd />
      <svg xmlns="http://www.w3.org/2000/svg" className="definitions" aria-hidden="true" width="0" height="0">
        <symbol id="right" viewBox="0 0 24 24"><path d="M3 12h17m-7-7 7 7-7 7"/></symbol>
        <symbol id="laptop" viewBox="0 0 48 48"><rect x="7" y="8" width="34" height="23" rx="2.5"/><path d="M3 35h42a4.5 4.5 0 0 1-4.5 4.5h-33A4.5 4.5 0 0 1 3 35Z M20 35h8"/></symbol>
        <symbol id="shield" viewBox="0 0 48 48"><path d="M24 3Q15 9 7 10v13q0 12 17 21 17-9 17-21V10Q32 9 24 3Z M16 23l6 6 11-12"/></symbol>
        <symbol id="arizona" viewBox="0 0 48 48"><path d="m12 4 27 1-1 39h-7L5 34l3-4-1-4 4-5-3-5 1-7 3 1Z"/></symbol>
      </svg>
      <main id="main-content" tabIndex={-1}>
        <section aria-labelledby="title" className="hero">
          <div className="wrap hero-row">
            <div className="intro">
              <h1 id="title">IT you can trust.<br />{" "}Security you can see.</h1>
              <p>Principal-led managed IT and cybersecurity for&nbsp;Arizona businesses.</p>
              <div className="hero-actions">
                <a className="btn" data-testid="button-hero-schedule" href="/book">Get an assessment</a>
                <a className="explore" data-testid="button-hero-services" href="#services">Explore services</a>
              </div>
            </div>
          </div>
          <div className="stage" aria-hidden="true"><div className="installation"></div></div>
        </section>
        <section className="highlights" aria-label="What we do">
          <div className="wrap strip">
            <div><svg aria-hidden="true"><use href="#laptop"/></svg><div><h2>Managed IT</h2><p>We handle updates, backups and everyday IT support.</p></div></div>
            <div><svg aria-hidden="true"><use href="#shield"/></svg><div><h2>Cybersecurity</h2><p>We protect your email, devices and accounts.</p></div></div>
            <div><svg aria-hidden="true"><use href="#arizona"/></svg><div><h2>Arizona-focused support</h2><p>Speak directly with our founder in Chandler, Arizona.</p></div></div>
          </div>
        </section>
        <div id="services"><DecisionGuide /></div>
        <section className="assessment" id="assessment" aria-labelledby="sample-heading">
          <div className="report-picture" role="img" aria-label="Sample Digerati Experts Cyber Risk Assessment report">
            <div className="book"><div className="imprint"><img src={DE_LOGO_REVERSE} alt="" width="2048" height="776" /></div></div>
          </div>
          <div className="assessment-text">
            <h2 id="sample-heading">Need a second opinion?</h2>
            <p>We review access, devices, email and backups. You get a clear list of risks and what to fix first.</p>
            <a className="route" data-testid="link-hero-sample-report" href="/resources/reports/cyber-risk-assessment-sample">View a sample report <svg aria-hidden="true"><use href="#right"/></svg></a>
          </div>
        </section>
        <section className="de-practices" id="industries" aria-labelledby="sector-heading">
          <div className="de-frame">
            <div>
              <h2 id="sector-heading">Who we serve</h2>
              <a href="/industries">Explore all industries <svg aria-hidden="true"><use href="#right"/></svg></a>
            </div>
            <nav aria-label="Industry guides">
              <a href="/industries/law-firms">Law firms</a>
              <a href="/industries/accounting-finance">Accounting firms</a>
              <a href="/industries/healthcare">Healthcare practices</a>
              <a href="/industries/animal-hospitals">Animal hospitals</a>
              <a href="/industries/real-estate">Real estate firms</a>
              <a href="/industries/nonprofits">Nonprofits</a>
            </nav>
          </div>
        </section>
        <Founder />
        <section className="closing" aria-labelledby="talk">
          <div className="wrap">
            <h2 id="talk">Let’s talk about your IT.</h2>
            <a className="btn" href="/book">Get an assessment</a>
          </div>
        </section>
      </main>
      </div>
      <div id="contact"><DigeratiEnhancedFooterSection /></div>
    </>
  );
}
