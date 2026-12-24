import { useEffect, useMemo, useState } from "react";
import { BookOpen, CheckCircle2, ChevronDown, Circle, Clock, Layers } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import { Callout, EmptyState, Panel, StatTile, Token } from "@/components/portal/ui";

export type BackupStatus = "available" | "coming_soon";

type ListItem = { text: string; lessonId: string | null };
type StatusItem = { title: string; status: BackupStatus; lessonId: string | null };

export type BackupBlock =
  | { type: "p"; text: string }
  | { type: "ul"; items: ListItem[] }
  | { type: "ol"; items: ListItem[] }
  | { type: "status"; items: StatusItem[] }
  | { type: "quiz"; items: Array<{ q: string; a: string }> };

export type BackupLesson = {
  id: string;
  kind: "lesson" | "overview";
  moduleId: string;
  moduleTitle: string;
  title: string;
  minutes: number;
  status: BackupStatus;
  sections: Array<{ heading: string; blocks: BackupBlock[] }>;
};

export type BackupTrack = {
  id: string;
  title: string;
  tagline: string;
  modules: Array<{ id: string; title: string; overviewId: string | null; lessonIds: string[] }>;
  lessons: BackupLesson[];
  counts: { lessons: number; available: number; comingSoon: number; overviews: number };
};

type StatusFilter = "all" | BackupStatus;

/** Renders **bold** markers from the lesson text without any HTML injection. */
function RichText({ text }: { text: string }) {
  const parts = text.split(/\*\*(.+?)\*\*/g);
  return (
    <>
      {parts.map((part, i) =>
        i % 2 === 1 ? (
          <strong key={i} className="font-semibold text-foreground">
            {part}
          </strong>
        ) : (
          <span key={i}>{part}</span>
        ),
      )}
    </>
  );
}

function StatusBadge({ status }: { status: BackupStatus }) {
  return status === "coming_soon" ? (
    <Token label="Coming soon" tone="warn" className="px-1.5 py-0 text-[10px]" />
  ) : (
    <Token label="Available" tone="ok" className="px-1.5 py-0 text-[10px]" />
  );
}

function LessonLink({ id, onOpen, children }: { id: string | null; onOpen: (id: string) => void; children: React.ReactNode }) {
  if (!id) return <>{children}</>;
  return (
    <button
      type="button"
      onClick={() => onOpen(id)}
      className="pt-link text-left font-medium underline-offset-2 hover:underline focus-visible:underline focus-visible:outline-none"
    >
      {children}
    </button>
  );
}

function QuizItem({ q, a, index }: { q: string; a: string; index: number }) {
  const [open, setOpen] = useState(false);
  return (
    <li className="rounded-lg border border-border bg-card">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex w-full items-start gap-3 px-3 py-2.5 text-left text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <span className="pt-num grid h-6 w-6 shrink-0 place-items-center rounded-full border border-border bg-muted text-xs font-semibold">
          {index + 1}
        </span>
        <span className="flex-1 pt-0.5 font-medium leading-snug">{q}</span>
        <ChevronDown className={cn("mt-1 h-4 w-4 shrink-0 text-muted-foreground transition-transform", open && "rotate-180")} aria-hidden="true" />
      </button>
      {open && (
        <p className="border-t border-border px-3 py-2.5 pl-12 text-sm leading-relaxed text-muted-foreground">
          <span className="font-semibold text-foreground">Answer: </span>
          <RichText text={a} />
        </p>
      )}
    </li>
  );
}

