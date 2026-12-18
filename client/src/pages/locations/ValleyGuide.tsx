import { LocalWork } from "./LocalWork";
import { Link } from "wouter";
import { ArrowUpRight } from "lucide-react";
import { GREATER_PHOENIX_CITIES, type GreaterPhoenixCity } from "@/data/greaterPhoenixCities";
import "./valley.css";

/** Diagram positions represent city centers schematically. They do not denote DE offices. */
export const cityGuide = {
  "chandler-az": {
    title: "Day-one IT support in Chandler.", topic: "Employee setup",
    x: 66, y: 83, headline: "The first appointment is at eight.",
    lead: "We work out of Chandler. Give us a start date and a role so we can get the new hire’s computer, email and apps ready.",
    situation: "Picture a new receptionist starting Monday at a Downtown Chandler practice. The office manager wants to know if the front desk can check in a patient without borrowing someone else’s login.",
    plan: ["First-day checklist", "Confirm the start date and manager.", "List the scheduling and billing apps.", "Test sign-in before the first appointment."],
    action: "Plan a new workstation", href: "/solutions/managed-workplace",
  },
  "phoenix-az": {
    title: "One IT team for your Phoenix offices.", topic: "Co-managed support",
    x: 15, y: 32, headline: "Is the other office down, too?",
    lead: "Get a single point of contact for IT support across Phoenix, from a downtown office to a second site in North Phoenix.",
    situation: "Imagine a downtown firm opening a North Phoenix branch. The first time the phones go quiet, a quick check with the other office helps the IT lead narrow down where to start.",
    plan: ["Support responsibilities", "The local office reports the interruption.", "The internal IT lead approves changes.", "DE coordinates the agreed vendor work."],
    action: "Explore co-managed IT", href: "/solutions/co-managed-it",
  },
  "mesa-az": {
    title: "A recovery plan for your Mesa business.", topic: "Backup and recovery",
    x: 79, y: 40, headline: "Before you replace a folder.",
    lead: "Keep staff connected across Downtown and East Mesa. We help manage devices, review access and test how files can be restored.",
    situation: "Suppose an East Mesa team damages a project folder just before a deadline. Restoring an old folder over the current one could erase work that’s still intact. Ask for a separate copy first.",
    plan: ["Restore request", "Which folder and version do you need?", "Who can authorize the restore?", "Who can check the files afterward?"],
    action: "Review recovery planning", href: "/solutions/backup-disaster-recovery",
  },
  "gilbert-az": {
    title: "Opening another office in Gilbert?", topic: "Office expansion",
    x: 83, y: 61, headline: "Rehearse a visit before opening day.",
    lead: "Growing a team in Gilbert? Get help setting up each hire, connecting another office and keeping access current as people change roles.",
    situation: "Imagine a Gilbert practice opening a second site near Queen Creek. Have a staff member who works at both locations try a complete check-in with a test appointment.",
    plan: ["Opening day test", "Open the schedule at the new office.", "Check the phones and the front desk printer.", "Confirm staff can reach shared files at both sites."],
    action: "Explore managed IT", href: "/solutions/managed-it-support",
  },
  "tempe-az": {
    title: "Who still has access to your Tempe office?", topic: "Account access",
    x: 48, y: 43, headline: "Who owns the project folder now?",
    lead: "From Downtown Tempe to offices near ASU, give employees and contractors the tools they need and retire access when work ends.",
    situation: "Suppose a consultant’s last day at a Tempe firm is Friday. Before closing the account, the project lead needs to know which files, shared links and recurring meetings still depend on it.",
    plan: ["Contract handoff", "Review outstanding work with the project lead.", "Transfer ownership of shared documents.", "Confirm the end date for contractor access."],
    action: "See how we manage access", href: "/solutions/managed-workplace",
  },
  "scottsdale-az": {
    title: "A safer payment process for Scottsdale firms.", topic: "Email security",
    x: 54, y: 15, headline: "Call the number you already have.",
    lead: "Get help with email, devices and security concerns in Scottsdale. Our Chandler team supports your staff remotely and schedules visits under your plan.",
    situation: "Imagine an Old Town firm receiving new wiring instructions just before closing. The bookkeeper pauses the payment and calls the supplier using the number on file.",
    plan: ["Payment approval", "Who received the change request?", "Who can confirm it with the supplier?", "Who is authorized to release the payment?"],
    action: "Explore security operations", href: "/solutions/security-operations",
  },
} as const satisfies Record<GreaterPhoenixCity["slug"], {
  title: string; topic: string; x: number; y: number; headline: string; lead: string; situation: string; plan: readonly string[]; action: string; href: string;
}>;

export function ValleyGuide({ slug, highlight }: { slug: string; highlight?: string }) {
  const guide = cityGuide[slug as keyof typeof cityGuide];
  if (guide) return <div className="local-work" data-city={slug} data-classification="EXAMPLE">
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

const handoff = [
  ["Project files", "The project lead opens the final copy from their own account."],
  ["Shared links", "The site owner reviews which outside accounts still have access."],
  ["Standing meetings", "The new organizer sends the next invitation."],
];

export function CityExample({ slug, city }: { slug: string; city: string }) {
  const example = cityGuide[slug as keyof typeof cityGuide];
  if (!example) return null;
  return (
    <article className="city-story" data-classification="EXAMPLE" aria-label={city + " example"}>
      <div className="city-story-copy">
        <h2>{example.headline}</h2>
        <p>{example.situation}</p>
        <Link className="de-local-link" href={example.href}>{example.action}<ArrowUpRight size={19} aria-hidden /></Link>
      </div>
      {slug === "chandler-az" && (
        <ol className="practice-day">
          <li><strong>Friday afternoon</strong>Have the manager approve the scheduling app and confirm which billing screens the receptionist needs.</li>
          <li><strong>Monday morning</strong>Try a test appointment at the new desk. Check that the schedule opens and the printer works.</li>
        </ol>
      )}
      {slug === "phoenix-az" && (
        <div className="branch-call">
          <p><strong>Example call from Downtown Phoenix</strong>“We can’t receive calls at the front desk. Can you check your line?”</p>
          <p><strong>North Phoenix</strong>“Our phones are ringing. We’ll let the IT lead know it’s just your office.”</p>
        </div>
      )}
      {slug === "mesa-az" && (
        <div className="restore-form">
          <h3>{example.plan[0]}</h3>
          <ol>{example.plan.slice(1).map(item => <li key={item}>{item}</li>)}</ol>
        </div>
      )}
      {slug === "gilbert-az" && (
        <div className="practice-trial">
          <strong>One test appointment, two offices</strong>
          <div><span>Book it in Gilbert</span><span>Check in at the new site</span><span>Verify the updated schedule in Gilbert</span></div>
        </div>
      )}
      {slug === "tempe-az" && (
        <ul className="handoff-record">
          {handoff.map(([item,check]) => <li key={item}><strong>{item}</strong>{check}</li>)}
        </ul>
      )}
      {slug === "scottsdale-az" && (
        <div className="approval-script">
          <blockquote>“We received a request to change the payment instructions. Can you confirm the change before we proceed?”</blockquote>
          <details>
            <summary>Questions for the person approving payment</summary>
            <ol>{example.plan.slice(1).map(item => <li key={item}>{item}</li>)}</ol>
          </details>
        </div>
      )}
    </article>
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
