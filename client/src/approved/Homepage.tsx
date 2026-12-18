import { useEffect, useRef, useState } from "react";
import { OrganizationJsonLd, WebSiteJsonLd } from "@/components/JsonLd";
import { SiteBottomBar } from "@/components/SiteBottomBar";
import { PORTAL_LOGIN } from "@/lib/portalUrls";
import { useSEO } from "@/hooks/useSEO";
import { DE_LOGO_PRIMARY, DE_LOGO_REVERSE } from "@/lib/brandAssets";
import "./home.css";

export default function Homepage() {
  const [expanded, setExpanded] = useState(false);
  const mast = useRef<HTMLDivElement>(null);
  useSEO({
    title: "Managed IT Services & Cybersecurity in Arizona",
    description: "Chandler-based managed IT, cybersecurity and independent Cyber Risk Assessments for Arizona businesses.",
    canonical: "/",
  });
  useEffect(() => {
    const header = mast.current!;
    const menus = [...header.querySelectorAll("details")];
    const narrow = window.matchMedia("(max-width: 61.25rem)");
    const close = (except?: Element | null) => {
      for (const menu of menus) if (menu !== except) menu.open = false;
    };
    const reset = () => { close(); setExpanded(false); };
    const outside = (e: Event) => {
      if (!(e.target instanceof Element)) return;
      if (!header.contains(e.target) || (e.type === "click" && e.target.closest("a"))) reset();
      else close(e.target.closest("details"));
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      const open = menus.find(menu => menu.open);
      if (open) {
        close();
        open.querySelector("summary")?.focus();
      } else if (header.querySelector('[aria-expanded="true"]')) {
        reset();
        header.querySelector<HTMLButtonElement>(".mobile-toggle")?.focus();
      }
    };
    document.addEventListener("click", outside);
    document.addEventListener("focusin", outside);
    document.addEventListener("keydown", escape);
    narrow.addEventListener("change", reset);
    window.addEventListener("pageshow", reset);
    return () => {
      document.removeEventListener("click", outside);
      document.removeEventListener("focusin", outside);
      document.removeEventListener("keydown", escape);
      narrow.removeEventListener("change", reset);
      window.removeEventListener("pageshow", reset);
    };
  }, []);
  return (
    <>
      <SiteBottomBar autohide />
      <div className="de-home" id="home">
      <OrganizationJsonLd />
      <WebSiteJsonLd />
      <svg xmlns="http://www.w3.org/2000/svg" className="definitions" aria-hidden="true" width="0" height="0">
        <symbol id="down" viewBox="0 0 20 20"><path d="m4 7 6 6 6-6"/></symbol>
        <symbol id="right" viewBox="0 0 24 24"><path d="M3 12h17m-7-7 7 7-7 7"/></symbol>
        <symbol id="laptop" viewBox="0 0 48 48"><rect x="7" y="8" width="34" height="23" rx="2.5"/><path d="M3 35h42a4.5 4.5 0 0 1-4.5 4.5h-33A4.5 4.5 0 0 1 3 35Z M20 35h8"/></symbol>
        <symbol id="shield" viewBox="0 0 48 48"><path d="M24 3Q15 9 7 10v13q0 12 17 21 17-9 17-21V10Q32 9 24 3Z M16 23l6 6 11-12"/></symbol>
        <symbol id="arizona" viewBox="0 0 48 48"><path d="m12 4 27 1-1 39h-7L5 34l3-4-1-4 4-5-3-5 1-7 3 1Z"/></symbol>
        <symbol id="monitor" viewBox="0 0 48 48"><rect x="3" y="6" width="42" height="28" rx="3"/><path d="M24 34v8m-9 0h18"/></symbol>
        <symbol id="people" viewBox="0 0 48 48"><circle cx="24" cy="13" r="6.5"/><circle cx="9" cy="19" r="4.6"/><circle cx="39" cy="19" r="4.6"/><path d="M12 40v-3a12 12 0 0 1 24 0v3M2 36v-2q0-7 8-7m36 9v-2q0-7-8-7"/></symbol>
        <symbol id="layers" viewBox="0 0 48 48"><path d="m24 4 21 10-21 10L3 14 24 4Z M8 21l-5 3 21 10 21-10-5-3m-32 10-5 3 21 10 21-10-5-3"/></symbol>
        <symbol id="law" viewBox="0 0 48 48"><path d="M24 3v39M6 10h36M14 42h20M10 10 2 28h16Zm28 0-8 18h16ZM2 28q8 12 16 0M30 28q8 12 16 0"/></symbol>
        <symbol id="calculator" viewBox="0 0 48 48"><rect x="9" y="3" width="30" height="42" rx="4"/><path d="M15 9h18v7H15zM16 23h1m7 0h1m7 0h1M16 30h1m7 0h1m7 0h1M16 37h1m7 0h1m7-7v7"/></symbol>
        <symbol id="health" viewBox="0 0 48 48"><path d="M18 4h12v14h14v12H30v14H18V30H4V18h14z"/></symbol>
        <symbol id="house" viewBox="0 0 48 48"><path d="m3 22 21-18 21 18M9 18v25h10V29h10v14h10V18"/></symbol>
      </svg>
      <div className="mast" ref={mast}>
      <header>
        <div className="wrap top">
          <a className="brand" aria-label="Digerati Experts home" href="/"><img data-testid="logo-header" src={DE_LOGO_PRIMARY} width="2048" height="776" alt="Digerati Experts" /></a>
          <button className="mobile-toggle" data-testid="mobile-menu-toggle" type="button" aria-label={expanded ? "Close menu" : "Open menu"} aria-controls="nav" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}><span></span><span></span></button>
          <nav id="nav" data-expanded={expanded} aria-label="Main navigation">
            <div className="paths">
              <details>
                <summary>Services <svg aria-hidden="true"><use href="#down"/></svg></summary>
                <div className="drop">
                  <a href="/solutions">All services</a>
                  <a href="/solutions/managed-it-support">Fully managed IT</a>
                  <a href="/solutions/co-managed-it">Co-managed IT</a>
                  <a href="/solutions/security-operations">Security operations</a>
                  <a href="/solutions/backup-disaster-recovery">Backup &amp; recovery</a>
                  <a href="/pricing">Plans &amp; pricing</a>
                  <a href="/store">Store</a>
                  <a href="/help-desk">On-demand help desk</a>
                </div>
              </details>
              <details>
                <summary>Industries <svg aria-hidden="true"><use href="#down"/></svg></summary>
                <div className="drop">
                  <a href="/industries/law-firms">Law firms</a>
                  <a href="/industries/accounting-finance">Accounting firms</a>
                  <a href="/industries/healthcare">Healthcare practices</a>
                  <a href="/industries/real-estate">Real estate firms</a>
                  <a href="/industries">All industries</a>
                </div>
              </details>
              <a href="/about/mission-values">About</a>
              <details>
                <summary>Resources <svg aria-hidden="true"><use href="#down"/></svg></summary>
                <div className="drop">
                  <a href="/resources">Resource library</a>
                  <a href="#assessment">Cyber Risk Assessment</a>
                  <a href="/resources/reports/cyber-risk-assessment-sample">Sample report</a>
                  <a href="/resources/blog">Digerati Journal</a>
                  <a href="/trust/trust-center">Trust Center</a>
                  <a href="/support/submit-ticket">Get support</a>
                  <a href="/contact">Contact</a>
                </div>
              </details>
            </div>
            <div className="actions">
              <a href={PORTAL_LOGIN} className="btn outline" data-testid="utility-portal">Client portal</a>
              <a href="/book" className="btn">Get an assessment</a>
            </div>
          </nav>
        </div>
      </header>
      </div>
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
        <section className="services wrap" id="services" aria-labelledby="help">
          <h2 id="help">How can we help?</h2>
          <div className="offers">
            <a href="/solutions/managed-it-support">
              <svg aria-hidden="true"><use href="#monitor"/></svg>
              <div><h3>Fully managed IT</h3><p>One team for your help desk, network and security.</p>
                <span className="route">Explore managed IT <svg aria-hidden="true"><use href="#right"/></svg></span></div>
            </a>
            <a href="/solutions/co-managed-it">
              <svg aria-hidden="true"><use href="#people"/></svg>
              <div><h3>Co-managed IT</h3><p>Add security expertise to your in&#8209;house IT team.</p>
                <span className="route">Explore co-managed IT <svg aria-hidden="true"><use href="#right"/></svg></span></div>
            </a>
            <a href="/store/solutions/endpoint-devices">
              <svg aria-hidden="true"><use href="#layers"/></svg>
              <div><h3>Ready-to-Work IT</h3><p>Get laptops configured before a new hire starts.</p>
                <span className="route">Visit the store <svg aria-hidden="true"><use href="#right"/></svg></span></div>
            </a>
          </div>
        </section>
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
        <section className="sectors wrap" id="industries" aria-labelledby="sector-heading">
          <h2 id="sector-heading">Who we serve</h2>
          <div>
            <a href="/industries/law-firms"><svg aria-hidden="true"><use href="#law"/></svg>Law firms</a>
            <a href="/industries/accounting-finance"><svg aria-hidden="true"><use href="#calculator"/></svg>Accounting firms</a>
            <a href="/industries/healthcare"><svg aria-hidden="true"><use href="#health"/></svg>Healthcare<br />practices</a>
            <a href="/industries/real-estate"><svg aria-hidden="true"><use href="#house"/></svg>Real estate<br />firms</a>
          </div>
        </section>
        <section className="closing" aria-labelledby="talk">
          <div className="ribbons" aria-hidden="true"></div>
          <div className="wrap">
            <h2 id="talk">Let’s talk about<br />your IT.</h2>
            <a className="btn" href="/book">Get an assessment</a>
          </div>
        </section>
      </main>
      <footer id="contact">
        <div className="wrap foot">
          <a className="brand" href="/" aria-label="Back to top"><img src={DE_LOGO_REVERSE} width="2048" height="776" alt="Digerati Experts" /></a>
          <span>Chandler, Arizona</span>
          <nav aria-label="Footer">
            <a href={PORTAL_LOGIN}>Client portal</a>
            <a href="/support/submit-ticket">Support</a>
            <a href="/legal/privacy-policy">Privacy</a>
            <a href="/contact">Contact</a>
          </nav>
        </div>
      </footer>
      </div>
    </>
  );
}
