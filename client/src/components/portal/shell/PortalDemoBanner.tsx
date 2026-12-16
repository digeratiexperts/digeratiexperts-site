import { useQuery } from "@tanstack/react-query";

/**
 * "Example data" label for the demo company. Shown on every portal page while
 * the signed-in account belongs to the demo company (server: PORTAL_DEMO_MODE).
 */
export function usePortalDemoMode(): boolean {
  const q = useQuery<{ demo: boolean } | null>({
    queryKey: ["/api/portal/demo-mode"],
    queryFn: async () => {
      const res = await fetch("/api/portal/demo-mode", { credentials: "include" });
      return res.ok ? res.json() : null;
    },
    staleTime: 5 * 60 * 1000,
    retry: false,
  });
  return Boolean(q.data?.demo);
}

export function PortalDemoBanner() {
  if (!usePortalDemoMode()) return null;
  return (
    <div
      role="note"
      data-testid="portal-demo-banner"
      className="border-b border-[hsl(var(--primary)/0.45)] bg-[hsl(var(--primary)/0.14)] px-4 py-2 text-center text-sm text-foreground"
    >
      <strong className="font-semibold">Example data.</strong>{" "}
      This is a demonstration company with made-up records. Nothing here is a real client record.
    </div>
  );
}
