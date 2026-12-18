import { useState } from "react";
import { Link } from "wouter";
import { ClipboardList, History } from "lucide-react";
import { resourcesByType } from "@/data/resourceRegistry";
import { useSEO } from "@/hooks/useSEO";
import { ResourceFrame } from "./ResourceFrame";
import "./documents.css";

const topics: Record<string, string> = {
  "cyber-risk-assessment-sample": "Which finding gets fixed first?",
  "compliance-risk-reports-overview": "What records will we need for a review?",
  "sample-quarterly-business-review": "What changed this quarter?",
  "security-readiness-checklist": "Review employee access, email and device protection.",
  "backup-bcdr-checklist": "Identify critical files, restore owners and recovery priorities.",
};

export default function DocumentIndex({ type }: { type: "checklist" | "report" }) {
  const isReport = type === "report";
  const category = isReport ? "Reports" : "Checklists";
  const list = resourcesByType(type);
  const [selected, setSelected] = useState(0);
  const current = list[selected];
  const heading = isReport ? "What will the report tell you?" : "Run a check with your team.";
  useSEO({title:"IT " + category, description: heading, canonical: "/resources/" + category.toLowerCase()});
  return <ResourceFrame page={category}>
    <section className="document-chooser">
      <h1>{heading}</h1>
      {isReport ? <div className="report-chooser">
        <div role="group" aria-label="Choose a reporting question">
          {list.map((item, i) => <button key={item.slug} aria-pressed={selected === i} onClick={()=>setSelected(i)}>
            {topics[item.slug] ?? item.title}
          </button>)}
        </div>
        <div aria-live="polite">
          <span>Report preview · PDF available</span>
          <h2>{current.title}</h2>
          <Link href={current.route}>See what’s inside</Link>
        </div>
      </div> : <>
        {list.map(item => <Link className="checklist-choice" key={item.slug} href={item.route}>
          {item.slug.includes('backup') ? <History aria-hidden /> : <ClipboardList aria-hidden />}
          <div><h2>{item.title}</h2><p>{topics[item.slug]}</p></div>
          <span>Open checklist</span>
        </Link>)}
        <p>Prefer an interactive review? <Link href="/resources/security-checklist">Start the security checklist</Link></p>
      </>}
    </section>
  </ResourceFrame>;
}
