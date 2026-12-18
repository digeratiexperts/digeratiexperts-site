import { LocalWork } from "./LocalWork";
import { Link } from "wouter";
import { ArrowUpRight } from "lucide-react";
import { GREATER_PHOENIX_CITIES, type GreaterPhoenixCity } from "@/data/greaterPhoenixCities";
import "./valley.css";

/** Diagram positions represent city centers schematically. They do not denote DE offices. */
export const cityGuide = {
  "chandler-az": {
    title: "Chandler IT support for a new hire’s first day.", topic: "Employee setup",
    x: 66, y: 83, headline: "A new hire starts on Monday.",
    lead: "Our home base is Chandler. We help local teams set up computers, protect business accounts and get help when work stops.",
    situation: "A practice in Downtown Chandler needs a workstation ready before its first appointment. Start with the role, the apps the employee needs and who can approve access.",
    plan: ["First-day checklist", "Confirm the start date and manager.", "List the scheduling and billing apps.", "Test sign-in before the first appointment."],
    action: "Plan a new workstation", href: "/solutions/managed-workplace",
  },
  "phoenix-az": {
    title: "One IT team for your Phoenix offices.", topic: "Co-managed support",
    x: 15, y: 32, headline: "Two offices share one IT team.",
    lead: "Get a single point of contact for IT support across Phoenix, from a downtown office to a second site in North Phoenix.",
    situation: "A downtown firm adds a North Phoenix branch. Decide which requests stay with the internal IT lead and which go to DE, then test that staff at both offices know where to ask for help.",
    plan: ["Support responsibilities", "The local office reports the interruption.", "The internal IT lead approves changes.", "DE coordinates the agreed vendor work."],
    action: "Explore co-managed IT", href: "/solutions/co-managed-it",
  },
  "mesa-az": {
    title: "A recovery plan for your Mesa business.", topic: "Backup and recovery",
    x: 79, y: 40, headline: "An office needs its files back.",
    lead: "Keep staff connected across Downtown and East Mesa. We help manage devices, review access and test how files can be restored.",
    situation: "An East Mesa office has a damaged project folder and a deadline. Which copy is usable? A recovery plan names the person who can authorize a restore and how the team will check the result.",
    plan: ["Restore request", "Which folder and version do you need?", "Who can authorize the restore?", "Who can check the files afterward?"],
    action: "Review recovery planning", href: "/solutions/backup-disaster-recovery",
  },
  "gilbert-az": {
    title: "Opening another office in Gilbert?", topic: "Office expansion",
    x: 83, y: 61, headline: "A practice adds a second location.",
    lead: "Growing a team in Gilbert? Get help setting up each hire, connecting another office and keeping access current as people change roles.",
    situation: "A Gilbert practice is opening a second site near Queen Creek. Before moving day, identify the staff who need access at both locations, the devices they use and the applications that have to work on day one.",
    plan: ["Opening day test", "Open the schedule at the new office.", "Check the phones and the front desk printer.", "Confirm staff can reach shared files at both sites."],
    action: "Explore managed IT", href: "/solutions/managed-it-support",
  },
  "tempe-az": {
    title: "Who still has access to your Tempe office?", topic: "Account access",
    x: 48, y: 43, headline: "A contractor finishes a project.",
    lead: "From Downtown Tempe to offices near ASU, give employees and contractors the tools they need and retire access when work ends.",
    situation: "A Tempe firm brings in a consultant for a short project. Define a handoff date, assign an owner for shared files and schedule a review of account access before the contract closes.",
    plan: ["Contract handoff", "Review outstanding work with the project lead.", "Transfer ownership of shared documents.", "Confirm the end date for contractor access."],
    action: "See how we manage access", href: "/solutions/managed-workplace",
  },
  "scottsdale-az": {
    title: "A safer payment process for Scottsdale firms.", topic: "Email security",
    x: 54, y: 15, headline: "A payment request looks unusual.",
    lead: "Get help with email, devices and security concerns in Scottsdale. Our Chandler team supports your staff remotely and schedules visits under your plan.",
    situation: "An Old Town firm receives a last-minute change to a payment request. A written process tells staff where to report it, who reviews the message and who can approve the payment.",
    plan: ["Payment approval", "Who received the change request?", "Who can confirm it with the supplier?", "Who is authorized to release the payment?"],
    action: "Explore security operations", href: "/solutions/security-operations",
  },
} as const satisfies Record<GreaterPhoenixCity["slug"], {
  title: string; topic: string; x: number; y: number; headline: string; lead: string; situation: string; plan: readonly string[]; action: string; href: string;
}>;

