import { MegaMenu } from "@/components/MegaMenu";
import { PracticeGallery } from "./PracticeGallery";
import { DecisionGuide, Founder } from "./DecisionGuide";
import { DigeratiEnhancedFooterSection } from "@/pages/sections/DigeratiEnhancedFooterSection";
import { OrganizationJsonLd, WebSiteJsonLd } from "@/components/JsonLd";
import { SiteBottomBar } from "@/components/SiteBottomBar";
import { useSEO } from "@/hooks/useSEO";
import { DE_LOGO_REVERSE } from "@/lib/brandAssets";
import "./home.css";
import { AssessmentQuestions, HomeResources } from "./HomeResources";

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
        <symbol id="controls" viewBox="0 0 48 48"><rect x="7" y="9" width="34" height="30" rx="4"/><path d="M15 19h18M15 26h12M15 33h8"/><circle cx="33" cy="29" r="3"/></symbol>
        <symbol id="arizona" viewBox="0 0 48 48"><path d="m12 4 27 1-1 39h-7L5 34l3-4-1-4 4-5-3-5 1-7 3 1Z"/></symbol>
      </svg>
      <main id="main-content" tabIndex={-1}>
        <section aria-labelledby="title" className="hero hero-dark">
          <div className="wrap hero-dark-grid">
            <div className="intro hero-dark-intro">
              <div className="hero-eyebrow">Managed IT &amp; cybersecurity · Chandler, AZ</div>
              <h1 id="title">IT that&apos;s secure <em>before</em> something breaks.</h1>
              <p className="hero-lede">
                We run IT and security for Arizona businesses that can&apos;t afford downtime. Medical practices, law firms, CPAs. One local team, named people, and nothing left to chance.
              </p>
              <div className="hero-actions">
                <a className="btn hero-primary-cta" data-testid="button-hero-schedule" href="/book">
                  Get My Cyber Risk Assessment <span aria-hidden="true">→</span>
                </a>
                <a className="btn hero-ghost-cta" data-testid="button-hero-services" href="/pricing">
                  See pricing
                </a>
              </div>
              <div className="hero-assure" aria-label="What to expect">
                <span>No obligation</span>
                <span>Reply within one business day</span>
                <span>Your credentials stay yours</span>
              </div>
            </div>

            <aside className="hero-report" aria-label="Sample Cyber Risk Assessment">
              <div className="hero-report-head">
                <div>
                  <div className="hero-report-eyebrow">Overall posture</div>
                  <div className="hero-report-score"><b>69</b><span>/ 100</span></div>
                </div>
                <span className="hero-report-tag">Sample report</span>
              </div>
              <div className="hero-report-bars">
                <div className="hero-report-bar"><span>Backups</span><div className="hero-bar-track"><i style={{ width: "84%", background: "#1f8a5b" }} /></div><b>84</b></div>
                <div className="hero-report-bar"><span>Endpoints</span><div className="hero-bar-track"><i style={{ width: "77%", background: "#1f8a5b" }} /></div><b>77</b></div>
                <div className="hero-report-bar"><span>Identity</span><div className="hero-bar-track"><i style={{ width: "68%", background: "#c77700" }} /></div><b>68</b></div>
                <div className="hero-report-bar"><span>Email</span><div className="hero-bar-track"><i style={{ width: "61%", background: "#c77700" }} /></div><b>61</b></div>
                <div className="hero-report-bar"><span>Controls</span><div className="hero-bar-track"><i style={{ width: "56%", background: "#c2334a" }} /></div><b>56</b></div>
              </div>
              <div className="hero-report-foot">
                <span>Lowest area: <strong>Controls</strong></span>
                <a href="/resources/reports/cyber-risk-assessment-sample">See full sample →</a>
              </div>
            </aside>
          </div>
        </section>
        <div className="hero-trust-strip" aria-label="Credentials and commitments">
          <div className="wrap hero-trust-inner">
            <span><b aria-hidden="true">●</b>Based in Chandler, Arizona</span>
            <span><b aria-hidden="true">●</b>Principal-led, not a ticket queue</span>
            <span><b aria-hidden="true">●</b>HIPAA, PCI DSS &amp; SOC 2 readiness support</span>
            <span><b aria-hidden="true">●</b><a href="/about/client-bill-of-rights">Client Bill of Rights</a></span>
          </div>
        </div>
        <section id="why" className="highlights" aria-label="What we do">
          <div className="wrap strip">
            <div><svg aria-hidden="true"><use href="#laptop"/></svg><div><h2><a href="/solutions/managed-it-support">Managed IT</a></h2><p>We handle updates, backups and everyday IT support.</p></div></div>
            <div><svg aria-hidden="true"><use href="#controls"/></svg><div><h2><a href="/solutions/security-operations">Cybersecurity</a></h2><p>We protect your email, devices and accounts.</p></div></div>
            <div><svg aria-hidden="true"><use href="#arizona"/></svg><div><h2><a href="/locations">Arizona-focused support</a></h2><p>Speak directly with our founder in Chandler, Arizona.</p></div></div>
          </div>
        </section>
        <div id="services"><div id="challenges"><DecisionGuide /></div></div>
        <section className="assessment" id="assessment" aria-labelledby="sample-heading">
          <div className="report-picture" role="img" aria-label="Sample Digerati Experts Cyber Risk Assessment report">
            <div className="book"><div className="imprint"><img src={DE_LOGO_REVERSE} alt="" width="2048" height="776" /></div></div>
          </div>
          <div className="assessment-text">
            <h2 id="sample-heading">What does a risk report look like?</h2>
            <p>A former employee can still sign in to payroll. Your backups run every night, but no one has tried restoring a file. See which issue to fix first and who should handle it.</p>
            <a className="route" data-testid="link-hero-sample-report" href="/resources/reports/cyber-risk-assessment-sample">View a sample report <svg aria-hidden="true"><use href="#right"/></svg></a>
          </div>
          <AssessmentQuestions />
        </section>
        <PracticeGallery />
        <div id="team">
          <div id="proof"><Founder /></div>
        </div>
        <HomeResources />
        <section id="lead" className="closing" aria-labelledby="talk">
          <div className="wrap">
            <h2 id="talk">Ready for a second opinion?</h2>
            <a className="btn" href="/book">Book a 30-minute call</a>
          </div>
        </section>
      </main>
      </div>
      <div id="contact"><DigeratiEnhancedFooterSection /></div>
    </>
  );
}
