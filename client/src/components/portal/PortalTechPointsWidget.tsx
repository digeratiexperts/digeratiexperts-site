import { useEffect, useState } from "react";
import { Award, ExternalLink, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Panel } from "@/components/portal/ui";
import {
  fetchTechPointsBalance,
  formatCents,
  formatPoints,
  type CheckoutApiMode,
  type TechPointsBalanceResponse,
} from "@/lib/techpointsCheckout";

interface PortalTechPointsWidgetProps {
  accountId: string;
}

export function PortalTechPointsWidget({ accountId }: PortalTechPointsWidgetProps) {
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState<CheckoutApiMode>("preview");
  const [balance, setBalance] = useState<TechPointsBalanceResponse | null>(null);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    void fetchTechPointsBalance(accountId || "de-portal-client").then((res) => {
      if (!alive) return;
      setBalance(res.data);
      setMode(res.mode);
      setLoading(false);
    });
    return () => {
      alive = false;
    };
  }, [accountId]);

  return (
    <Panel
      id="techpoints-rewards"
      category="account"
      icon={Award}
      title="MSP TechPoints"
      description="Earn points on autopay invoices, hardware kits & reviews"
      actions={
        <span
          className="inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[11px] font-semibold text-amber-600 dark:text-amber-300"
          data-testid="portal-techpoints-mode"
        >
          <Sparkles className="h-3 w-3" aria-hidden="true" />
          {mode === "live" ? "Live" : "Preview (Est.)"}
        </span>
      }
    >
      {loading || !balance ? (
        <div className="space-y-2.5">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-3 w-3/4" />
          <Skeleton className="h-12 w-full" />
        </div>
      ) : (
        <div className="space-y-3.5" data-testid="portal-techpoints-widget">
          <div className="grid grid-cols-3 gap-2">
            <div className="rounded-lg border border-border bg-muted/40 p-2.5">
              <div className="text-[11px] font-medium text-muted-foreground">Balance</div>
              <div className="pt-num text-base font-bold text-foreground">
                {formatPoints(balance.availablePoints)}
              </div>
            </div>
            <div className="rounded-lg border border-border bg-muted/40 p-2.5">
              <div className="text-[11px] font-medium text-muted-foreground">Lifetime</div>
              <div className="pt-num text-base font-bold text-foreground">
                {formatPoints(balance.lifetimeEarned)}
              </div>
            </div>
            <div className="rounded-lg border border-border bg-muted/40 p-2.5">
              <div className="text-[11px] font-medium text-muted-foreground">Cash Back</div>
              <div className="pt-num text-base font-bold text-emerald-600 dark:text-emerald-400">
                {formatCents(balance.availableCashbackCents)}
              </div>
            </div>
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between gap-2 text-xs">
              <span className="text-muted-foreground">
                {balance.progress.nextReward
                  ? `${formatPoints(balance.progress.pointsToNextReward)} pts to ${balance.progress.nextReward.label.split(" (")[0]}`
                  : "All TechPoints reward tiers unlocked"}
              </span>
              <span className="pt-num font-semibold text-amber-600 dark:text-amber-300">
                {balance.progress.progressPct}%
              </span>
            </div>
            <div
              className="h-2 w-full overflow-hidden rounded-full bg-muted"
              role="progressbar"
              aria-valuenow={balance.progress.progressPct}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div
                className="h-full rounded-full bg-gradient-to-r from-amber-500 to-yellow-400 transition-all"
                style={{ width: `${balance.progress.progressPct}%` }}
              />
            </div>
          </div>

          {balance.recentEntries.length > 0 && (
            <div className="space-y-1.5 border-t border-border pt-2.5">
              <div className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                Recent activity
              </div>
              <ul className="space-y-1.5">
                {balance.recentEntries.slice(0, 3).map((entry) => (
                  <li key={entry.id} className="flex items-center justify-between gap-2 text-xs">
                    <span className="truncate text-muted-foreground">{entry.note || entry.source}</span>
                    <span className="pt-num shrink-0 font-semibold text-emerald-600 dark:text-emerald-400">
                      {entry.pointsDelta >= 0 ? `+${formatPoints(entry.pointsDelta)}` : formatPoints(entry.pointsDelta)} pts
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="flex items-center justify-between gap-2 pt-1">
            <span className="text-[11px] text-muted-foreground">2 pts/$1 autopay · 1 pt/$1 hardware</span>
            <Button asChild size="sm" variant="outline" className="border-border bg-card hover:bg-accent">
              <a
                href="/store-v3/checkout"
                target="_blank"
                rel="noopener noreferrer"
                data-testid="button-portal-redeem-techpoints"
              >
                Redeem in Store
                <ExternalLink aria-hidden="true" />
              </a>
            </Button>
          </div>
        </div>
      )}
    </Panel>
  );
}