export function BackupContinuityTrack({
  track,
  progress,
  onToggleDone,
}: {
  track: BackupTrack;
  progress: Record<string, boolean>;
  onToggleDone: (id: string) => void;
}) {
  const [filter, setFilter] = useState<StatusFilter>("all");
  const [activeId, setActiveId] = useState<string | null>(null);

  const byId = useMemo(() => new Map(track.lessons.map((l) => [l.id, l])), [track]);
  const active = (activeId && byId.get(activeId)) || track.lessons[0] || null;

  const trackLessons = track.lessons.filter((l) => l.kind === "lesson");
  const doneCount = trackLessons.filter((l) => progress[l.id]).length;
  const pct = trackLessons.length ? Math.round((doneCount / trackLessons.length) * 100) : 0;

  const openLesson = (id: string) => {
    setActiveId(id);
    if (filter !== "all") {
      const target = byId.get(id);
      if (target && target.kind === "lesson" && target.status !== filter) setFilter("all");
    }
    if (typeof window !== "undefined" && window.innerWidth < 1024) {
      document.getElementById("backup-lesson-reader")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  useEffect(() => {
    if (!activeId && track.lessons[0]) setActiveId(track.lessons[0].id);
  }, [track, activeId]);

  const filters: Array<{ key: StatusFilter; label: string; count: number }> = [
    { key: "all", label: "All lessons", count: track.counts.lessons },
    { key: "available", label: "Available", count: track.counts.available },
    { key: "coming_soon", label: "Coming soon", count: track.counts.comingSoon },
  ];

  const chipClass = (on: boolean) =>
    cn(
      "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
      on ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-muted-foreground hover:bg-accent hover:text-foreground",
    );

  return (
    <div className="space-y-4">
      <Panel
        id="backup-track"
        title={track.title}
        description={track.tagline}
        actions={<Token label={`${track.modules.length} modules`} />}
      >
        <div className="space-y-4">
          <section className="grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label="Track summary">
            <StatTile label="Available now" value={track.counts.available} suffix="lessons" tone="ok" />
            <StatTile label="Coming soon" value={track.counts.comingSoon} suffix="lessons" tone="info" hint="previews of upcoming topics" />
            <StatTile label="Completed" value={doneCount} suffix={`/${trackLessons.length}`} hint="marked on this device" tone={doneCount > 0 ? "ok" : "neutral"} />
            <StatTile label="Track progress" value={pct} suffix="%" hint="your progress" />
          </section>
          <Progress value={pct} className="h-2" aria-label="Backup and continuity track progress" />
          <p className="text-xs leading-relaxed text-muted-foreground">
            Lessons marked <span className="font-medium text-foreground">Coming soon</span> explain the topic and what to ask
            any provider. The Digerati Experts capability each one describes is not available yet, and each lesson says what DE
            does today.
          </p>
        </div>
      </Panel>

      <div role="group" aria-label="Filter by availability" className="-mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1 lg:mx-0 lg:flex-wrap lg:px-0 lg:pb-0">
        {filters.map((f) => (
          <button key={f.key} type="button" aria-pressed={filter === f.key} className={chipClass(filter === f.key)} onClick={() => setFilter(f.key)}>
            {f.label}
            <span className={cn("pt-num rounded-full px-1.5 text-[10px]", filter === f.key ? "bg-white/20" : "bg-muted")}>{f.count}</span>
          </button>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <Panel id="backup-modules" title="Modules" description="Pick a module overview or a lesson." flush>
            <div className="max-h-[720px] overflow-auto">
              {track.modules.map((m, mi) => {
                const overview = m.overviewId ? byId.get(m.overviewId) : undefined;
                const lessons = m.lessonIds
                  .map((id) => byId.get(id))
                  .filter((l): l is BackupLesson => !!l)
                  .filter((l) => filter === "all" || l.status === filter);
                if (lessons.length === 0) return null;
                return (
                  <section key={m.id} aria-labelledby={`backup-module-${m.id}`} className="border-b border-border last:border-b-0">
                    <h3 id={`backup-module-${m.id}`} className="flex items-center gap-2 bg-muted/40 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                      <span className="pt-num">{String(mi + 1).padStart(2, "0")}</span>
                      {m.title}
                    </h3>
                    <ul className="divide-y divide-border">
                      {overview && filter === "all" && (
                        <li>
                          <button
                            type="button"
                            onClick={() => setActiveId(overview.id)}
                            aria-current={active?.id === overview.id ? "true" : undefined}
                            className={cn(
                              "flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-accent/60 focus-visible:bg-accent/60 focus-visible:outline-none",
                              active?.id === overview.id && "bg-accent/60",
                            )}
                          >
                            <BookOpen className="pt-link mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                            <span className="min-w-0">
                              <span className="block text-sm font-medium leading-snug">Module overview</span>
                              <span className="mt-0.5 block text-xs text-muted-foreground">Short guide for owners and leaders</span>
                            </span>
                          </button>
                        </li>
                      )}
                      {lessons.map((lesson) => {
                        const done = !!progress[lesson.id];
                        const selected = active?.id === lesson.id;
                        return (
                          <li key={lesson.id}>
                            <button
                              type="button"
                              onClick={() => setActiveId(lesson.id)}
                              aria-current={selected ? "true" : undefined}
                              className={cn(
                                "flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-accent/60 focus-visible:bg-accent/60 focus-visible:outline-none",
                                selected && "bg-accent/60",
                              )}
                            >
                              <span className="mt-0.5 shrink-0">
                                {done ? (
                                  <CheckCircle2 className="pt-ink pt-tone-ok h-4 w-4" aria-label="Completed" />
                                ) : (
                                  <Circle className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                                )}
                              </span>
                              <span className="min-w-0 flex-1">
                                <span className="block text-sm font-medium leading-snug">{lesson.title}</span>
                                <span className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                                  <span className="pt-num inline-flex items-center gap-1">
                                    <Clock className="h-3 w-3" aria-hidden="true" />
                                    {lesson.minutes} min
                                  </span>
                                  {lesson.status === "coming_soon" && <StatusBadge status={lesson.status} />}
                                </span>
                              </span>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </section>
                );
              })}
            </div>
          </Panel>
        </div>

        <div className="lg:col-span-8" id="backup-lesson-reader">
          {active ? (
            <Panel
              id="backup-active-lesson"
              title={active.title}
              description={active.kind === "overview" ? `${active.moduleTitle} · Module overview` : active.moduleTitle}
              actions={
                <span className="flex items-center gap-2">
                  {active.kind === "lesson" && <StatusBadge status={active.status} />}
                  <Token label={`${active.minutes} min`} />
                </span>
              }
            >
              <div className="space-y-6">
                {active.kind === "lesson" && active.status === "coming_soon" && (
                  <Callout tone="warn" title="Coming soon">
                    This topic is a preview. The Digerati Experts capability it describes is not available yet. The section
                    "How DE handles it today" explains what DE does now.
                  </Callout>
                )}

                {active.sections.map((section) => (
                  <section key={section.heading} className="space-y-2.5">
                    <h4 className="text-sm font-semibold">{section.heading}</h4>
                    {section.blocks.map((block, bi) => {
                      if (block.type === "p") {
                        const isDeToday = section.heading === "How DE handles it today" || section.heading === "Where DE is today";
                        return isDeToday ? (
                          <Callout key={bi} tone="info" title="What DE does today">
                            <RichText text={block.text} />
                          </Callout>
                        ) : (
                          <p key={bi} className="text-sm leading-relaxed text-muted-foreground">
                            <RichText text={block.text} />
                          </p>
                        );
                      }
                      if (block.type === "ul" || block.type === "ol") {
                        const List = block.type === "ol" ? "ol" : "ul";
                        return (
                          <List key={bi} className="space-y-2">
                            {block.items.map((item, ii) => (
                              <li key={ii} className="flex gap-3 text-sm leading-relaxed text-muted-foreground">
                                {block.type === "ol" ? (
                                  <span className="pt-num grid h-6 w-6 shrink-0 place-items-center rounded-full border border-border bg-muted text-xs font-semibold text-foreground">
                                    {ii + 1}
                                  </span>
                                ) : (
                                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-muted-foreground/60" aria-hidden="true" />
                                )}
                                <span>
                                  {item.lessonId ? (
                                    <>
                                      <LessonLink id={item.lessonId} onOpen={openLesson}>
                                        <RichText text={item.text.split(" — ")[0]} />
                                      </LessonLink>
                                      {item.text.includes(" — ") && (
                                        <>
                                          {" — "}
                                          <RichText text={item.text.split(" — ").slice(1).join(" — ")} />
                                        </>
                                      )}
                                    </>
                                  ) : (
                                    <RichText text={item.text} />
                                  )}
                                </span>
                              </li>
                            ))}
                          </List>
                        );
                      }
                      if (block.type === "status") {
                        return (
                          <div key={bi} className="overflow-hidden rounded-lg border border-border">
                            <table className="w-full text-sm">
                              <thead className="bg-muted/40 text-left text-xs uppercase tracking-wide text-muted-foreground">
                                <tr>
                                  <th scope="col" className="px-3 py-2 font-semibold">Lesson</th>
                                  <th scope="col" className="px-3 py-2 text-right font-semibold">Status</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-border">
                                {block.items.map((item) => (
                                  <tr key={item.title}>
                                    <td className="px-3 py-2">
                                      <LessonLink id={item.lessonId} onOpen={openLesson}>
                                        {item.title}
                                      </LessonLink>
                                    </td>
                                    <td className="px-3 py-2 text-right">
                                      <StatusBadge status={item.status} />
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        );
                      }
                      return (
                        <ul key={bi} className="space-y-2">
                          {block.items.map((item, qi) => (
                            <QuizItem key={qi} q={item.q} a={item.a} index={qi} />
                          ))}
                        </ul>
                      );
                    })}
                  </section>
                ))}

                {active.kind === "lesson" && (
                  <div className="flex flex-wrap gap-2 border-t border-border pt-4">
                    <Button
                      size="sm"
                      variant={progress[active.id] ? "outline" : "brand"}
                      className={progress[active.id] ? "border-border bg-card hover:bg-accent" : undefined}
                      aria-pressed={!!progress[active.id]}
                      onClick={() => onToggleDone(active.id)}
                    >
                      {progress[active.id] ? (
                        <>
                          <CheckCircle2 className="pt-ink pt-tone-ok" aria-hidden="true" />
                          Completed
                        </>
                      ) : (
                        <>Mark complete</>
                      )}
                    </Button>
                  </div>
                )}
              </div>
            </Panel>
          ) : (
            <Panel id="backup-active-lesson" flush>
              <EmptyState icon={BookOpen} title="Select a lesson" description="Lessons are grouped by module on the left." />
            </Panel>
          )}
        </div>
      </div>
    </div>
  );
}
