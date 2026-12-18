import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

const practices = [
  ["Law firms", "law-firms", "law", "Protecting client files and trust payments"],
  ["Accounting firms", "accounting-finance", "finance", "Keeping tax season on schedule"],
  ["Healthcare practices", "healthcare", "health", "Managing access to patient records"],
  ["Real estate firms", "real-estate", "realty", "Verifying changes to wire instructions"],
  ["Animal hospitals", "animal-hospitals", "veterinary", "Keeping treatment rooms connected"],
  ["Nonprofits", "nonprofits", "volunteers", "Managing volunteer and donor access"],
  ["Professional services", "professional-services", "office", "Sharing files across project teams"],
] as const;

export function PracticeGallery() {
  const rail = useRef<HTMLElement>(null);
  const [edges, setEdges] = useState({ first: true, last: false });
  useEffect(() => {
    const el = rail.current!;
    const measure = () => {
      const first = el.scrollLeft < 2;
      const last = el.scrollLeft + el.clientWidth >= el.scrollWidth - 2;
      setEdges(prev => prev.first === first && prev.last === last ? prev : { first, last });
    };
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    el.addEventListener("scroll", measure, { passive: true });
    return () => { observer.disconnect(); el.removeEventListener("scroll", measure); };
  }, []);
  function move(direction: number) {
    const el = rail.current!;
    const step = (el.children[1] as HTMLElement).offsetLeft - (el.children[0] as HTMLElement).offsetLeft;
    el.scrollBy({ left: step * direction, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  }
  return <section className="practice-gallery" id="industries" aria-labelledby="sector-heading">
    <div className="de-frame">
      <div className="practice-heading">
        <h2 id="sector-heading">Who we serve</h2>
        <a href="/industries">Explore all industries</a>
        <div className="practice-controls">
          <button aria-label="Previous industries" aria-controls="practice-rail" disabled={edges.first} onClick={() => move(-1)}><ChevronLeft /></button>
          <button aria-label="Next industries" aria-controls="practice-rail" disabled={edges.last} onClick={() => move(1)}><ChevronRight /></button>
        </div>
      </div>
      <nav ref={rail} id="practice-rail" aria-label="Industry guides">
        {practices.map(([title, slug, photo, topic]) => <a key={slug} href={"/industries/" + slug}>
          <img alt="" loading="lazy" decoding="async" src={"/de-studio/practices/" + photo + ".webp"}/>
          <span>{title}</span><small>{topic}</small>
        </a>)}
      </nav>
    </div>
  </section>;
}