export function ValleyGuide({ slug, highlight }: { slug: string; highlight?: string }) {
  const guide = cityGuide[slug as keyof typeof cityGuide];
  if (guide) return <div className="local-work" data-city={slug} data-classification="EXAMPLE">
    <p>Working example</p>
    <LocalWork key={slug} slug={slug} plan={guide.plan} />
  </div>;
  return (
    <figure className="de-valley" data-testid="section-location-cities">
      <div className="de-valley__mast">
        <span>Greater Phoenix</span>
        <span aria-hidden="true">N ↑</span>
      </div>
      <nav aria-label="Greater Phoenix cities" data-testid="location-city-list" className="de-valley__field">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">
          <defs>
            <pattern id="valley-streets" width="7" height="9" patternUnits="userSpaceOnUse">
              <path d="M7 0H0V9" stroke="#fff" opacity=".14" strokeWidth=".18" fill="none" />
            </pattern>
          </defs>
          <rect width="100" height="100" fill="url(#valley-streets)" />
          <path d="M-5 49C11 40 22 43 31 36S60 30 68 28 82 28 105 13" stroke="#e6b7bf" opacity=".32" strokeWidth="1.1" fill="none" />
          <g fill="none" stroke="#f3d6df" opacity=".4" strokeWidth=".29">
            <path d="M0 27H26L35 40V58L42 65V100M64 0V58L55 67V100M35 52H100M35 73H100M20 0V39L34 56M0 12H66L75 2" />
          </g>
          <path d="M15 32L48 43 54 15M48 43 79 40 83 61 66 83 48 43" stroke="#ff80bc" strokeWidth=".45" fill="none" strokeDasharray="1 1" opacity=".82" />
        </svg>
        <ul>
          {GREATER_PHOENIX_CITIES.map(({ slug: key, name, href }) => (
            <li key={key} style={{ left: cityGuide[key].x + "%", top: cityGuide[key].y + "%" }}>
              <Link
                href={href}
                data-highlight={key === highlight}
                data-city={name.toLowerCase()}
                data-testid={`location-switcher-${name.toLowerCase()}`}
              >
                <span>{name}</span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <figcaption><strong>Choose a city</strong><span>Service areas · Illustrative map</span></figcaption>
    </figure>
  );
}

export function CityExample({ slug, city }: { slug: string; city: string }) {
  const example = cityGuide[slug as keyof typeof cityGuide];
  if (!example) return null;
  return (
    <div className="de-valley-story" data-classification="EXAMPLE">
      <div>
        <p className="de-valley-tag">Example · {city}</p>
        <h2>{example.headline}</h2>
        <p>{example.situation}</p>
        <Link href={example.href}>{example.action}<ArrowUpRight size={19} aria-hidden="true" /></Link>
      </div>
      {slug === "mesa-az" || slug === "scottsdale-az" ?
        <div className="valley-notes">
          <h3>{example.plan[0]}</h3>
          <ol>{example.plan.slice(1).map(item => <li key={item}>{item}</li>)}</ol>
        </div> : null}
    </div>
  );
}


export function CitySwitch({slug}:{slug:string}) {
  return <nav aria-label="Greater Phoenix cities" className="city-jump" data-testid="location-city-list">
    <Link href="/locations">Service area map</Link>
    <ul>{GREATER_PHOENIX_CITIES.map(({name,href,slug:key})=><li key={key}>
      <Link href={href} aria-current={slug===key?"page":undefined} data-testid={"location-switcher-"+name.toLowerCase()}>{name}</Link>
    </li>)}</ul>
  </nav>;
}
