import { useRef } from "react";
import { Link, useSearchParams } from "wouter";
import { ArrowRight, ChevronDown, LayoutGrid, List, Mail, Search, X } from "lucide-react";
import { blogs, blogBodies, type BlogItem } from "@/data/resourceRegistry";
import ebookCover from "@/assets/images/ebook-defending-digital-realm-cover.webp";
import { JournalCover } from "./JournalCover";
import "./JournalIndex.css";

const topics = ["All", ...new Set(blogs.map(post => post.category).sort())];
const newest = [...blogs].sort((a, b) => b.date.localeCompare(a.date));
const dateFormat = new Intl.DateTimeFormat("en-US", {
  month: "short", day: "numeric", year: "numeric", timeZone: "UTC",
});

// Write a short deck for the index, without changing the post or SEO summaries.
const decks: Record<string, string> = {
  "what-a-cyber-risk-assessment-finds-before-attackers-do":
    "Who still has admin access? Which devices are missing from inventory? A review of everyday IT decisions can uncover the risks that matter most.",
  "multilayer-ransomware-defense-arizona-businesses":
    "Follow the path from a suspicious email to a locked file server and see where your defenses can interrupt it.",
  "can-ransomware-encrypt-your-backups":
    "A backup can be vulnerable to the same account that manages your network. Find out what to check before you need a restore.",
  "first-24-hours-after-ransomware-attack":
    "Decide who makes the first call, how to contain the damage and when to start recovery.",
  "why-mfa-alone-does-not-stop-ransomware":
    "A successful sign-in is only one part of the story. What can that account access once it gets in?",
  "email-security-more-than-spam-filtering":
    "A fake invoice can look convincing enough to pass a spam filter. Check how your business handles impersonation and phishing.",
  "arizona-smb-cybersecurity-checklist":
    "Start with the accounts, devices, mailboxes and backups your team relies on every day.",
  "cyber-insurance-requirements-small-businesses":
    "See what evidence to gather about account protection, training and recovery before your next renewal.",
  "managed-it-pricing-phoenix-chandler":
    "Compare quotes across people, devices and locations, including work that may fall outside the monthly fee.",
  "managed-it-vs-break-fix-it":
    "The repair bill is easy to count. Lost work and repeat incidents change the calculation.",
  "co-managed-it-vs-hiring-another-it-employee":
    "Decide whether your team needs more hours, specialist expertise or coverage during absences.",
  "standalone-it-services-vs-full-managed-it-ownership":
    "Compare buying a single service with having someone take responsibility for IT across the business.",
  "questions-before-switching-it-providers":
    "Before the handoff, confirm who controls your accounts, licenses, documentation and backups.",
  "shadow-ai-is-the-new-shadow-it":
    "Find out where staff use unapproved AI tools and what company information goes into them.",
  "chatgpt-copilot-gemini-claude-business-data-security":
    "Set ground rules for prompts, client documents and human review before your team shares sensitive information.",
  "hipaa-cmmc-nist-cyber-insurance-managed-it-discipline":
    "Connect the work of managing accounts, devices and backups to the evidence a reviewer may request.",
};

function Story({ post, journalReturn, lead = false }: {
  post: BlogItem;
  journalReturn: string;
  lead?: boolean;
}) {
  const body = blogBodies[post.slug];
  const Heading = lead ? "h2" : "h3";
  return (
    <Link
      className={lead ? "ji-story ji-lead" : "ji-story"}
      href={`/resources/blog/${post.slug}`}
      state={{ journalReturn }}
      data-testid={`card-post-${post.slug}`}
    >
      <div className="ji-cover"><JournalCover slug={post.slug} fallback={post.coverImage} /></div>
      <div className="ji-copy">
        <p className="ji-topic">{lead && <b>Latest</b>}{post.category}</p>
        <Heading>{post.title}</Heading>
        <p className="ji-deck">{decks[post.slug] || post.excerpt}</p>
        <p className="ji-date">
          <time dateTime={post.date}>{dateFormat.format(new Date(post.date))}</time>
          <span aria-hidden="true">·</span>
          {body?.overviewReadTime ?? body?.readTime}
        </p>
        {lead && <span className="ji-read">Read the article <ArrowRight size={20} aria-hidden /></span>}
      </div>
    </Link>
  );
}

