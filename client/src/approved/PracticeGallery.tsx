import { useState } from "react";
import { ArrowRight, ChevronDown } from "lucide-react";

const practices = [
  ["Law firms", "law-firms", "law", "A settlement is due. The wire instructions just changed.", "See how a law firm verifies the request"],
  ["Accounting firms", "accounting-finance", "finance", "Tax season is over. Who still has access to client returns?", "Review a seasonal staff sign-off"],
  ["Healthcare practices", "healthcare", "health", "The waiting room is full and the schedule won’t open.", "Walk through a scheduling outage"],
  ["Real estate firms", "real-estate", "realty", "A buyer receives two different links for the same closing.", "Check the closing instructions"],
  ["Animal hospitals", "animal-hospitals", "veterinary", "The X-ray is ready, but it never reached the exam room.", "Follow the image through the clinic"],
  ["Nonprofits", "nonprofits", "volunteers", "The fundraiser ended. Volunteers can still open the guest list.", "Review an event closeout"],
  ["Professional services", "professional-services", "office", "A contractor needs one project folder. What else can they see?", "Check a project team’s access"],
] as const;

export function PracticeGallery() {
  const [choice, choose] = useState(0);
  const [industry, slug, photo, question, link] = practices[choice];
  return <section className="practice-gallery" id="industries" aria-labelledby="sector-heading">
    <div className="de-frame">
      <div className="practice-heading">
        <h2 id="sector-heading">Who we serve</h2>
        <a href="/industries">Explore all industries <ArrowRight size={18} aria-hidden /></a>
      </div>
      <div className="practice-spread">
        <div className="practice-index" role="group" aria-label="Select an industry">
          {practices.map(([name], index) =>
            <button key={name} type="button" aria-pressed={choice === index} aria-controls="practice-feature" onClick={() => choose(index)}>
              {name}<ArrowRight size={21} aria-hidden />
            </button>)}
        </div>
        <label className="practice-picker">
          <span className="sr-only">Select an industry</span>
          <select value={choice} aria-controls="practice-feature" onChange={e=>choose(Number(e.target.value))}>
            {practices.map(([name], index) => <option key={name} value={index}>{name}</option>)}
          </select>
          <ChevronDown size={22} aria-hidden />
        </label>
        <div id="practice-feature" aria-live="polite" aria-atomic="true">
          <a href={"/industries/" + slug} aria-label={industry + ". " + question + " " + link}>
            <img key={photo} alt="" loading="lazy" decoding="async" src={"/de-studio/practices/" + photo + ".webp"}/>
            <div>
              <p>{question}</p>
              <strong>{link} <ArrowRight size={19} aria-hidden /></strong>
            </div>
          </a>
        </div>
      </div>
    </div>
  </section>;
}
