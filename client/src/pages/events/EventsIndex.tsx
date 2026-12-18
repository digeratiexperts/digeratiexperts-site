/** Only confirmed or completed public events are eligible for this calendar. */
import { Link } from "wouter";
import { MegaMenu } from "@/components/MegaMenu";
import { DigeratiEnhancedFooterSection } from "@/pages/sections/DigeratiEnhancedFooterSection";
import { Breadcrumbs, Container } from "@/components/site/chapters";
import { useSEO } from "@/hooks/useSEO";
import { CAMPAIGNS } from "@/data/campaigns";
import {
  DE_EVENT_SESSIONS,
  DE_EVENT_TIME_ZONE,
  isPublic,
  sessionEnd,
  sessionStart,
  upcomingSessions,
  type DeEventSession,
} from "@/data/deEvents";
import "./sessions.css";

const tz = { timeZone: DE_EVENT_TIME_ZONE } as const;
const clock = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit", ...tz });

function Listing({ session, past }: { session: DeEventSession; past: boolean }) {
  const start = sessionStart(session);
  const campaign = CAMPAIGNS.find(c => c.slug === session.campaign);
  return (
    <li>
      <Link href={`/events/${session.slug}`}>
        <time dateTime={session.start}>
          <strong>{start.toLocaleDateString("en-US",{ month:"short", day:"numeric", ...tz })}</strong>
          <span>{start.toLocaleDateString("en-US", { weekday:"long", year:"numeric", ...tz })}</span>
        </time>
        <div>
          <p>{session.format} · {clock.format(start)} – {clock.format(sessionEnd(session))} Arizona time</p>
          <h3>{session.title}</h3>
          <p>{session.summary}</p>
          {campaign && !past && <p>{campaign.offerName}</p>}
        </div>
        <span>{past ? "Agenda and exercise" : "Details and registration"}</span>
      </Link>
    </li>
  );
}

export default function EventsIndex() {
  const now = new Date();
  const sessions = upcomingSessions(now);
  const past = DE_EVENT_SESSIONS.filter(s => isPublic(s) && sessionEnd(s) <= now)
    .sort((a,b) => sessionStart(b).getTime() - sessionStart(a).getTime());
  useSEO({
    title: "Live Sessions and Webinars | Digerati Experts",
    description:
      "Free live sessions from Digerati Experts on cyber insurance readiness, invoice fraud, ransomware recovery and co-managed IT. All times Arizona.",
    canonical: "/events",
    noIndex: sessions.length === 0,
  });

  return (
    <>
      <MegaMenu />
      <main id="main-content" tabIndex={-1} className="session-calendar de-nav-clear">
        <Container>
          <Breadcrumbs tone="paper" items={[{label:"Live sessions"}]} />
          <header>
            <h1>Live sessions</h1>
            <p>Free workshops for Arizona businesses. Revisit an agenda or try a short exercise with your team.</p>
          </header>
          <section aria-labelledby="events-upcoming">
            <h2 id="events-upcoming">Upcoming sessions</h2>
            {sessions.length ? (
              <ul>{sessions.map(s => <Listing session={s} key={s.slug} past={false}/>)}</ul>
            ) : (
              <div className="session-enquiry">
                <p>No sessions are scheduled right now.</p>
                <Link href="/resources/videos">Explore training topics</Link>
                <Link href="/contact">Ask about the next session</Link>
              </div>
            )}
          </section>
          {past.length > 0 && (
            <section aria-labelledby="events-past">
              <h2 id="events-past">Past sessions</h2>
              <ul>{past.map(s => <Listing session={s} key={s.slug} past/>)}</ul>
            </section>
          )}
        </Container>
      </main>
      <DigeratiEnhancedFooterSection />
    </>
  );
}
