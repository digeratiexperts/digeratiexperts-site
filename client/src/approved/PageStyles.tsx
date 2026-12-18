import { lazy } from "react";
import type { studioFor } from "./studioFor";

// Vite resolves each import after its stylesheet is loaded. The surrounding
// Suspense boundary loads the current page and its styles together.
const ready = () => ({ default: () => null });
const Studio = lazy(() => import("./studio.css").then(ready));
const Reading = lazy(() => import("./reading.css").then(ready));
const Commerce = lazy(() => import("./commerce.css").then(ready));
const Access = lazy(() => import("./access.css").then(ready));

const Buying = lazy(() => import("./BuyRoutes.css").then(ready));
const Action = lazy(() => import("./ActionPaths.css").then(ready));
const About = lazy(() => import("./AboutExperience.css").then(ready));

export function PageStyles({ page, path }: { page: ReturnType<typeof studioFor>; path: string }) {
  if (!page) return null;
  return <>
    <Studio />
    {(page === "pricing" || page === "store" || path === "/quote-wizard" || path === "/quote-confirmation") && <Buying />}
    {/^\/(about|legal|trust|resources\/case-studies)(?:\/|$)/.test(path) && <About />}
    {(page === "support" || page === "portal" || path === "/about/support" || /^\/(?:go|book|contact|assessment|thank-you-success-page|login)(?:\/|$)/.test(path)) && <Action />}
    {page === "reading" && <Reading />}
    {page === "store" && <Commerce />}
    {(page === "support" || page === "portal") && <Access />}
  </>;
}
