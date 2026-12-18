import { lazy, Suspense } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./styles/brand-fonts.css";
import "./index.css";
import { initAnalytics } from "./lib/analytics";
import { installAnalyticsNavigationBoundary } from "./lib/analyticsNavigation";
import { installPrerenderSwap } from "./prerenderSwap";

installAnalyticsNavigationBoundary();

// Older builds kept a bearer token in localStorage. The HttpOnly cookie is the
// only browser session now, so drop any copy left behind.
try {
  window.localStorage.removeItem("portalToken");
} catch {
  /* storage unavailable */
}

const HomepageChallengerApp = lazy(() => import("./pages/HomepageChallengerApp"));
const pathname = window.location.pathname.replace(/\/+$/, "") || "/";
const isHomepageChallenger = pathname === "/homepage-challenger";

// Start the above-the-fold artwork while the home page chunk is loading.
if (pathname === "/") {
  const hero = document.createElement("link");
  hero.rel = "preload";
  hero.as = "image";
  hero.href = "/de-studio/glass-studio.webp";
  hero.fetchPriority = "high";
  document.head.appendChild(hero);
}

if (!isHomepageChallenger) {
  initAnalytics();
}

const rootElement = document.getElementById("root")!;
// Prerendered pages arrive with a visible snapshot and a hidden #root (server/prerender.ts).
installPrerenderSwap(rootElement);

createRoot(rootElement).render(
  isHomepageChallenger ? (
    <Suspense fallback={<div className="min-h-screen bg-[#050312]" aria-hidden="true" />}>
      <HomepageChallengerApp />
    </Suspense>
  ) : (
    <App />
  ),
);
