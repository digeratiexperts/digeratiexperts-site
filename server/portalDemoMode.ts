/**
 * Portal demo mode: a fictional "Alamo Industries (Example)" company for demos.
 *
 * It only loads when PORTAL_DEMO_MODE=1, NODE_ENV is not production, and no
 * DATABASE_URL is set (memory mode). Any other combination leaves it off, and
 * production refuses it even if the flag is set. Nothing here reads real client
 * records; every name, address and figure is made up and marked as an example.
 */
import type { Express, RequestHandler } from "express";
import bcrypt from "bcrypt";
import { storage } from "./storage";
import {
  getClient,
  setClient,
  getUser,
  setUser,
  resolveDevPortalAdminPasswordHash,
} from "./portalAuthStore";
import { createRoadmapItem } from "./roadmapStore";
import { saveReview } from "./businessReviewStore";
import { getOrgProfile, setOrgProfile } from "./orgDirectoryStore";
import { createServiceRequest } from "./serviceRequestStore";

export const DEMO_CLIENT_ID = "demo-alamo-example";
export const DEMO_COMPANY_NAME = "Alamo Industries (Example)";
export const DEMO_USER_EMAIL = "dana.whitfield@example.com";
const DEMO_USER_ID = "demo-alamo-user-1";

export function isPortalDemoModeEnabled(env: NodeJS.ProcessEnv = process.env): boolean {
  if (env.NODE_ENV === "production") return false;
  if ((env.PORTAL_DEMO_MODE ?? "").trim() !== "1") return false;
  if ((env.DATABASE_URL ?? "").trim()) return false;
  return true;
}

export function isDemoClient(clientId: string | null | undefined): boolean {
  return isPortalDemoModeEnabled() && clientId === DEMO_CLIENT_ID;
}

const daysAgo = (n: number) => new Date(Date.now() - n * 24 * 60 * 60 * 1000);
const dayString = (n: number) => daysAgo(n).toISOString().slice(0, 10);

export const DEMO_INVOICES = [
  {
    id: "demo-inv-1",
    invoiceNumber: "EXAMPLE-1001",
    amount: "",
    status: "paid",
    issueDate: dayString(45),
    dueDate: dayString(15),
    description: "Example invoice: monthly managed services. Example data, not a real charge.",
  },
  {
    id: "demo-inv-2",
    invoiceNumber: "EXAMPLE-1002",
    amount: "",
    status: "sent",
    issueDate: dayString(10),
    dueDate: dayString(-20),
    description: "Example invoice: monthly managed services. Example data, not a real charge.",
  },
];

export const DEMO_SERVICES = [
  { id: "demo-svc-1", serviceName: "DE ProActive Care (Example)", description: "Example service: managed IT support and monitoring.", status: "active", monthlyPrice: "", startDate: dayString(400) },
  { id: "demo-svc-2", serviceName: "DE Security Foundation (Example)", description: "Example service: endpoint protection and security monitoring.", status: "active", monthlyPrice: "", startDate: dayString(400) },
  { id: "demo-svc-3", serviceName: "DE Backup and Recovery (Example)", description: "Example service: daily backups with restore checks.", status: "active", monthlyPrice: "", startDate: dayString(300) },
  { id: "demo-svc-4", serviceName: "DE Email Protection (Example)", description: "Example service: email filtering and authentication.", status: "active", monthlyPrice: "", startDate: dayString(200) },
];

