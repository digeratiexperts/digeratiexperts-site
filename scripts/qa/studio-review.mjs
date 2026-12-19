// Self-contained for page.evaluate() or a same-origin iframe's contentDocument.
// Include below-fold art and section headings inside main, never site navigation.
export function collectArtwork(doc = document) {
  const images = [];
  const view = doc.defaultView;
  function record(value) {
    if (!value) return;
    const url = new URL(value, doc.baseURI);
    if (url.origin !== view.location.origin || !/\.(avif|webp|png|gif|svg|jpe?g)$/i.test(url.pathname)) return;
    if (/\/digerati-(primary|reverse)\.webp$/i.test(url.pathname)) return;
    images.push(url.pathname);
  }
  for (const el of doc.querySelectorAll("main, main *, [role=main], [role=main] *")) {
    if (el.closest("nav, footer, [role=banner], [role=contentinfo]")) continue;
    const rect = el.getBoundingClientRect();
    if (rect.width < 32 || rect.height < 32 || rect.right <= 0 || rect.left >= view.innerWidth) continue;
    if (!el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) continue;
    if (el.localName === "img" && (!el.complete || el.naturalWidth)) record(el.currentSrc || el.src);
    for (const pseudo of [null, "::before", "::after"]) {
      const style = view.getComputedStyle(el, pseudo);
      if (pseudo && (style.content === "none" || style.display === "none" || style.visibility === "hidden" || style.opacity === "0")) continue;
      for (const match of style.backgroundImage.matchAll(/url\(["']?([^"')]+)["']?\)/g)) {
        record(match[1]);
        if (style.backgroundImage.includes("image-set(")) break; // One placement, several renditions.
      }
    }
  }
  return images;
}

export function artworkKey(path) {
  let key = path.split(/[?#]/)[0].replace(/\.(avif|webp|png|gif|svg|jpe?g)$/i, "");
  if (/^\/assets\/[^/]+$/.test(key)) key = key.replace(/-[\w-]{8}$/, "").replace(/-\d{3,4}w?$/, "");
  if (key.startsWith("/images/store/")) key = key.replace(/-card$/, "");
  return key;
}

// A placement seen at three widths still counts once. Use the largest per-page
// count across widths. A repeated placement is a review cue, not an error.
export function repeatedArtwork(records) {
  const groups = new Map();
  for (const { path, images = [] } of records) {
    const counts = new Map();
    for (const image of images.map(artworkKey)) counts.set(image, (counts.get(image) || 0) + 1);
    for (const [image, count] of counts) {
      if (!groups.has(image)) groups.set(image, new Map());
      const routes = groups.get(image);
      routes.set(path, Math.max(count, routes.get(path) || 0));
    }
  }
  return [...groups].filter(([, routes]) => routes.size > 1 || [...routes.values()][0] > 1)
    .map(([image, routes]) => ({ image, routes: [...routes].sort().map(([path, count]) => ({path, count})) }))
    .sort((a, b) => b.routes.length - a.routes.length || a.image.localeCompare(b.image));
}
