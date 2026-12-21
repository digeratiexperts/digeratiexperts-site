import { useCallback, useEffect, useRef, useState } from "react";
import {

  solutionScenarios,
  type ScenarioGroupId,
  type SolutionScenario,
} from "@/data/solutionScenarios";
import { curatedSolutionFamilies } from "@/data/curatedSolutions";

export const DESCRIBE_OWN = "describe-own";
export const DE_PHONE_DISPLAY = "(480) 896-0033";
export const DE_PHONE_HREF = "tel:+14808960033";

const FILTERS: { id: ScenarioGroupId | "all"; label: string }[] = [
  { id: "all", label: "All" },
  { id: "now", label: "Something just happened" },
  { id: "change", label: "Growing or changing" },
  { id: "prove", label: "Prove it or keep up" },
];

const GROUP_PILL: Record<ScenarioGroupId, string> = {
  now: "Something just happened",
  change: "We're growing or changing",
  prove: "We have to prove it or keep up",
};

export function familyLabel(id: string): string {
  return curatedSolutionFamilies.find((f) => f.id === id)?.label ?? id;
}

type Props = {
  heading?: string;
  selected: string[];
  customReason: string;
  onToggle: (scenario: SolutionScenario) => void;
  onToggleCustom: () => void;
  onCustomReason: (text: string) => void;

};

/**
 * Horizontal-scrolling white reason cards ("Choose a starting point"), brought
 * back from the earlier Business Needs Store. Desktop gets < > arrows; phones
 * swipe with scroll snap and the next card peeking in from the right.
 */
