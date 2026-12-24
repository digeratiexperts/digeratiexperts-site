import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ShieldCheck, AlertTriangle, Download, Search, FileCheck2, Lock } from "lucide-react";
import { portalGet } from "@/lib/portalApi";
import { PortalLayout } from "./PortalLayout";
import { Button } from "@/components/ui/button";
import {
  CHAIN_OF_CUSTODY_SOP_ID,
  CUSTODY_SCENARIO_CATALOG,
  CUSTODY_STATUS_LABELS,
  formatCustodyReceiptMarkdown,
  type CustodyScenarioGroup,
  type PortalCustodySummary,
} from "@shared/chainOfCustody";

interface PortalCustodyResponse {
  version: string;
  sopId: string;
  hubConnected: boolean;
  cases: PortalCustodySummary[];
}

const GROUP_FILTERS: { id: "all" | CustodyScenarioGroup; label: string }[] = [
  { id: "all", label: "All Scenarios (14)" },
  { id: "hardware_lifecycle", label: "Hardware & Shipping" },
  { id: "user_transitions", label: "Onboarding & Offboarding" },
  { id: "legal_forensics", label: "Legal Hold & Forensics" },
  { id: "sanitization_media", label: "Wipe, Disposal & Media" },
];

export default function PortalChainOfCustody() {
  const [groupFilter, setGroupFilter] = useState<"all" | CustodyScenarioGroup>("all");
  const [search, setSearch] = useState("");
  const [selectedCaseId, setSelectedCaseId] = useState<string | null>(null);

  const { data, isLoading } = useQuery<PortalCustodyResponse>({
    queryKey: ["/api/portal/custody"],
    queryFn: () => portalGet<PortalCustodyResponse>("/api/portal/custody"),
  });

  const scenarioGroupMap = useMemo(
    () => new Map(CUSTODY_SCENARIO_CATALOG.map((item) => [item.scenario, item.group])),
    [],
  );

  const filteredCases = useMemo(() => {
    const list = data?.cases ?? [];
    const q = search.trim().toLowerCase();
    return list.filter((c) => {
      if (groupFilter !== "all" && scenarioGroupMap.get(c.scenario) !== groupFilter) return false;
      if (!q) return true;
      return (
        c.caseId.toLowerCase().includes(q) ||
        c.assetRef.toLowerCase().includes(q) ||
        (c.assetSerial ?? "").toLowerCase().includes(q) ||
        c.scenarioLabel.toLowerCase().includes(q)
      );
    });
  }, [data?.cases, groupFilter, scenarioGroupMap, search]);

  const activeCase = filteredCases.find((c) => c.caseId === selectedCaseId) ?? filteredCases[0] ?? null;

  const downloadReceipt = (summary: PortalCustodySummary) => {
    const md = formatCustodyReceiptMarkdown(summary);
    const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `DE-Chain-of-Custody-${summary.caseId}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <PortalLayout title="Chain of Custody">
      <div className="mx-auto max-w-6xl space-y-6 p-4 md:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              <ShieldCheck className="h-4 w-4 text-emerald-500" />
              <span>{CHAIN_OF_CUSTODY_SOP_ID} · Hash-Chained Ledger</span>
            </div>
            <h1 className="mt-1 text-2xl font-bold tracking-tight">Chain of Custody</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Tamper-evident custody receipts, serial handoffs, NIST 800-88 wipe certificates, and legal-hold logs synced from Digerati Experts Intelligence Hub.
            </p>
            <a
              href="/legal/chain-of-custody"
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 inline-flex items-center gap-1.5 text-sm font-medium text-primary underline underline-offset-4"
              data-testid="custody-view-policy"
            >
              <FileCheck2 className="h-3.5 w-3.5" />
              View Policy
            </a>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {GROUP_FILTERS.map((g) => (
            <button
              key={g.id}
              type="button"
              onClick={() => setGroupFilter(g.id)}
              className={`rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                groupFilter === g.id
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-card text-muted-foreground hover:text-foreground"
              }`}
            >
              {g.label}
            </button>
          ))}
          <div className="relative ml-auto min-w-[220px]">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search case, asset, or serial..."
              className="w-full rounded-md border border-border bg-background py-1.5 pl-8 pr-3 text-sm"
            />
          </div>
        </div>

        {isLoading ? (
          <div className="rounded-lg border border-border bg-card p-8 text-center text-sm text-muted-foreground">
            Loading custody ledger...
          </div>
        ) : filteredCases.length === 0 ? (
          <div className="space-y-4 rounded-xl border border-border bg-card p-6">
            <div className="flex items-start gap-3">
              <FileCheck2 className="mt-0.5 h-5 w-5 text-primary" />
              <div>
                <h2 className="text-base font-semibold">No custody cases recorded for this filter yet</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Every hardware shipment, bench intake, RMA, employee offboarding, legal hold, forensic capture, and NIST 800-88 wipe performed for your organization appears here automatically with a verifiable SHA-256 hash chain.
                </p>
              </div>
            </div>
            <div className="grid gap-3 pt-2 sm:grid-cols-2 lg:grid-cols-3">
              {CUSTODY_SCENARIO_CATALOG.filter(
                (s) => groupFilter === "all" || s.group === groupFilter,
              ).map((s) => (
                <div key={s.scenario} className="rounded-lg border border-border/70 bg-background/60 p-3">
                  <div className="text-xs font-semibold text-foreground">{s.label}</div>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{s.controlsSummary}</p>
                  <div className="mt-2 text-[11px] font-medium text-muted-foreground">Retention: {s.retention}</div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="grid gap-4 lg:grid-cols-[340px_1fr]">
            <div className="space-y-2">
              {filteredCases.map((c) => {
                const selected = activeCase?.caseId === c.caseId;
                return (
                  <button
                    key={c.caseId}
                    type="button"
                    onClick={() => setSelectedCaseId(c.caseId)}
                    className={`w-full rounded-lg border p-3.5 text-left transition ${
                      selected ? "border-primary bg-primary/5" : "border-border bg-card hover:border-primary/40"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-semibold">{c.caseId}</span>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ${
                          c.chainVerified
                            ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                            : "bg-amber-500/10 text-amber-600 dark:text-amber-400"
                        }`}
                      >
                        {c.chainVerified ? <ShieldCheck className="h-3 w-3" /> : <AlertTriangle className="h-3 w-3" />}
                        {c.chainVerified ? "Verified" : "Check Chain"}
                      </span>
                    </div>
                    <div className="mt-1 text-sm font-medium">{c.scenarioLabel}</div>
                    <div className="mt-1 flex flex-wrap gap-x-3 text-xs text-muted-foreground">
                      <span>Asset: {c.assetRef}</span>
                      {c.assetSerial && <span>SN: {c.assetSerial}</span>}
                    </div>
                    <div className="mt-1.5 text-[11px] text-muted-foreground">
                      {CUSTODY_STATUS_LABELS[c.status]} · {c.totalEvents} event{c.totalEvents === 1 ? "" : "s"}
                    </div>
                  </button>
                );
              })}
            </div>

            {activeCase && (
              <div className="rounded-xl border border-border bg-card p-5">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-lg font-semibold">{activeCase.scenarioLabel}</h2>
                      {activeCase.status === "quarantined_legal_hold" && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/10 px-2.5 py-0.5 text-xs font-semibold text-rose-600 dark:text-rose-400">
                          <Lock className="h-3 w-3" /> Legal Hold
                        </span>
                      )}
                    </div>
                    <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                      <span>Case: <strong className="font-mono text-foreground">{activeCase.caseId}</strong></span>
                      <span>Asset: <strong className="text-foreground">{activeCase.assetRef}</strong></span>
                      {activeCase.assetSerial && <span>Serial: <strong className="font-mono text-foreground">{activeCase.assetSerial}</strong></span>}
                      {activeCase.headHash && (
                        <span>Head SHA-256: <strong className="font-mono text-foreground">{activeCase.headHash.slice(0, 12)}…</strong></span>
                      )}
                    </div>
                  </div>
                  <Button size="sm" variant="outline" className="gap-1.5" onClick={() => downloadReceipt(activeCase)}>
                    <Download className="h-3.5 w-3.5" />
                    <span>Download Receipt</span>
                  </Button>
                </div>

                <ol className="mt-4 space-y-3">
                  {activeCase.timeline.map((ev) => (
                    <li key={ev.seq} className="rounded-lg border border-border/70 bg-background/60 p-3.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-semibold uppercase tracking-wide text-primary">
                          #{ev.seq} · {ev.eventType.replace(/_/g, " ")}
                        </span>
                        <time className="font-mono text-xs text-muted-foreground">{ev.occurredAt}</time>
                      </div>
                      <p className="mt-1 text-sm text-foreground">{ev.summary}</p>
                      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                        <span>Location: {ev.location}</span>
                        {(ev.fromCustodian || ev.toCustodian) && (
                          <span>Handoff: {ev.fromCustodian ?? "—"} → {ev.toCustodian ?? "—"}</span>
                        )}
                        {ev.sealId && <span>Seal: <code className="font-mono">{ev.sealId}</code></span>}
                        {ev.certificateRef && <span>Cert: <code className="font-mono">{ev.certificateRef}</code></span>}
                        {ev.evidenceSha256 && <span>SHA-256: <code className="font-mono">{ev.evidenceSha256.slice(0, 16)}…</code></span>}
                      </div>
                    </li>
                  ))}
                </ol>
              </div>
            )}
          </div>
        )}
      </div>
    </PortalLayout>
  );
}
