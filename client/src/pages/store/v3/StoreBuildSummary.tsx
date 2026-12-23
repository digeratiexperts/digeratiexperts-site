import { useId, useState, type ReactNode } from "react";

/**
 * Concept 4: frosted obsidian stat card with three right-aligned rows, plus a
 * collapsible "What's in your build" drawer. Used in the desktop Your Build
 * rail and on Step 05 (desktop and mobile).
 */
export type BuildStatProps = {
  monthlyFigure: string;
  planLabel: string;
  users: number;
  sites: number;
  mdrStatus: string;
  compact?: boolean;
};

export function BuildStatCard({
  monthlyFigure,
  planLabel,
  users,
  sites,
  mdrStatus,
  compact = false,
  testId,
}: BuildStatProps & { testId?: string }) {
  return (
    <div className={"de-stat-card" + (compact ? " is-compact" : "")} data-testid={testId}>
      <div className="de-stat-row">
        <span className="de-stat-label">Monthly estimate</span>
        <span className="de-stat-value">
          <span className="de-stat-figure">{monthlyFigure}</span>
          <span className="de-stat-sub">{planLabel} · estimate only</span>
        </span>
      </div>
      <div className="de-stat-row">
        <span className="de-stat-label">Team scope</span>
        <span className="de-stat-value">
          <span className="de-stat-figure">
            {users} {users === 1 ? "user" : "users"} · {sites} {sites === 1 ? "site" : "sites"}
          </span>
          <span className="de-stat-sub">{mdrStatus}</span>
        </span>
      </div>
      <div className="de-stat-row">
        <span className="de-stat-label">Due today</span>
        <span className="de-stat-value">
          <span className="de-stat-figure is-gold">$0</span>
          <span className="de-stat-sub">No card required</span>
        </span>
      </div>
    </div>
  );
}

export function BuildDrawer({
  children,
  defaultOpen = false,
  openOnDesktop = false,
  testId,
}: {
  children: ReactNode;
  defaultOpen?: boolean;
  /** Starts open on desktop widths (>= 1024px) and collapsed on phones. */
  openOnDesktop?: boolean;
  testId?: string;
}) {
  const [open, setOpen] = useState(
    () => defaultOpen || (openOnDesktop && typeof window !== "undefined" && window.innerWidth >= 1024),
  );
  const id = useId();
  return (
    <div className={"de-build-drawer" + (open ? " is-open" : "")} data-testid={testId}>
      <button
        type="button"
        className="de-build-drawer-toggle"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((v) => !v)}
        data-testid={testId ? testId + "-toggle" : undefined}
      >
        <span>What&apos;s in your build</span>
        <span className="de-build-drawer-chevron" aria-hidden="true">
          {open ? "−" : "+"}
        </span>
      </button>
      <div id={id} className="de-build-drawer-panel" hidden={!open}>
        {children}
      </div>
    </div>
  );
}

export function mdrStatusLabel(mdrIncluded: boolean, mdrAddonSelected: boolean): string {
  if (mdrIncluded) return "24/7 MDR included";
  if (mdrAddonSelected) return "24/7 MDR added as a paid add-on";
  return "24/7 MDR available as a paid add-on";
}
