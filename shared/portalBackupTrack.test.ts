import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { buildBackupContinuityTrack, BACKUP_CONTINUITY_LESSONS } from "./portalBackupTrack";
import { BACKUP_TRACK_LESSONS } from "./portalBackupLessonsData";

const track = buildBackupContinuityTrack();

function allText(): string {
  return JSON.stringify({ modules: track.modules, lessons: track.lessons, title: track.title, tagline: track.tagline });
}

describe("Backup & Business Continuity track", () => {
  it("shows the 62 client lessons: 38 available and 24 coming soon", () => {
    const lessons = track.lessons.filter((l) => l.kind === "lesson");
    expect(lessons).toHaveLength(62);
    expect(track.counts.available).toBe(38);
    expect(track.counts.comingSoon).toBe(24);
    expect(lessons.filter((l) => l.status === "available")).toHaveLength(38);
    expect(lessons.filter((l) => l.status === "coming_soon")).toHaveLength(24);
  });

  it("includes only the client module overviews", () => {
    const overviews = track.lessons.filter((l) => l.kind === "overview").map((l) => l.moduleId).sort();
    expect(overviews).toEqual(["m01", "m05", "m06", "m08", "m09", "m11"]);
  });

  it("groups every lesson under a module", () => {
    const grouped = new Set(track.modules.flatMap((m) => [...m.lessonIds, ...(m.overviewId ? [m.overviewId] : [])]));
    for (const l of track.lessons) expect(grouped.has(l.id)).toBe(true);
  });

  it("flags every Planned source lesson as coming soon and labels it", () => {
    for (const l of BACKUP_TRACK_LESSONS) {
      if (l.sourceStatus === "Planned") expect(l.status).toBe("coming_soon");
      if (l.sourceStatus === "Available today" || l.sourceStatus === "Partly in place") expect(l.status).toBe("available");
    }
    for (const l of track.lessons.filter((x) => x.status === "coming_soon")) {
      const today = l.sections.find((s) => s.heading === "How DE handles it today");
      expect(today, l.id).toBeTruthy();
      const text = JSON.stringify(today);
      expect(text).toContain("coming soon");
      expect(text).not.toMatch(/planned|not built|being built/i);
    }
  });

  it("never labels an overview status row with internal wording", () => {
    for (const l of track.lessons) {
      for (const s of l.sections) {
        for (const b of s.blocks) {
          if (b.type === "status") for (const it of b.items) expect(["available", "coming_soon"]).toContain(it.status);
        }
      }
    }
  });

  it("contains no internal audience content", () => {
    const text = allText();
    expect(text).not.toMatch(/audience/i);
    expect(text).not.toMatch(/staff-only|\bDE staff|sourceStatus/i);
    expect(text).not.toMatch(/card to lesson map/i);
    expect(text).not.toMatch(/\bHub\b/);
    // No module 07 lessons (all staff-only in the source).
    expect(track.lessons.some((l) => l.moduleId === "m07")).toBe(false);
  });

  it("never says DE University", () => {
    expect(allText()).not.toMatch(/university/i);
  });

  it("never uses the word VPN", () => {
    expect(allText()).not.toMatch(/\bvpn\b/i);
  });

  it("never uses Digerati without Experts", () => {
    expect(allText()).not.toMatch(/Digerati(?! Experts)/);
  });

  it("keeps the compliance disclaimer", () => {
    expect(allText()).toMatch(/DE does not certify any client/);
  });

  it("does not claim unfinished native backup features as available", () => {
    const text = allText();
    expect(text).not.toMatch(/native backup engine/i);
    expect(text).not.toMatch(/"sourceStatus"/);
    expect(text).not.toMatch(/"Planned"/);
    for (const l of track.lessons) {
      for (const sec of l.sections.filter((x) => x.heading === "How DE handles it today" || x.heading === "Where DE is today")) {
        expect(JSON.stringify(sec)).not.toMatch(/planned|not built|being built/i);
      }
    }
    expect(text).not.toMatch(/switches that are off/i);
  });

  it("resolves the public phone number and links only to lessons in the track", () => {
    const text = allText();
    expect(text).not.toContain("DE_PUBLIC_PHONE");
    expect(text).not.toMatch(/\bPHONE\b/);
    expect(text).toContain("480-896-0033");
    const ids = new Set(track.lessons.map((l) => l.id));
    for (const l of track.lessons) {
      for (const s of l.sections) {
        for (const b of s.blocks) {
          if (b.type === "ul" || b.type === "ol") for (const it of b.items) if (it.lessonId) expect(ids.has(it.lessonId)).toBe(true);
          if (b.type === "status") for (const it of b.items) {
            expect(it.lessonId).toBeTruthy();
            expect(ids.has(it.lessonId!)).toBe(true);
          }
        }
      }
    }
  });

  it("is served by the portal learning endpoint", () => {
    const routes = fs.readFileSync(path.resolve(__dirname, "../server/routes.ts"), "utf8");
    expect(routes).toContain("backupTrack: buildBackupContinuityTrack()");
  });

  it("has unique ids", () => {
    const ids = BACKUP_CONTINUITY_LESSONS.map((l) => l.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
