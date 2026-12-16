import { useQuery } from "@tanstack/react-query";

export type HubIdpProvider = "microsoft" | "google" | "sso";

export interface HubIdpStatus {
  enabled: boolean;
  providers: HubIdpProvider[];
}

const OFF: HubIdpStatus = { enabled: false, providers: [] };

/** Whether Hub sign-in is switched on for this site, and which buttons to show. */
export function useHubIdpStatus(): HubIdpStatus {
  const { data } = useQuery<HubIdpStatus>({
    queryKey: ["/api/portal/auth/hub/status"],
    queryFn: async () => {
      const res = await fetch("/api/portal/auth/hub/status", { credentials: "include", cache: "no-store" });
      if (!res.ok) return OFF;
      const body = await res.json().catch(() => null);
      if (!body?.enabled || !Array.isArray(body.providers)) return OFF;
      return { enabled: true, providers: body.providers.filter((p: unknown): p is HubIdpProvider => p === "microsoft" || p === "google" || p === "sso") };
    },
    staleTime: 5 * 60 * 1000,
    retry: false,
  });
  return data ?? OFF;
}

export function hubLoginHref(provider: HubIdpProvider, returnTo: string, loginHint?: string): string {
  const params = new URLSearchParams({ provider, returnTo });
  if (loginHint) params.set("login_hint", loginHint);
  return `/api/portal/auth/login?${params.toString()}`;
}

/** Ends the Hub session when there is one; resolves to where the browser should go next. */
export async function endHubSession(): Promise<string | null> {
  try {
    const res = await fetch("/api/portal/auth/logout", { method: "POST", credentials: "include" });
    if (!res.ok) return null;
    const body = await res.json().catch(() => null);
    return typeof body?.redirectTo === "string" ? body.redirectTo : null;
  } catch {
    return null;
  }
}