export default function JournalIndex() {
  const [params, setParams] = useSearchParams();
  const search = useRef<HTMLInputElement>(null);
  const topic = topics.find(name => name === params.get("topic")) ?? "All";
  const query = params.get("q") ?? "";
  const compact = params.get("layout") === "list";
  const hasFilters = topic !== "All" || !!query.trim();
  const terms = query.trim().toLowerCase().split(/\s+/);
  const matches = newest.filter(post => {
    const text = [post.title, post.category, post.excerpt, decks[post.slug], post.seoDescription]
      .join(" ").toLowerCase();
    return terms.every(word => text.includes(word));
  });
  const results = matches.filter(post => topic === "All" || post.category === topic);
  const lead = !compact && !hasFilters && results.length > 1 ? results[0] : null;
  const visible = lead ? results.slice(1) : results;
  const journalReturn = "/resources/blog" + (params.size ? "?" + params.toString() : "");

  function update(changes: Partial<Record<"topic" | "q" | "layout", string>>) {
    const next = new URLSearchParams(params);
    for (const [key, value] of Object.entries(changes)) {
      if (value && !(key === "topic" && value === "All")) next.set(key, value);
      else next.delete(key);
    }
    setParams(next, { replace: true });
  }

  const choices = topics.map(name => ({
    name,
    label: name === "All" ? "All articles" : name,
    count: name === "All" ? matches.length : matches.filter(post => post.category === name).length,
  }));

  return (
    <>
      <header className="ji-mast de-nav-clear">
        <div className="ji-shell">
          <div className="ji-heading">
            <div>
              <h1><span className="ji-the">The </span>Digerati Experts <span className="ji-accent">Journal</span></h1>
              <p>Managed IT and cybersecurity for Arizona businesses.</p>
            </div>
            <div role="search" aria-label="Journal" className="ji-search">
              <Search aria-hidden size={19} />
              <input
                ref={search}
                type="search"
                aria-label="Search the Journal"
                placeholder="Search articles and topics"
                data-testid="input-blog-search"
                value={query}
                onChange={event => update({ q: event.target.value })}
              />
              {query && (
                <button type="button" aria-label="Clear search" onClick={() => {
                  update({ q: "" });
                  search.current?.focus();
                }}>
                  <X size={19} aria-hidden />
                </button>
              )}
            </div>
          </div>
          <div className="ji-bar">
            <nav aria-label="Article categories" data-testid="filter-categories">
              {choices.map(({ name, label, count }) => (
                <button key={name} type="button" aria-pressed={topic === name}
                  onClick={() => update({ topic: name })}
                  data-testid={`button-filter-${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`}
                >
                  {label} <span>{count}</span>
                </button>
              ))}
            </nav>
            <div className="ji-picker">
              <select aria-label="Article category" value={topic} onChange={event => update({ topic: event.target.value })}>
                {choices.map(({ name, label, count }) => (
                  <option key={name} value={name}>{label} ({count})</option>
                ))}
              </select>
              <ChevronDown aria-hidden size={18} />
            </div>
            <a href="#newsletter" data-testid="button-subscribe"><Mail size={17} aria-hidden />Subscribe</a>
          </div>
        </div>
      </header>

      <section className="ji-body" aria-label="Journal articles">
        <div className="ji-shell">
          {lead && <Story post={lead} journalReturn={journalReturn} lead />}
          <div className="ji-tools">
            <h2 aria-live="polite">
              {hasFilters
                ? `${results.length} ${results.length === 1 ? "article" : "articles"}`
                : lead ? "More articles" : "All articles"}
            </h2>
            {hasFilters && <button type="button" className="ji-reset" data-testid="button-clear-filters"
              onClick={() => { update({ q: "", topic: "" }); search.current?.focus(); }}>
              Clear filters
            </button>}
            <div role="group" aria-label="Article layout" className="ji-layout">
              <button aria-label="Grid view" title="Grid view" aria-pressed={!compact} type="button" onClick={() => update({ layout: "" })}>
                <LayoutGrid aria-hidden size={19} />
              </button>
              <button aria-label="List view" title="List view" aria-pressed={compact} type="button" onClick={() => update({ layout: "list" })}>
                <List aria-hidden size={21} />
              </button>
            </div>
          </div>
          {visible.length ? (
            <ol className={compact ? "ji-list" : "ji-grid"}>
              {visible.map(post => (
                <li key={post.slug}><Story post={post} journalReturn={journalReturn} /></li>
              ))}
            </ol>
          ) : (
            <p className="ji-empty" data-testid="text-no-posts">No articles match. Try a different search or choose another topic.</p>
          )}

          {!hasFilters && (
            <Link href="/resources/ebook/defending-digital-realm" className="ji-book" data-testid="card-featured-ebook">
              <img src={ebookCover} loading="lazy" decoding="async" alt="" />
              <div>
                <p className="ji-topic">Free ebook</p>
                <h2>Defending the Digital Realm</h2>
                <p className="ji-deck">A guide to identifying and prioritizing cyber risks in your business.</p>
                <span className="ji-read">Read the ebook <ArrowRight size={18} aria-hidden /></span>
              </div>
            </Link>
          )}
        </div>
      </section>
    </>
  );
}