export const DEMO_CONTRACTS = [
  {
    id: "demo-contract-1",
    contractNumber: "EXAMPLE-MSA",
    title: "Master Services Agreement (Example)",
    description: "Example agreement for the demo company. Not a real contract.",
    status: "countersigned",
    documentType: "agreement",
    sentAt: daysAgo(410).toISOString(),
    expiresAt: null,
    signedAt: daysAgo(400).toISOString(),
    countersignedAt: daysAgo(400).toISOString(),
    pdfUrl: null,
    createdAt: daysAgo(410).toISOString(),
    downloadAvailable: false,
  },
  {
    id: "demo-contract-2",
    contractNumber: "EXAMPLE-SOW-01",
    title: "Managed Services Statement of Work (Example)",
    description: "Example statement of work for the demo company. Not a real contract.",
    status: "countersigned",
    documentType: "sow",
    sentAt: daysAgo(405).toISOString(),
    expiresAt: null,
    signedAt: daysAgo(400).toISOString(),
    countersignedAt: daysAgo(399).toISOString(),
    pdfUrl: null,
    createdAt: daysAgo(405).toISOString(),
    downloadAvailable: false,
  },
];

export const DEMO_ORDERS = [
  {
    id: "demo-order-1",
    orderNumber: "EXAMPLE-ORD-01",
    status: "completed",
    total: "",
    totalMonthly: null,
    totalOneTime: null,
    createdAt: daysAgo(60).toISOString(),
    itemCount: 3,
    title: "Example order: replacement laptops (3)",
    source: "store",
  },
  {
    id: "demo-order-2",
    orderNumber: "EXAMPLE-ORD-02",
    status: "processing",
    total: "",
    totalMonthly: null,
    totalOneTime: null,
    createdAt: daysAgo(5).toISOString(),
    itemCount: 1,
    title: "Example order: docking station",
    source: "store",
  },
];

const DEMO_TICKETS = [
  { id: "demo-ticket-1", subject: "Example: laptop will not connect to the office printer", description: "Example ticket. The front office laptop stopped finding the shared printer after a restart.", status: "open", priority: "medium", category: "hardware", days: 1 },
  { id: "demo-ticket-2", subject: "Example: new starter needs an email account", description: "Example ticket. A new team member starts Monday and needs an email account and laptop.", status: "open", priority: "high", category: "account", days: 2 },
  { id: "demo-ticket-3", subject: "Example: shared drive folder permissions", description: "Example ticket. Two people in accounting need read access to the project folder.", status: "in_progress", priority: "medium", category: "access", days: 3 },
  { id: "demo-ticket-4", subject: "Example: video calls keep dropping", description: "Example ticket. Calls from the meeting room drop after a few minutes.", status: "waiting_on_client", priority: "low", category: "network", days: 5 },
  { id: "demo-ticket-5", subject: "Example: password reset for the shop floor PC", description: "Example ticket. The shared shop floor PC password expired.", status: "resolved", priority: "low", category: "account", days: 9 },
  { id: "demo-ticket-6", subject: "Example: suspicious email reported", description: "Example ticket. A staff member reported an email asking for gift cards.", status: "resolved", priority: "high", category: "security", days: 12 },
];

let seeded = false;

