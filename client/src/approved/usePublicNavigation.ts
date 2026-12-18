import { useEffect, useLayoutEffect, useRef } from "react";
import { analytics } from "@/lib/analytics";
import { studioFor } from "./studioFor";

// Only fixed names go to the consent-aware analytics layer. Never read query,
// field or checklist values, clicked text, estimate amounts or destination URLs.
const actions = [
  ['[data-testid="site-search-trigger"]', "open_site_search"],
  ['.de-switch button', "choose_business_role"],
  ['.de-compare summary', "compare_support_models"],
  ['.sector-stages button, .sector-record button', "view_industry_step"],
  ['.de-case-steps button, .de-case-next', "view_service_step"],
  ['[data-testid="estimate-book"]', "discuss_estimate"],
  ['[data-testid="button-hero-schedule"]', "start_assessment"],
  ['[data-testid="link-hero-sample-report"]', "read_example_report"],
] as const;

export function usePublicNavigation(path: string) {
  const page = studioFor(path);
  const enabled = !!page && page !== "portal" && page !== "store";
  const last = useRef(path);
  const returning = useRef(false);

  useEffect(() => {
    const pop = () => { returning.current = true; queueMicrotask(() => { returning.current = false; }); };
    window.addEventListener("popstate", pop);
    return () => window.removeEventListener("popstate", pop);
  }, []);

  useLayoutEffect(() => {
    const changed = last.current !== path;
    last.current = path;
    if (!enabled || returning.current) return;
    const hash = window.location.hash.slice(1);
    if (!hash) {
      if (changed) window.scrollTo({ top: 0, left: 0, behavior: "instant" });
      return;
    }
    if (!/^[a-zA-Z][\w-]{0,90}$/.test(hash)) return;
    // A deep link may arrive before a lazy chunk mounts its section.
    let frame = 0;
    const root = document.getElementById("app-canvas");
    if (!root) return;
    const seek = () => {
      const target = document.getElementById(hash);
      if (!target || !root.contains(target)) return;
      observer.disconnect();
      frame = requestAnimationFrame(() => {
        if (window.location.hash.slice(1) === hash && target.isConnected)
          target.scrollIntoView({ block: "start", behavior: "instant" });
      });
    };
    const observer = new MutationObserver(seek);
    observer.observe(root, { childList: true, subtree: true });
    seek();
    const timeout = window.setTimeout(() => observer.disconnect(), 8000);
    return () => { observer.disconnect(); window.clearTimeout(timeout); cancelAnimationFrame(frame); };
  }, [path, enabled]);

  useEffect(() => {
    if (!enabled) return;
    const record = (event: MouseEvent) => {
      if (!(event.target instanceof Element)) return;
      const target = event.target;
      const action = actions.find(([selector]) => target.closest(selector));
      if (action) analytics.publicAction(action[1]);
    };
    document.addEventListener("click", record, true);
    return () => document.removeEventListener("click", record, true);
  }, [enabled]);
}
