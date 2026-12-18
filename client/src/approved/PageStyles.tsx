import { lazy } from "react";
import type { studioFor } from "./studioFor";

// Vite resolves each import after its stylesheet is loaded. The surrounding
// Suspense boundary loads the current page and its styles together.
const ready = () => ({ default: () => null });
const Studio = lazy(() => import("./studio.css").then(ready));
const Reading = lazy(() => import("./reading.css").then(ready));
const Commerce = lazy(() => import("./commerce.css").then(ready));
const Access = lazy(() => import("./access.css").then(ready));

export function PageStyles({ page }: { page: ReturnType<typeof studioFor> }) {
  if (!page) return null;
  return <>
    <Studio />
    {page === "reading" && <Reading />}
    {page === "store" && <Commerce />}
    {(page === "support" || page === "portal") && <Access />}
  </>;
}