export async function seedPortalDemoCompany(): Promise<boolean> {
  if (!isPortalDemoModeEnabled()) {
    if ((process.env.PORTAL_DEMO_MODE ?? "").trim() === "1") {
      console.warn("[portal-demo] PORTAL_DEMO_MODE is set but demo mode stays off (production, or a database is configured).");
    }
    return false;
  }
  if (seeded) return true;
  seeded = true;

  if (!getClient(DEMO_CLIENT_ID)) {
    setClient({
      id: DEMO_CLIENT_ID,
      companyName: DEMO_COMPANY_NAME,
      contactEmail: "it@example.com",
      contactPhone: "",
      industry: "Manufacturing (Example)",
      primaryContact: "Dana Whitfield",
      status: "active",
      type: "client",
      serviceType: "managed",
      createdAt: new Date(),
    });
  }

  // The demo sign-in uses the same runtime password hash as the dev bootstrap.
  // Without one, the demo user gets an unguessable random password.
  const hash =
    resolveDevPortalAdminPasswordHash() ??
    (await bcrypt.hash(`demo-${Math.random().toString(36).slice(2)}-${Date.now()}`, 12));
  if (!getUser(DEMO_USER_EMAIL)) {
    setUser({
      id: DEMO_USER_ID,
      email: DEMO_USER_EMAIL,
      username: "dana.whitfield",
      password: hash,
      role: "user",
      storeRole: "managed",
      fullName: "Dana Whitfield",
      clientId: DEMO_CLIENT_ID,
      orgRole: "company_it_contact",
      isCompanyItContact: true,
      clientRoles: ["owner", "client_admin", "approver", "billing", "purchaser", "standard"],
      emailVerified: true,
      isActive: true,
    });
  }

  for (const t of DEMO_TICKETS) {
    const created: any = await storage.createPortalTicket({
      clientId: DEMO_CLIENT_ID,
      subject: t.subject,
      description: t.description,
      status: t.status,
      priority: t.priority,
      category: t.category,
      createdBy: DEMO_USER_ID,
    });
    void created;
  }

  const by = { id: "demo-de", name: "Digerati Experts" };
  const now = new Date();
  const roadmap = [
    { title: "Example: turn on multi-factor sign-in for every account", rationale: "Example item. Protects email and files if a password is stolen.", category: "security", priority: "high", targetQuarter: "2027-Q1", status: "approved" },
    { title: "Example: replace the oldest shop floor PCs", rationale: "Example item. Older machines are slow and no longer get security updates.", category: "infrastructure", priority: "medium", targetQuarter: "2027-Q2", status: "proposed" },
    { title: "Example: test a backup restore every quarter", rationale: "Example item. A backup only helps if a restore has been proven to work.", category: "security", priority: "medium", targetQuarter: "2027-Q1", status: "in_progress" },
    { title: "Example: move shared files to a managed cloud drive", rationale: "Example item. Makes files easier to share and recover.", category: "productivity", priority: "low", targetQuarter: "2027-Q3", status: "proposed" },
  ] as const;
  const ids: string[] = [];
  for (const r of roadmap) {
    const item = await createRoadmapItem(
      DEMO_CLIENT_ID,
      { title: r.title, rationale: r.rationale, category: r.category, priority: r.priority, targetQuarter: r.targetQuarter, estimateLow: null, estimateHigh: null, costBasis: "one_time", status: r.status },
      by,
      now,
    );
    ids.push(item.id);
  }

  await saveReview(
    DEMO_CLIENT_ID,
    null,
    {
      title: "Example: quarterly business review",
      period: "2026-Q4",
      meetingOn: dayString(20),
      status: "published",
      summary: "Example review. We went over open tickets, backup checks and the plan for sign-in security. This is example data for the demo company.",
      decisions: [
        "Example: start multi-factor sign-in rollout next quarter.",
        "Example: schedule a backup restore test.",
      ],
      roadmapItemIds: ids.slice(0, 3),
      fileId: null,
    },
    by,
    now,
  );

  // A second fictional employee and a company rule that loaner requests need
  // approval, so Approvals has one example request waiting for the IT contact.
  const staffId = "demo-alamo-user-2";
  if (!getUser("morgan.hale@example.com")) {
    setUser({
      id: staffId,
      email: "morgan.hale@example.com",
      username: "morgan.hale",
      password: await bcrypt.hash(`demo-${Math.random().toString(36).slice(2)}-${Date.now()}`, 12),
      role: "user",
      storeRole: "managed",
      fullName: "Morgan Hale",
      clientId: DEMO_CLIENT_ID,
      orgRole: "employee",
      isCompanyItContact: false,
      clientRoles: ["standard"],
      emailVerified: true,
      isActive: true,
    } as any);
  }
  const profile = await getOrgProfile(DEMO_CLIENT_ID, DEMO_COMPANY_NAME);
  await setOrgProfile(DEMO_CLIENT_ID, { ...profile, approvalRequiredFor: ["loaner_computer"] }, null);
  const submitted = daysAgo(1).toISOString();
  await createServiceRequest({
    type: "loaner_computer",
    accountId: DEMO_CLIENT_ID,
    requestedForUserId: staffId,
    submittedByUserId: staffId,
    status: "pending_approval" as any,
    payload: {
      contactPhone: "555-0101",
      deviceKind: "laptop",
      neededFrom: dayString(-2),
      loanUntil: dayString(-9),
      reason: "Example: laptop is with DE for a battery replacement.",
      approvalFlow: {
        required: true,
        rule: "leader",
        state: "pending",
        approvers: [{ userId: DEMO_USER_ID, name: "Dana Whitfield", email: DEMO_USER_EMAIL, role: "it_contact" }],
      },
    },
    siteId: null,
    site: null,
    customAddress: { street: "100 Example Way", city: "Phoenix", state: "AZ", country: "United States of America", zip: "85001" } as any,
    statusHistory: [{ status: "pending_approval", at: submitted, by: staffId, note: "Example request" } as any],
    submittedAt: submitted,
  });

  console.log(`[portal-demo] Seeded ${DEMO_COMPANY_NAME} with example data.`);
  return true;
}

