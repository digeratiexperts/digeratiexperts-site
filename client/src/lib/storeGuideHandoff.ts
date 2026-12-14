/**
 * The store guide hands its cart summary and acknowledgement record to the
 * solution request as plain-text notes. Kept apart from storeGuide.ts so the
 * request page reads it without loading the guide or its catalog data.
 */

/** Saved guide progress (answers, cart edits, acknowledgements). */
export const STORE_GUIDE_STORAGE_KEY = "de-store-guide-v1";
export const STORE_GUIDE_HANDOFF_KEY = "de-store-guide-handoff-v1";
/** The server keeps the first 2,000 characters of a request's notes. */
export const GUIDE_NOTES_LIMIT = 2000;
const MAX_AGE_MS = 24 * 60 * 60 * 1000;

export type GuideHandoff = { notes: string; createdAt: string };

function safeStorage(): Storage | undefined {
  try {
    return typeof window === "undefined" ? undefined : window.localStorage;
  } catch {
    return undefined;
  }
}

export function writeGuideHandoff(notes: string, storage: Pick<Storage, "setItem"> | undefined = safeStorage()): void {
  try {
    const value: GuideHandoff = { notes: notes.slice(0, GUIDE_NOTES_LIMIT), createdAt: new Date().toISOString() };
    storage?.setItem(STORE_GUIDE_HANDOFF_KEY, JSON.stringify(value));
  } catch {
    /* Private mode or a full store: the request still goes, without the guide notes. */
  }
}

/** The guide's notes for the request, if the buyer came from the guide in the last day. */
export function readGuideHandoffNotes(storage: Pick<Storage, "getItem"> | undefined = safeStorage(), now = Date.now()): string | undefined {
  try {
    const raw = storage?.getItem(STORE_GUIDE_HANDOFF_KEY);
    if (!raw) return undefined;
    const value = JSON.parse(raw) as Partial<GuideHandoff>;
    if (typeof value.notes !== "string" || typeof value.createdAt !== "string") return undefined;
    const age = now - Date.parse(value.createdAt);
    if (!Number.isFinite(age) || age > MAX_AGE_MS) return undefined;
    return value.notes.slice(0, GUIDE_NOTES_LIMIT);
  } catch {
    return undefined;
  }
}

export function clearGuideHandoff(storage: Pick<Storage, "removeItem"> | undefined = safeStorage()): void {
  try {
    storage?.removeItem(STORE_GUIDE_HANDOFF_KEY);
  } catch {
    /* ignore */
  }
}

/** After a request is accepted: the next visit to the guide starts fresh. */
export function clearGuideAfterSubmit(storage: Pick<Storage, "removeItem"> | undefined = safeStorage()): void {
  try {
    storage?.removeItem(STORE_GUIDE_HANDOFF_KEY);
    storage?.removeItem(STORE_GUIDE_STORAGE_KEY);
  } catch {
    /* ignore */
  }
}
