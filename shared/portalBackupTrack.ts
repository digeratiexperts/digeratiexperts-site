/**
 * Backup & Business Continuity track for Portal Learning.
 *
 * Wraps the client lesson data: resolves the public phone placeholder, links the
 * status tables in the module overviews to the lessons in this track, and keeps
 * internal-only source references out of what clients receive.
 */

import { PUBLIC_PHONE_NUMBER, PUBLIC_PHONE_PLACEHOLDER } from "./companyContact";
import {
  BACKUP_TRACK_LESSONS,
  BACKUP_TRACK_MODULES,
  type BackupBlock,
  type BackupLesson,
  type BackupLessonStatus,
} from "./portalBackupLessonsData";

export type { BackupBlock, BackupLesson, BackupLessonStatus, BackupSection } from "./portalBackupLessonsData";

export const BACKUP_TRACK_ID = "backup-continuity";
export const BACKUP_TRACK_TITLE = "Backup & Business Continuity";
export const BACKUP_TRACK_TAGLINE =
  "Plain-language backup, recovery, and continuity training for business owners and their teams.";

function phoneText(text: string): string {
  return text.split("PHONE").join(PUBLIC_PHONE_NUMBER || PUBLIC_PHONE_PLACEHOLDER);
}

function resolveBlock(block: BackupBlock, lessonIds: Set<string>): BackupBlock {
  switch (block.type) {
    case "p":
      return { type: "p", text: phoneText(block.text) };
    case "ul":
    case "ol":
      return {
        type: block.type,
        items: block.items.map((it) => ({
          text: phoneText(it.text),
          lessonId: it.lessonId && lessonIds.has(it.lessonId) ? it.lessonId : null,
        })),
      };
    case "status":
      return {
        type: "status",
        items: block.items.map((it) => ({
          title: phoneText(it.title),
          status: it.status,
          lessonId: it.lessonId && lessonIds.has(it.lessonId) ? it.lessonId : null,
        })),
      };
    case "quiz":
      return { type: "quiz", items: block.items.map((q) => ({ q: phoneText(q.q), a: phoneText(q.a) })) };
  }
}

function normalizeTitle(t: string): string {
  return t.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

function buildLessons(): Array<Omit<BackupLesson, "sourceStatus">> {
  const lessonIds = new Set(BACKUP_TRACK_LESSONS.map((l) => l.id));
  const byModuleTitle = new Map<string, string>();
  for (const l of BACKUP_TRACK_LESSONS) {
    if (l.kind === "lesson") byModuleTitle.set(l.moduleId + "|" + normalizeTitle(l.title), l.id);
  }
  return BACKUP_TRACK_LESSONS.map(({ sourceStatus: _sourceStatus, ...lesson }) => ({
    ...lesson,
    title: phoneText(lesson.title),
    sections: lesson.sections.map((section) => ({
      heading: section.heading,
      blocks: section.blocks.map((block) => {
        const resolved = resolveBlock(block, lessonIds);
        if (resolved.type !== "status") return resolved;
        return {
          type: "status",
          items: resolved.items.map((it) => ({
            ...it,
            lessonId: it.lessonId ?? byModuleTitle.get(lesson.moduleId + "|" + normalizeTitle(it.title)) ?? null,
          })),
        };
      }),
    })),
  }));
}

export const BACKUP_CONTINUITY_LESSONS = buildLessons();

export type BackupTrackModule = {
  id: string;
  title: string;
  overviewId: string | null;
  lessonIds: string[];
};

export function buildBackupContinuityTrack() {
  const lessons = BACKUP_CONTINUITY_LESSONS;
  const modules: BackupTrackModule[] = BACKUP_TRACK_MODULES.map((m) => {
    const inModule = lessons.filter((l) => l.moduleId === m.id);
    return {
      id: m.id,
      title: m.title,
      overviewId: inModule.find((l) => l.kind === "overview")?.id ?? null,
      lessonIds: inModule.filter((l) => l.kind === "lesson").map((l) => l.id),
    };
  });
  const onlyLessons = lessons.filter((l) => l.kind === "lesson");
  return {
    id: BACKUP_TRACK_ID,
    title: BACKUP_TRACK_TITLE,
    tagline: BACKUP_TRACK_TAGLINE,
    modules,
    lessons,
    counts: {
      lessons: onlyLessons.length,
      available: onlyLessons.filter((l) => l.status === "available").length,
      comingSoon: onlyLessons.filter((l) => l.status === "coming_soon").length,
      overviews: lessons.length - onlyLessons.length,
    },
  };
}

export type BackupContinuityTrack = ReturnType<typeof buildBackupContinuityTrack>;
export type ClientBackupLesson = Omit<BackupLesson, "sourceStatus">;
