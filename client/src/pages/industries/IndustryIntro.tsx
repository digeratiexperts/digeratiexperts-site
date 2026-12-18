import { CalendarDays, ChevronRight, FolderClosed, Mail, Monitor, ScanLine, Server } from "lucide-react";
import type { Sector } from "./IndustryPage";

export function SectorPhoto({ id }: { id: Sector["id"] }) {
  return <img className="sector-photo" src={"/de-studio/sector-" + id + ".webp"} width={1200} height={800}
    loading={id === "accounting" || id === "veterinary" ? "lazy" : "eager"} alt="" />;
}

type Props = { sector: Sector; selectStep: (step: number) => void };

export default function IndustryIntro({ sector, selectStep }: Props) {
  switch (sector.id) {
    case "law":
      return (
        <figure className="sector-cover sector-matter">
          <SectorPhoto id="law" />
          <figcaption>
            <a href="#scenario" onClick={() => selectStep(0)}>
              <span><Mail size={18} aria-hidden="true" />Example settlement email</span>
              <q>Please use the revised wire instructions for today’s transfer.</q>
              <strong>Verify the change <ChevronRight size={18} aria-hidden="true" /></strong>
            </a>
          </figcaption>
        </figure>
      );
    case "accounting":
      return (
        <div className="sector-cover sector-roster">
          <p><FolderClosed aria-hidden="true" /> Tax season</p>
          <h2>Seasonal staff sign-off</h2>
          <p>Pick the record you need to close.</p>
          <ul>
            {sector.steps.map((step, i) => (
              <li key={step.owner}>
                <a href="#scenario" onClick={() => selectStep(i)}>
                  <strong>{["Returns", "Sign-ins", "Equipment"][i]}</strong>
                  <span>{step.owner}</span>
                  <ChevronRight size={18} aria-hidden="true" />
                </a>
              </li>
            ))}
          </ul>
        </div>
      );
    case "healthcare":
      return (
        <figure className="sector-cover sector-clinic">
          <div className="clinic-agenda">
            <header><CalendarDays size={21} aria-hidden />Morning appointments <span>Practice drill</span></header>
            <ol>
              <li><time>8:00 AM</time><span>Patients arrive</span></li>
              <li><time>8:05 AM</time><span>Schedule unavailable</span></li>
              <li><time>8:10 AM</time><span>How does check-in continue?</span></li>
            </ol>
          </div>
          <figcaption>
            <a href="#scenario" onClick={() => selectStep(0)}>
              <span>Run a scheduling outage drill</span>
              <ChevronRight size={20} aria-hidden="true" />
            </a>
          </figcaption>
        </figure>
      );
    case "nonprofits":
      return (
        <figure className="sector-cover sector-event">
          <SectorPhoto id="nonprofits" />
          <figcaption>
            <strong>After the last volunteer leaves</strong>
            <p>Follow the guest list from check-in to donor follow-up.</p>
            <a href="#scenario" onClick={() => selectStep(0)}>Explore an event closeout</a>
          </figcaption>
        </figure>
      );
    case "property":
      return (
        <figure className="sector-cover sector-closing">
          <SectorPhoto id="property" />
          <figcaption><a href="#scenario" onClick={() => selectStep(0)}>Example · Verifying a closing link <ChevronRight size={18} aria-hidden="true" /></a></figcaption>
        </figure>
      );
    case "veterinary":
      return (
        <div className="sector-cover sector-study">
          <h2>Where did the X-ray go?</h2>
          <p>Choose a point in this example to see who checks it.</p>
          <ol>
            {[ScanLine, Server, Monitor].map((Icon, i) => (
              <li key={i}>
                <a href="#scenario" onClick={() => selectStep(i)}>
                  <Icon aria-hidden="true" size={34} strokeWidth={1.5} />
                  <span>{["Imaging station", "Transfer queue", "Exam room"][i]}</span>
                </a>
              </li>
            ))}
          </ol>
        </div>
      );
  }
}
