import test from "node:test";
import assert from "node:assert/strict";
import { collectArtwork, artworkKey, repeatedArtwork } from "./studio-review.mjs";

test("Vite formats, responsive derivatives and store thumbnails share a key", () => {
  assert.equal(artworkKey("/assets/ways-backdrop-CZA-9OAG.webp"), "/assets/ways-backdrop");
  assert.equal(artworkKey("/assets/ways-backdrop-DcUn1wVj.avif?w=800"), "/assets/ways-backdrop");
  assert.equal(artworkKey("/assets/office-960-6lHaQmEq.webp"), "/assets/office");
  assert.equal(artworkKey("/images/store/site/trust-audit-card.webp"), "/images/store/site/trust-audit");
  assert.equal(artworkKey("/assets/covers/blog/phoenix-chandler.webp"), "/assets/covers/blog/phoenix-chandler");
  assert.equal(artworkKey("/photos/industry-property.jpg"), "/photos/industry-property");
});

test("duplicate placements and routes count once per width, retaining each page's maximum", () => {
  const first = "/assets/ways-backdrop-CZA-9OAG.webp";
  const second = "/assets/ways-backdrop-DcUn1wVj.avif";
  assert.deepEqual(repeatedArtwork([
    { path: "/", width: 1440, images: [first, second, "/only.png"] },
    { path: "/", width: 390, images: [second, "/only.webp"] },
    { path: "/solutions", width: 390, images: [first, "/photo.webp", "/photo.png"] },
    { path: "/skipped" },
  ]), [
    { image: "/assets/ways-backdrop", routes: [{path: "/", count: 2}, {path: "/solutions", count: 1}] },
    { image: "/photo", routes: [{path: "/solutions", count: 2}] },
  ]);
});

test("collects visible local content, selected picture sources and backgrounds without tracking URLs", () => {
  const img = (src, options = {}) => ({
    localName: "img", src, complete: true, naturalWidth: 640,
    closest: () => null, checkVisibility: () => true,
    getBoundingClientRect: () => ({left: 0, right: 600, width: 600, height: 200}),
    ...options,
  });
  const doc = {
    baseURI: "http://127.0.0.1/",
    defaultView: {
      location: { origin: "http://127.0.0.1" }, innerWidth: 768,
      getComputedStyle: (el, pseudo) => ({
        content: pseudo === "::after" ? "none" : '""',
        backgroundImage: (pseudo ? el.pseudo : el.background) || "none",
      }),
    },
    querySelectorAll: () => [
      img("/fallback.jpg", { currentSrc: "/responsive.avif?debug=1" }),
      img("/hidden.png", { checkVisibility: () => false }),
      img("/footer.jpg", { closest: () => ({}) }),
      img("/icon.png", { getBoundingClientRect: () => ({width: 16, height: 16}) }),
      img("/broken.jpg", { naturalWidth: 0 }),
      img("/de-studio/digerati-reverse.webp"), img("https://example.com/pixel.gif"),
      img("", {localName: "section", background: 'linear-gradient(red, blue), url("/hero.jpg")', pseudo: 'url("/paper.webp")'}),
    ],
  };
  assert.deepEqual(collectArtwork(doc), ["/responsive.avif", "/hero.jpg", "/paper.webp"]);
});