/** Demo answers for billing-backed reads, only for the demo company in demo mode. */
export function registerPortalDemoRoutes(app: Express, authMiddleware: RequestHandler) {
  const demoUser = (req: any) =>
    isDemoClient(req.user?.clientId) ||
    (isPortalDemoModeEnabled() && req.user?.impersonatingCompanyId === DEMO_CLIENT_ID);

  app.get("/api/portal/demo-mode", authMiddleware, (req: any, res) => {
    res.json({ demo: Boolean(demoUser(req)), companyName: demoUser(req) ? DEMO_COMPANY_NAME : null });
  });

  app.get("/api/portal/invoices", authMiddleware, (req: any, res, next) => {
    if (!demoUser(req)) return next();
    res.json({ invoices: DEMO_INVOICES, zohoConnected: true, demo: true });
  });

  app.get("/api/portal/invoices/:id", authMiddleware, (req: any, res, next) => {
    if (!demoUser(req)) return next();
    const inv = DEMO_INVOICES.find((i) => i.id === req.params.id || i.invoiceNumber === req.params.id);
    if (!inv) return res.status(404).json({ error: "Invoice not found" });
    res.json({ ...inv, balance: 0, currency: "USD", demo: true });
  });

  app.get("/api/portal/services", authMiddleware, (req: any, res, next) => {
    if (!demoUser(req)) return next();
    res.json(DEMO_SERVICES);
  });

  app.get("/api/portal/contracts", authMiddleware, (req: any, res, next) => {
    if (!demoUser(req)) return next();
    res.json({ contracts: DEMO_CONTRACTS, library: [], companyName: DEMO_COMPANY_NAME, companyId: DEMO_CLIENT_ID, matchedDeals: [], source: "demo", demo: true });
  });

  app.get("/api/portal/dashboard", authMiddleware, (req: any, res, next) => {
    if (!demoUser(req)) return next();
    const send = res.json.bind(res);
    res.json = (body: any) => {
      if (body && typeof body === "object" && !Array.isArray(body)) {
        body = {
          ...body,
          activeServices: DEMO_SERVICES.length,
          pendingInvoices: DEMO_INVOICES.filter((i) => i.status !== "paid").length,
          billingStatus: "ok",
          services: DEMO_SERVICES.map((s) => ({ id: s.id, serviceName: s.serviceName, status: s.status, zohoLink: "" })),
        };
      }
      return send(body);
    };
    next();
  });

  app.get("/api/portal/orders", authMiddleware, (req: any, res, next) => {
    if (!demoUser(req)) return next();
    res.json({ orders: DEMO_ORDERS, storeOrders: DEMO_ORDERS, hubOrders: [], storeQuotes: [], companyName: DEMO_COMPANY_NAME, matchedDeals: [], sources: { store: "ok", hub: "ok", storeQuotes: "empty" }, demo: true });
  });
}