export default function StoreReasonRail({
  heading = "Or pick the reason you need something",
  selected,
  customReason,
  onToggle,
  onToggleCustom,
  onCustomReason,
}: Props) {
  const [filter, setFilter] = useState<ScenarioGroupId | "all">("all");
  const trackRef = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ start: true, end: false });
  const [active, setActive] = useState(0);

  const scenarios = filter === "all" ? solutionScenarios : solutionScenarios.filter((s) => s.group === filter);
  const urgentPicked = selected.some((id) => solutionScenarios.find((s) => s.id === id)?.group === "now");
  const customOpen = selected.includes(DESCRIBE_OWN);

  const sync = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    setEdges({
      start: el.scrollLeft < 4,
      end: el.scrollWidth - el.scrollLeft - el.clientWidth < 4,
    });
    const cards = Array.from(el.children) as HTMLElement[];
    let best = 0;
    let bestDist = Infinity;
    cards.forEach((c, i) => {
      const d = Math.abs(c.offsetLeft - el.offsetLeft - el.scrollLeft);
      if (d < bestDist) {
        bestDist = d;
        best = i;
      }
    });
    setActive(best);
  }, []);

  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    sync();
    el.addEventListener("scroll", sync, { passive: true });
    window.addEventListener("resize", sync);
    return () => {
      el.removeEventListener("scroll", sync);
      window.removeEventListener("resize", sync);
    };
  }, [sync, filter]);

  const page = (dir: -1 | 1) => {
    const el = trackRef.current;
    if (!el) return;
    const card = el.firstElementChild as HTMLElement | null;
    const step = card ? (card.offsetWidth + 14) * 2 : el.clientWidth * 0.8;
    el.scrollBy({ left: dir * step, behavior: "smooth" });
  };

  const chooseFilter = (id: ScenarioGroupId | "all") => {
    setFilter(id);
    trackRef.current?.scrollTo({ left: 0 });
  };

  const total = scenarios.length + 1;

  return (
    <section className="de-reason" aria-label="Reasons you need something" data-testid="store-reason-rail">
      <div className="de-reason-head">
        <div className="de-reason-title-wrap">
          <p className="de-reason-kicker">Choose a starting point</p>
          <h2 className="de-reason-title">{heading}</h2>
        </div>
        <div className="de-reason-arrows">
          <button type="button" className="de-reason-arrow" aria-label="Previous reasons" disabled={edges.start} onClick={() => page(-1)}>
            &#8249;
          </button>
          <button type="button" className="de-reason-arrow" aria-label="Next reasons" disabled={edges.end} onClick={() => page(1)} data-testid="reason-next">
            &#8250;
          </button>
        </div>
      </div>

      <div className="de-reason-filters" role="group" aria-label="Filter reasons">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            className={"de-reason-filter" + (filter === f.id ? " is-active" : "")}
            aria-pressed={filter === f.id}
            onClick={() => chooseFilter(f.id)}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div
        className="de-reason-track"
        ref={trackRef}
        tabIndex={0}
        role="list"
        aria-label="Swipe sideways to pick the reason you need something"
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") {
            e.preventDefault();
            page(1);
          } else if (e.key === "ArrowLeft") {
            e.preventDefault();
            page(-1);
          }
        }}
      >
        {scenarios.map((s) => {
          const on = selected.includes(s.id);
          return (
            <article
              key={s.id}
              role="listitem"
              className={"de-reason-card" + (on ? " is-selected" : "")}
              data-testid={`reason-card-${s.id}`}
            >
              <div className="de-reason-card-top">
                <span className={"de-reason-pill is-" + s.group}>{GROUP_PILL[s.group]}</span>
                <span className="de-reason-check" aria-hidden="true">{on ? "✓" : ""}</span>
              </div>
              <h3 className="de-reason-card-title">{s.title}</h3>
              <p className="de-reason-card-text">{s.pressure}</p>
              <div className="de-reason-tags">
                {s.familyIds.map((fid) => (
                  <span key={fid} className="de-reason-tag">{familyLabel(fid)}</span>
                ))}
              </div>
              <button
                type="button"
                className={"de-reason-add" + (on ? " is-on" : "")}
                aria-pressed={on}
                onClick={() => onToggle(s)}
                data-testid={`reason-add-${s.id}`}
              >
                {on ? "✓ Added to Your Build" : "+ Add to Your Build"}
              </button>
            </article>
          );
        })}
        <article
          role="listitem"
          className={"de-reason-card is-custom" + (customOpen ? " is-selected" : "")}
          data-testid="reason-card-describe-own"
        >
          <div className="de-reason-card-top">
            <span className="de-reason-pill">Something else</span>
            <span className="de-reason-check" aria-hidden="true">{customOpen ? "✓" : ""}</span>
          </div>
          <h3 className="de-reason-card-title">Describe your own</h3>
          {customOpen ? (
            <textarea
              className="de-reason-custom-input"
              aria-label="Describe what you need to solve"
              placeholder="In a sentence or two, what are you trying to solve?"
              value={customReason}
              maxLength={400}
              onChange={(e) => onCustomReason(e.target.value)}
            />
          ) : (
            <p className="de-reason-card-text">Tell us in your own words what you want handled. DE reads every note.</p>
          )}
          <button
            type="button"
            className={"de-reason-add" + (customOpen ? " is-on" : "")}
            aria-pressed={customOpen}
            onClick={onToggleCustom}
          >
            {customOpen ? "✓ Added to Your Build" : "+ Describe it"}
          </button>
        </article>
      </div>

      <div className="de-reason-foot">
        <div className="de-reason-dots" aria-hidden="true">
          {Array.from({ length: total }).map((_, i) => (
            <span key={i} className={"de-reason-dot" + (i === active ? " is-active" : "")} />
          ))}
        </div>
        <span className="de-reason-hint">Swipe sideways to see all {solutionScenarios.length} reasons &rarr;</span>
        {urgentPicked && (
          <span className="de-reason-urgent" data-testid="reason-urgent">
            Happening right now? Call{" "}
            <a href={DE_PHONE_HREF}>{DE_PHONE_DISPLAY}</a>
          </span>
        )}
      </div>
    </section>
  );
}
