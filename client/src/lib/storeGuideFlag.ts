/**
 * The store guide (/store/guide) ships dark. It renders only when the build
 * sets VITE_STORE_GUIDE to "1" or "true"; otherwise the route sends buyers to
 * /store. Kept apart from storeGuide.ts so the app shell never loads the
 * guide's catalog data just to read the flag.
 */
export function storeGuideEnabled(env: { readonly [key: string]: unknown } | undefined): boolean {
  const value = env?.VITE_STORE_GUIDE;
  return value === "1" || value === "true" || value === true;
}

/**
 * The store build-out (/store/build) ships dark. It renders only when the
 * build sets VITE_STORE_BUILDOUT to "1" or "true"; otherwise the route sends
 * buyers to /store.
 */
export function storeBuildoutEnabled(env: { readonly [key: string]: unknown } | undefined): boolean {
  const value = env?.VITE_STORE_BUILDOUT;
  return value === "1" || value === "true" || value === true;
}

/**
 * Online payment for one-time items (VITE_STORE_PAY, off by default). When
 * off, the guide only sends requests.
 */
export function storeGuidePayEnabled(env: { readonly [key: string]: unknown } | undefined): boolean {
  const value = env?.VITE_STORE_PAY;
  return value === "1" || value === "true" || value === true;
}
