import { storeBuildoutEnabled } from "./storeGuideFlag";

/**
 * Routes that render as a quiz room: one question per screen on a full-page
 * field with their own thin chrome (issue 419; the store guide is the dark one). Sitewide interrupters (the
 * sticky assessment bar, the exit-intent popup, the dock) stay off these routes so
 * nothing competes with the question being answered.
 */
export const QUIZ_ROOM_PATHS = ["/quote-wizard", "/store/guide", "/store/build"] as const;

/** With the build-out on, /store itself is the build-out, so it is a quiz room too. */
const STORE_ROOT_IS_BUILDOUT = storeBuildoutEnabled(import.meta.env);

export function isQuizRoomPath(path: string, storeRootIsBuildout: boolean = STORE_ROOT_IS_BUILDOUT): boolean {
  const pathname = (path.split(/[?#]/)[0] ?? path).replace(/\/+$/, "") || "/";
  if (storeRootIsBuildout && pathname === "/store") return true;
  return (QUIZ_ROOM_PATHS as readonly string[]).includes(pathname);
}