import { ArrowDown, ChevronRight, Monitor, ScanLine, Server } from "lucide-react";
import type { Sector } from "./IndustryPage";

export function SectorPhoto({ id }: { id: Sector["id"] }) {
  return <img className="sector-photo" src={"/de-studio/sector-" + id + ".webp"} width={1200} height={800}
    loading={id === "accounting" || id === "veterinary" ? "lazy" : "eager"} alt="" />;
}

type Props = { sector: Sector; selectStep: (step: number) => void };

function EvidenceLinks({ sector, selectStep }: Props) {
  switch (sector.id) {
    case "accounting":
      return (
        <ul className="sector-roster">
          {sector.steps.map((step, i) => (
            <li key={step.owner}>
              <a href="#scenario" onClick={() => selectStep(i)}>
                <strong>{["Workpapers", "Sign-ins", "Equipment"][i]}</strong>
                <span>{step.owner}</span>
                <ChevronRight size={18} aria-hidden="true" />
              </a>
            </li>
          ))}
        </ul>
      );
    case "veterinary":
      return (
        <ol className="sector-study">
          {[ScanLine, Server, Monitor].map((Icon, i) => (
            <li key={i}>
              <a href="#scenario" onClick={() => selectStep(i)}>
                <Icon aria-hidden="true" size={32} strokeWidth={1.5} />
                <span>{["Imaging station", "Transfer queue", "Exam room"][i]}</span>
              </a>
            </li>
          ))}
        </ol>
      );
    default:
      return (
        <a className="sector-follow" href="#scenario" onClick={() => selectStep(0)}>
          {{
            law: "Follow the callback",
            healthcare: "Run the downtime drill",
            nonprofits: "Trace the guest list",
            property: "Check the second link",
          }[sector.id]}
          <ArrowDown size={18} aria-hidden="true" />
        </a>
      );
  }
}

export default function IndustryIntro({ sector, selectStep }: Props) {
  const { id, story } = sector;
  return (
    <article className={"sector-cover cover-" + id} data-testid="featured-industry-scenario" aria-labelledby="feature-title">
      {(id === "law" || id === "nonprofits" || id === "property") && <SectorPhoto id={id} />}
      <div className="sector-feature">
        <p className="sector-caption">Illustrative scenario</p>
        <h2 id="feature-title">{story.headline}</h2>
        <p>{story.lead}</p>
        {id === "healthcare" && (
          <ol className="clinic-agenda">
            <li><time dateTime="08:05">8:05 AM</time>Staff confirm the outage.</li>
            <li><time dateTime="08:10">8:10 AM</time>How can check-in continue?</li>
          </ol>
        )}
        <EvidenceLinks sector={sector} selectStep={selectStep} />
      </div>
    </article>
  );
}
