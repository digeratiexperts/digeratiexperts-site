import { useState, useEffect, useRef } from "react";
import { Link, useLocation } from "wouter";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { saveConsent } from "@/lib/analytics";
import { isStorePath } from "@/lib/storeChromeGestures";
import { cn } from "@/lib/utils";
import { clientSignalsGpc } from "@shared/gpc";

const LEGACY_KEY = "de_cookie_consent";
const CONSENT_KEY = "de_cookie_consent_v2";

/**
 * The consent banner is a public-site control. Inside the authenticated
 * portal it stacked over the app chrome on phones and repeated a prompt the
 * client already answered on the marketing site (Joe, 2026-09-12: suppress).
 * The portal's public auth pages (login, signup, password reset) still show it.
 */
const PORTAL_PUBLIC_PATHS = ["/portal/login", "/portal/signup", "/portal/forgot-password", "/portal/reset-password"];
export function isAuthenticatedPortalPath(pathname: string): boolean {
  const path = pathname.replace(/[?#].*$/, "").replace(/\/+$/, "") || "/";
  if (!(path === "/portal" || path.startsWith("/portal/"))) return false;
  return !PORTAL_PUBLIC_PATHS.some((p) => path === p || path.startsWith(p + "/"));
}

function hasStoredConsent(): boolean {
  try {
    return !!localStorage.getItem(CONSENT_KEY) || !!localStorage.getItem(LEGACY_KEY);
  } catch {
    return false;
  }
}

export function CookieConsentBanner() {
  const [location] = useLocation();
  const light = isStorePath(location);
  const reduceMotion = useReducedMotion() ?? false;
  const [visible, setVisible] = useState(false);
  const [showPreferences, setShowPreferences] = useState(false);
  const [analyticsEnabled, setAnalyticsEnabled] = useState(true);
  const [marketingEnabled, setMarketingEnabled] = useState(true);
  const [gpcOptOut, setGpcOptOut] = useState(false);

  useEffect(() => {
    try {
      const on = clientSignalsGpc((navigator as any).globalPrivacyControl, document.cookie);
      setGpcOptOut(on);
      if (on) setMarketingEnabled(false);
    } catch {}
  }, []);
  const [deskOpen, setDeskOpen] = useState(false);
  const bannerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!hasStoredConsent()) {
      const timer = setTimeout(() => setVisible(true), 1200);
      return () => clearTimeout(timer);
    }
  }, []);

  useEffect(() => {
    const openPreferences = () => {
      try {
        const gpc = clientSignalsGpc((navigator as any).globalPrivacyControl, document.cookie);
        setGpcOptOut(gpc);
        const stored = localStorage.getItem(CONSENT_KEY);
        if (stored) {
          const parsed = JSON.parse(stored);
          setAnalyticsEnabled(parsed?.analytics === true);
          setMarketingEnabled(gpc ? false : parsed?.marketing === true);
        } else if (gpc) {
          setMarketingEnabled(false);
        }
      } catch {}
      setVisible(true);
      setShowPreferences(true);
    };
    window.addEventListener("de-open-cookie-preferences", openPreferences);
    return () => window.removeEventListener("de-open-cookie-preferences", openPreferences);
  }, []);

  useEffect(() => {
    const onDesk = (event: Event) => {
      const open = !!(event as CustomEvent<{ open?: boolean }>).detail?.open;
      setDeskOpen(open);
      if (open) setShowPreferences(false);
    };
    window.addEventListener("de-desk-open-change", onDesk as EventListener);
    return () => window.removeEventListener("de-desk-open-change", onDesk as EventListener);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    const el = bannerRef.current;
    if (!visible || !el || deskOpen) {
      root.style.setProperty("--de-cookie-h", "0px");
      return;
    }
    const publish = () => {
      root.style.setProperty("--de-cookie-h", `${Math.round(el.offsetHeight)}px`);
    };
    publish();
    const ro = new ResizeObserver(publish);
    ro.observe(el);
    return () => {
      ro.disconnect();
      root.style.setProperty("--de-cookie-h", "0px");
    };
  }, [visible, deskOpen]);

  const finishConsent = () => {
    setVisible(false);
    setShowPreferences(false);
    window.dispatchEvent(new CustomEvent("de-cookie-consent"));
  };

  const accept = () => {
    saveConsent({ analytics: true, marketing: gpcOptOut ? false : true });
    finishConsent();
  };

  const reject = () => {
    saveConsent({ analytics: false, marketing: false });
    finishConsent();
  };

  const savePreferences = () => {
    saveConsent({ analytics: analyticsEnabled, marketing: gpcOptOut ? false : marketingEnabled });
    finishConsent();
  };

  const suppressed = isAuthenticatedPortalPath(location);
  // On the zero-scroll Store App (/store) the full-width bottom banner covered the
  // industry cards on desktop and the sticky estimate bar on phones, so the first-visit
  // prompt becomes a compact floating pill in the top-right, just under the app bar.
  const storeAppPill = (location.split(/[?#]/)[0].replace(/\/+$/, "") || "/") === "/store" ||
    (location.split(/[?#]/)[0].replace(/\/+$/, "") || "/") === "/store-v3";

  return (
    <AnimatePresence>
      {visible && !suppressed && storeAppPill && !showPreferences && (
        <motion.div
          key="cookie-store-pill"
          initial={reduceMotion ? false : { opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reduceMotion ? 0 : 0.25, ease: "easeOut" }}
          className={`fixed bottom-[112px] right-3 z-[9991] lg:bottom-auto lg:right-[428px] lg:top-[68px]${
            deskOpen ? " invisible pointer-events-none" : ""
          }`}
          data-testid="cookie-consent-store-pill"
          role="region"
          aria-label="Cookie consent"
          aria-hidden={deskOpen || undefined}
        >
          <div className="flex max-w-xs items-center gap-1.5 rounded-full border border-[#e4ddd5] bg-[#fbf9f5] py-1 pl-3.5 pr-1 text-[13px] font-semibold text-[#111318] shadow-[0_10px_30px_rgba(0,0,0,0.45)]">
            <Link
              href="/legal/privacy-policy"
              className="whitespace-nowrap underline-offset-2 hover:underline"
              title="We use cookies. Privacy Policy"
            >
              Cookies
            </Link>
            <span aria-hidden="true" className="text-[#9a9186]">·</span>
            <button
              type="button"
              onClick={accept}
              className="min-h-8 whitespace-nowrap rounded-full bg-[#111318] px-3 py-1 text-[#fbf9f5] transition-colors hover:bg-[#2a2c33] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3B23C]"
              data-testid="button-accept-all-cookies-pill"
            >
              Accept
            </button>
            <button
              type="button"
              onClick={reject}
              className="min-h-8 whitespace-nowrap rounded-full border border-[#d8d0c6] bg-white px-3 py-1 transition-colors hover:bg-[#f1ece4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3B23C]"
              data-testid="button-essential-cookies-pill"
            >
              Essential
            </button>
          </div>
        </motion.div>
      )}
      {visible && !suppressed && (!storeAppPill || showPreferences) && (
        <>
          {showPreferences && !deskOpen && (
            <motion.div
              key="prefs-overlay"
              initial={reduceMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: reduceMotion ? 0 : 0.2 }}
              className="fixed inset-0 z-[9990] bg-black/60 backdrop-blur-sm"
              onClick={() => setShowPreferences(false)}
            />
          )}

          {showPreferences && !deskOpen && (
            <motion.div
              key="prefs-panel"
              initial={reduceMotion ? false : { opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 40 }}
              transition={{ duration: reduceMotion ? 0 : 0.3 }}
              className={cn(
                "fixed bottom-[88px] left-4 right-4 z-[9995] rounded-2xl border p-6 shadow-2xl md:left-auto md:w-[420px]",
                light
                  ? "border-black/10 bg-white shadow-black/20"
                  : "border-de-hairline bg-de-raised shadow-black/50",
              )}
              style={{ right: "calc(var(--de-canvas-gutter) + 1.5rem)" }}
              data-testid="cookie-preferences-panel"
              data-surface={light ? "light" : "dark"}
            >
              <h3
                className={cn(
                  "mb-1 font-['Space_Grotesk'] text-lg font-semibold",
                  light ? "text-slate-900" : "text-white",
                )}
              >
                Cookie Preferences
              </h3>
              <p className={cn("mb-5 text-base leading-relaxed", light ? "text-slate-600" : "text-gray-300")}>
                Choose which cookies you allow. Strictly necessary cookies are always enabled.
              </p>
              {gpcOptOut && (
                <p className={cn("mb-5 text-sm leading-relaxed", light ? "text-slate-600" : "text-gray-300")} data-testid="cookie-gpc-banner-notice">
                  Your browser sent a Global Privacy Control signal, so advertising technologies stay off.
                </p>
              )}

              <div className="space-y-4">
                <div
                  className={cn(
                    "flex items-start justify-between gap-4 rounded-xl border p-3",
                    light ? "border-black/10 bg-slate-50" : "border-white/10 bg-white/5",
                  )}
                >
                  <div>
                    <p className={cn("text-base font-medium", light ? "text-slate-900" : "text-white")}>
                      Strictly Necessary
                    </p>
                    <p className={cn("mt-0.5 text-base", light ? "text-slate-500" : "text-gray-400")}>
                      Required for the site to function.
                    </p>
                  </div>
                  <span
                    className={cn(
                      "mt-1 whitespace-nowrap text-base font-semibold",
                      light ? "text-emerald-700" : "text-emerald-400",
                    )}
                  >
                    Always On
                  </span>
                </div>

                <label
                  className={cn(
                    "flex cursor-pointer items-start justify-between gap-4 rounded-xl border p-3",
                    light ? "border-black/10 bg-slate-50" : "border-white/10 bg-white/5",
                  )}
                >
                  <div>
                    <p className={cn("text-base font-medium", light ? "text-slate-900" : "text-white")}>
                      Analytics Cookies
                    </p>
                    <p className={cn("mt-0.5 text-base", light ? "text-slate-500" : "text-gray-400")}>
                      Help us understand how visitors interact with the site.
                    </p>
                  </div>
                  <div
                    role="switch"
                    aria-checked={analyticsEnabled}
                    onClick={() => setAnalyticsEnabled(v => !v)}
                    className={`relative mt-1 h-5 w-10 flex-shrink-0 cursor-pointer rounded-full transition-colors ${
                      analyticsEnabled ? "bg-[#D3126A]" : light ? "bg-slate-300" : "bg-white/20"
                    }`}
                    data-testid="toggle-analytics"
                  >
                    <span className={`absolute left-0.5 top-0.5 h-4 w-4 rounded-full bg-white transition-transform ${analyticsEnabled ? "translate-x-5" : "translate-x-0"}`} />
                  </div>
                </label>

                <label
                  className={cn(
                    "flex cursor-pointer items-start justify-between gap-4 rounded-xl border p-3",
                    light ? "border-black/10 bg-slate-50" : "border-white/10 bg-white/5",
                  )}
                >
                  <div>
                    <p className={cn("text-base font-medium", light ? "text-slate-900" : "text-white")}>
                      Sharing / targeted advertising
                    </p>
                    <p className={cn("mt-0.5 text-base", light ? "text-slate-500" : "text-gray-400")}>
                      Used for sharing or targeted advertising, including Meta, LinkedIn, and Bing.
                    </p>
                    {gpcOptOut && (
                      <p className={cn("mt-2 text-sm", light ? "text-slate-600" : "text-gray-300")} data-testid="cookie-gpc-notice">
                        Your browser sent a Global Privacy Control signal, so advertising technologies stay off.
                      </p>
                    )}
                  </div>
                  <div
                    role="switch"
                    aria-checked={marketingEnabled && !gpcOptOut}
                    aria-disabled={gpcOptOut || undefined}
                    onClick={() => { if (!gpcOptOut) setMarketingEnabled(v => !v); }}
                    className={`relative mt-1 h-5 w-10 flex-shrink-0 rounded-full transition-colors ${
                      gpcOptOut ? "cursor-not-allowed opacity-60 " : "cursor-pointer "
                    }${marketingEnabled && !gpcOptOut ? "bg-[#D3126A]" : light ? "bg-slate-300" : "bg-white/20"}`}
                    data-testid="toggle-marketing"
                  >
                    <span className={`absolute left-0.5 top-0.5 h-4 w-4 rounded-full bg-white transition-transform ${marketingEnabled && !gpcOptOut ? "translate-x-5" : "translate-x-0"}`} />
                  </div>
                </label>
              </div>

              <div className="mt-5 flex gap-3">
                <button
                  onClick={savePreferences}
                  className="min-h-11 flex-1 rounded-xl bg-[#D3126A] py-2.5 text-base font-semibold text-white transition-colors hover:bg-[#e01874]"
                  data-testid="button-save-preferences"
                >
                  Save Preferences
                </button>
                <button
                  onClick={() => setShowPreferences(false)}
                  className={cn(
                    "min-h-11 rounded-xl px-4 py-2.5 text-base font-semibold transition-colors",
                    light
                      ? "bg-slate-100 text-slate-800 hover:bg-slate-200"
                      : "bg-white/10 text-white hover:bg-white/20",
                  )}
                  data-testid="button-cancel-preferences"
                >
                  Cancel
                </button>
              </div>
            </motion.div>
          )}

          {!storeAppPill && (
          <motion.div
            key="cookie-banner"
            initial={reduceMotion ? false : { y: "100%" }}
            animate={{ y: 0 }}
            exit={reduceMotion ? { opacity: 0 } : { y: "100%" }}
            transition={{ duration: reduceMotion ? 0 : 0.4, ease: "easeOut" }}
            className={`de-cookie-banner fixed z-[9991] de-fixed-in-canvas bottom-0${
              deskOpen ? " invisible pointer-events-none" : ""
            }`}
            data-testid="cookie-consent-banner"
            data-surface={light ? "light" : "dark"}
            role="region"
            aria-label="Cookie consent"
            aria-hidden={deskOpen || undefined}
          >
            <div
              ref={bannerRef}
              className="relative overflow-hidden"
              style={
                light
                  ? { background: "#ffffff", borderTop: "1px solid rgba(15, 23, 42, 0.12)" }
                  : { background: "#0a0a0a", borderTop: "1px solid rgba(255,255,255,0.1)" }
              }
            >
              {!light && (
                <div
                  className="pointer-events-none absolute inset-0 opacity-[0.04]"
                  style={{
                    backgroundImage: `linear-gradient(rgba(255,255,255,0.15) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.15) 1px, transparent 1px)`,
                    backgroundSize: "32px 32px",
                  }}
                />
              )}

              <div className="relative z-10 mx-auto flex max-w-screen-2xl flex-col items-stretch gap-2 px-4 py-2.5 lg:flex-row lg:items-center lg:gap-8 lg:px-8 lg:py-4">
                {/* One short line at every width, on the dark site and the light Store
                    alike. The full disclosure paragraph covered about a fifth of a
                    1440x900 screen and sat on the hero buttons; its substance (what the
                    cookies are for, what Accept All means, where the policy is) fits in
                    one sentence, and the preferences panel holds the detail. */}
                <p
                  className={cn(
                    "min-w-0 flex-1 text-sm font-medium leading-snug md:text-base",
                    light ? "text-slate-800" : "text-gray-200",
                  )}
                  data-testid="cookie-consent-text"
                >
                  <span className="hidden md:inline">
                    We use cookies to run the site, measure visits and support our marketing. Accept All allows all of them.{" "}
                  </span>
                  <span className="md:hidden">We use cookies. </span>
                  <Link
                    href="/legal/privacy-policy"
                    className={cn(
                      "whitespace-nowrap font-semibold underline underline-offset-2 transition-colors",
                      light ? "text-[#D3126A] hover:text-slate-900" : "text-[#D3126A] hover:text-white",
                    )}
                    data-testid="link-privacy-policy-cookie"
                  >
                    <span className="hidden md:inline">Privacy Policy</span>
                    <span className="md:hidden">Privacy</span>
                  </Link>
                  {/* From md the full "Manage Cookie Preferences" button shows, so this one would double it. */}
                  <span className="md:hidden">{" · "}</span>
                  <button
                    type="button"
                    onClick={() => setShowPreferences(v => !v)}
                    className={cn(
                      "font-semibold underline underline-offset-2 md:hidden",
                      light ? "text-[#D3126A] hover:text-slate-900" : "text-[#D3126A] hover:text-white",
                    )}
                    data-testid="button-manage-cookie-preferences-mobile"
                  >
                    Preferences
                  </button>
                </p>

                <div className="flex w-full flex-shrink-0 flex-wrap items-center justify-between gap-2 md:w-auto md:justify-end">
                  <button
                    onClick={() => setShowPreferences(v => !v)}
                    className={cn(
                      "hidden min-h-11 whitespace-nowrap px-1 text-base font-semibold underline underline-offset-2 transition-colors md:inline-flex focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D3126A] focus-visible:ring-offset-2 rounded-sm",
                      light
                        ? "text-[#D3126A] hover:text-slate-900 focus-visible:ring-offset-white"
                        : "text-[#D3126A] hover:text-white focus-visible:ring-offset-[#0a0a0a]",
                    )}
                    data-testid="button-manage-cookie-preferences"
                  >
                    Manage Cookie Preferences
                  </button>

                  <div className="ml-auto flex items-center gap-2 md:ml-0">
                    <button
                      onClick={reject}
                      className={cn(
                        "min-h-11 whitespace-nowrap rounded border px-5 py-2 text-base font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D3126A] focus-visible:ring-offset-2",
                        light
                          ? "border-slate-300 bg-white text-slate-800 hover:bg-slate-50 focus-visible:ring-offset-white"
                          : "border-white/20 bg-[#0a0a1a] text-white hover:bg-white/10 focus-visible:ring-offset-[#0a0a0a]",
                      )}
                      data-testid="button-reject-all-cookies"
                    >
                      Reject All
                    </button>

                    <button
                      onClick={accept}
                      className={cn(
                        "min-h-11 whitespace-nowrap rounded px-5 py-2 text-base font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D3126A] focus-visible:ring-offset-2",
                        light
                          ? "bg-[#D3126A] text-white hover:bg-[#e01874] focus-visible:ring-offset-white"
                          : "border border-white/20 bg-[#0a0a1a] text-white hover:bg-white/10 focus-visible:ring-offset-[#0a0a0a]",
                      )}
                      data-testid="button-accept-all-cookies"
                    >
                      Accept All
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
          )}
        </>
      )}
    </AnimatePresence>
  );
}
