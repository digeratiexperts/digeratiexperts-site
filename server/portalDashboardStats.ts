import type { Express, Request, RequestHandler, Response } from "express";
import type { ZohoBillingService, ZohoInvoice, ZohoSubscription } from "./zoho/zohoBilling";
import type { HubTicket } from "./integrations/hubTicketsContract";
import {
  normalizeLocalTicketStatus,
  summarizeTicketStatuses,
  type PortalTicketStatus,
} from "./portalDeskTickets";
import { sendStorageUnavailable } from "./storageUnavailableResponse";

/**
 * GET /api/portal/dashboard (W1, journey 10). Every figure is either an exact
 * total from a validated, complete read, or null. A provider failure, a
 * malformed envelope or a partial page never becomes a zero.
 *
 * Scope is the signed-in user only: the email and user id come from the
 * session (req.user / req.userId). Nothing in the query or body is read.
 */

export type BillingStatus = "ok" | "not_linked" | "unavailable";
export type TicketSource = "hub" | "local" | "unavailable";

/** The signed-in user's company tickets in the Hub, or why there are none. */
export type HubTicketsRead =
  | { status: "ok"; tickets: HubTicket[] }
  | { status: "not_linked" }
  | { status: "unavailable" };

export interface DashboardStats {
  openTickets: number | null;
  resolvedTickets: number | null;
  waitingOnClient: number | null;
  activeServices: number | null;
  pendingInvoices: number | null;
  recentTickets: Array<{ id: string; ticketNumber?: string; subject: string; status: PortalTicketStatus; priority?: string; createdAt?: unknown }>;
  services: Array<{ id: string; serviceName: string; status: string; amount?: number; nextBilling?: string; zohoLink: string }>;
  ticketSource: TicketSource;
  billingStatus: BillingStatus;
  /** Back-compat: true when Billing returned validated data. */
  zohoConnected: boolean;
}

export interface DashboardDeps {
  zohoConfigured(): boolean;
  /** The company's Hub tickets the user may see; not_linked falls back to the portal's own rows. */
  hubTickets(user: { id: string; email?: string }): Promise<HubTicketsRead>;
  billing: Pick<ZohoBillingService, "findCustomerByEmailStrict" | "listInvoicesByCustomerStrict" | "listSubscriptionsByCustomerStrict">;
  localTickets(userId: string): Promise<Array<{ id: unknown; ticketNumber?: string | null; subject?: string | null; status?: string | null; priority?: string | null; createdAt?: unknown }>>;
}

const UNPAID = new Set(["unpaid", "overdue"]);

/** A plain-text label only: provider data with object or empty names never reaches the page. */
export function serviceLabel(sub: { plan?: unknown; name?: unknown }): string {
  const plan = sub.plan;
  const planName = typeof plan === "object" && plan !== null ? (plan as { name?: unknown }).name : undefined;
  if (typeof planName === "string" && planName.trim()) return planName.trim();
  if (typeof sub.name === "string" && sub.name.trim()) return sub.name.trim();
  return "Subscription";
}
const LIVE = new Set(["live", "active"]);

function recentFrom(rows: Array<{ id: unknown; ticketNumber?: unknown; subject?: unknown; priority?: unknown; createdAt?: unknown }>, statuses: PortalTicketStatus[]) {
  const out: DashboardStats["recentTickets"] = [];
  for (let i = 0; i < rows.length && out.length < 5; i++) {
    const r = rows[i];
    if (!r || (typeof r.id !== "string" && typeof r.id !== "number")) continue;
    out.push({
      id: String(r.id),
      ticketNumber: typeof r.ticketNumber === "string" ? r.ticketNumber : undefined,
      subject: typeof r.subject === "string" && r.subject ? r.subject : "(no subject)",
      status: statuses[i],
      priority: typeof r.priority === "string" ? r.priority : undefined,
      createdAt: r.createdAt,
    });
  }
  return out;
}

