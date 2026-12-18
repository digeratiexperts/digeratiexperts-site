import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowRight, ChevronDown, Search, X } from "lucide-react";
import { useLocation } from "wouter";
import { searchPages, sections, type Section } from "./searchIndex";
import "./search.css";

export function SiteSearch({ className = "" }: { className?: string }) {
  const trigger = useRef<HTMLButtonElement>(null);
  const modal = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const results = useRef<HTMLDivElement>(null);
  const [location, navigate] = useLocation();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [section, setSection] = useState<Section>();
  const [selected, setSelected] = useState(0);
  const id = useId();
  const matches = open ? searchPages(query, section) : [];
  const quick = !section && !query.trim();
  const count = matches.length;
  const status = quick ? "Quick links" : count === 1 ? "1 result" : count + " results";

  function reset() {
    setQuery("");
    setSection(undefined);
    setSelected(0);
    input.current?.focus();
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.repeat || e.isComposing || e.shiftKey || e.altKey
        || !(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== "k") return;
      if (modal.current?.open) {
        e.preventDefault();
        modal.current.close();
        return;
      }
      // Multiple responsive headers may mount. Only the first visible one handles the command.
      if (!trigger.current?.getClientRects().length || document.querySelector('dialog[open], [aria-modal="true"]')) return;
      e.preventDefault();
      setOpen(true);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (!open || !modal.current) return;
    const dialog = modal.current;
    dialog.showModal();
    input.current?.focus({ preventScroll: true });
    return () => dialog.close();
  }, [open]);

  useEffect(() => {
    modal.current?.close();
  }, [location]);

  function pick(href: string) {
    modal.current?.close();
    if (href === location) {
      document.getElementById("main-content")?.focus({ preventScroll: true });
      window.scrollTo(0, 0);
    } else navigate(href);
  }

  return (
    <>
      <button
        type="button"
        className={`de-find-trigger ${className}`.trim()}
        aria-haspopup="dialog"
        aria-label="Search site"
        title="Search site (Ctrl or Command + K)"
        aria-keyshortcuts="Control+k Meta+k"
        ref={trigger}
        onClick={() => setOpen(true)}
        data-testid="site-search-trigger"
      >
        <Search aria-hidden="true" />
      </button>
      {open && createPortal(
        <dialog
          ref={modal}
          className="de-find"
          aria-label="Search Digerati Experts"
          onClose={() => {
            // Ignore a stale close event after a development-mode effect remount.
            if (modal.current?.open) return;
            setOpen(false);
            reset();
          }}
          onClick={e => { if (e.target === e.currentTarget) e.currentTarget.close(); }}
        >
          <div className="de-find-panel">
            <div className="de-find-field">
              <Search aria-hidden="true" size={23} />
              <input
                ref={input}
                role="combobox"
                aria-label="Search site"
                aria-autocomplete="list"
                aria-expanded="true"
                aria-controls={id}
                aria-activedescendant={count > 0 ? id + "-" + selected : undefined}
                inputMode="search"
                enterKeyHint="go"
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                maxLength={96}
                placeholder="Search Digerati Experts"
                value={query}
                onChange={e => {
                  setQuery(e.target.value);
                  setSelected(0);
                  if (results.current) results.current.scrollTop = 0;
                }}
                onKeyDown={e => {
                  if (e.nativeEvent.isComposing || !count) return;
                  if (e.key === "Enter") {
                    e.preventDefault();
                    pick(matches[selected].href);
                  } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
                    e.preventDefault();
                    const next = (selected + count + (e.key === "ArrowDown" ? 1 : -1)) % count;
                    setSelected(next);
                    document.getElementById(id + "-" + next)?.scrollIntoView({ block: "nearest" });
                  }
                }}
              />
              <button type="button" aria-label="Close search" onClick={() => modal.current?.close()}>
                <X aria-hidden="true" size={21} />
              </button>
            </div>
            <div className="de-find-tools">
              <label>
                <select
                  aria-label="Search section"
                  value={section ?? ""}
                  onChange={e => {
                    setSection(e.target.value ? e.target.value as Section : undefined);
                    setSelected(0);
                    if (results.current) results.current.scrollTop = 0;
                    input.current?.focus();
                  }}
                >
                  <option value="">All sections</option>
                  {sections.map(s => <option key={s}>{s}</option>)}
                </select>
                <ChevronDown aria-hidden="true" size={16} />
              </label>
              <span role="status">{status}</span>
              {!quick && <button onClick={reset} type="button">Reset</button>}
            </div>
            <div className="de-find-list" role="listbox" aria-label="Matching pages" ref={results} id={id}>
              {matches.map((page, i) => (
                <a
                  key={page.href}
                  href={page.href}
                  role="option"
                  id={id + "-" + i}
                  aria-selected={selected === i}
                  tabIndex={-1}
                  onClick={e => {
                    if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey || e.button !== 0) return;
                    e.preventDefault();
                    pick(page.href);
                  }}
                  onMouseDown={e => { if (e.button === 0) e.preventDefault(); }}
                  onMouseMove={() => setSelected(i)}
                >
                  <span>{page.title}</span>
                  <small>{page.section}</small>
                  <ArrowRight aria-hidden="true" size={19} />
                </a>
              ))}
            </div>
            {!count && (
              <div className="de-find-empty">
                <strong>No matching pages</strong>
                <p>Try a shorter phrase or search all sections.</p>
                <button type="button" onClick={reset}>Show quick links</button>
                <a href="/contact">Contact us</a>
              </div>
            )}
            <div className="de-find-footer" aria-hidden="true">
              <span>↑ ↓ &nbsp; Move</span><span>Enter &nbsp; Open</span><span>Esc &nbsp; Close</span>
            </div>
          </div>
        </dialog>,
        document.body,
      )}
    </>
  );
}