async function loadTickets(deps: DashboardDeps, userId: string, email: string | undefined) {
  const unknown = { openTickets: null, resolvedTickets: null, waitingOnClient: null } as const;
  const read = await deps.hubTickets({ id: userId, email });
  if (read.status === "unavailable") return { ...unknown, recentTickets: [], ticketSource: "unavailable" as const };
  if (read.status === "ok") {
    if (!Array.isArray(read.tickets) || read.tickets.some((t) => !t || typeof t !== "object")) {
      return { ...unknown, recentTickets: [], ticketSource: "unavailable" as const };
    }
    const tickets = [...read.tickets].sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));
    const statuses = tickets.map((t) => normalizeLocalTicketStatus(t.status));
    const recentTickets = recentFrom(
      tickets.map((t) => ({ id: t.id, ticketNumber: t.number, subject: t.subject, priority: t.priority, createdAt: t.createdAt })),
      statuses,
    );
    // The Hub returns the account's whole list, so its counts are exact.
    return { ...summarizeTicketStatuses(statuses), recentTickets, ticketSource: "hub" as const };
  }
  // Not linked to a Hub account: the portal's own tickets are the record.
  const rows = (await deps.localTickets(userId)).filter((t) => t && typeof t === "object");
  const statuses = rows.map((t) => normalizeLocalTicketStatus(t.status));
  return {
    ...summarizeTicketStatuses(statuses),
    recentTickets: recentFrom(
      rows.map((t) => ({ ...t, ticketNumber: t.ticketNumber || `#TK${String(t.id).padStart(3, "0")}` })),
      statuses,
    ),
    ticketSource: "local" as const,
  };
}

async function loadBilling(deps: DashboardDeps, email: string | undefined) {
  const none = { pendingInvoices: null, activeServices: null, services: [] as DashboardStats["services"] };
  if (!deps.zohoConfigured() || !email) return { ...none, billingStatus: "not_linked" as const };
  const customer = await deps.billing.findCustomerByEmailStrict(email);
  if (!customer.ok) return { ...none, billingStatus: "unavailable" as const };
  if (!customer.value) return { ...none, billingStatus: "not_linked" as const };
  const id = customer.value.customer_id;
  const [invoices, subscriptions] = await Promise.all([
    deps.billing.listInvoicesByCustomerStrict(id),
    deps.billing.listSubscriptionsByCustomerStrict(id),
  ]);
  const pendingInvoices = invoices.ok
    ? invoices.value.filter((inv: ZohoInvoice) => UNPAID.has(inv.status.toLowerCase())).length
    : null;
  const live = subscriptions.ok ? subscriptions.value.filter((s: ZohoSubscription) => LIVE.has(s.status.toLowerCase())) : null;
  const services: DashboardStats["services"] = (live ?? []).map((sub) => ({
    id: sub.subscription_id,
    serviceName: serviceLabel(sub),
    status: sub.status,
    amount: typeof sub.amount === "number" && Number.isFinite(sub.amount) ? sub.amount : undefined,
    nextBilling: typeof sub.next_billing_at === "string" ? sub.next_billing_at : undefined,
    zohoLink: `https://billing.zoho.com/app#/subscriptions/${encodeURIComponent(sub.subscription_id)}`,
  }));
  return {
    pendingInvoices,
    activeServices: live ? live.length : null,
    services,
    billingStatus: invoices.ok && subscriptions.ok ? ("ok" as const) : ("unavailable" as const),
  };
}

export async function buildDashboardStats(deps: DashboardDeps, user: { id: string; email?: string }): Promise<DashboardStats> {
  const [tickets, billing] = await Promise.all([loadTickets(deps, user.id, user.email), loadBilling(deps, user.email)]);
  return {
    openTickets: tickets.openTickets,
    resolvedTickets: tickets.resolvedTickets,
    waitingOnClient: tickets.waitingOnClient,
    recentTickets: tickets.recentTickets,
    ticketSource: tickets.ticketSource,
    activeServices: billing.activeServices,
    pendingInvoices: billing.pendingInvoices,
    services: billing.services,
    billingStatus: billing.billingStatus,
    zohoConnected: billing.billingStatus === "ok" || billing.activeServices !== null || billing.pendingInvoices !== null,
  };
}

type DashboardRequest = Request & { user?: { email?: string }; userId?: string };

export function registerPortalDashboardRoute(app: Express, auth: RequestHandler, deps: DashboardDeps): void {
  app.get("/api/portal/dashboard", [auth], async (request: Request, res: Response) => {
    const req = request as DashboardRequest;
    try {
      res.set("Cache-Control", "private, no-store");
      res.json(await buildDashboardStats(deps, { id: req.userId || "", email: req.user?.email }));
    } catch (error: unknown) {
      if (sendStorageUnavailable(res, error)) return;
      console.error("[ERROR] Dashboard fetch failed");
      res.status(500).json({ message: "Failed to load dashboard" });
    }
  });
}
