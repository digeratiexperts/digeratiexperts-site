import type { Express, Request, Response } from "express";
import jwt from "jsonwebtoken";
import {
  availabilityForSiteSku,
  isStoreHubAvailabilityEnabled,
  toPublicAvailabilityJson,
  type HubStaffAvailabilityItem,
} from "@shared/storeHubAvailability";
import { toPublicFulfillmentJson } from "@shared/storeHubFulfillment";
import { getJwtSecretOrNull } from "./config/authSecrets";
import { isValidOrderConfirmationToken } from "./orderConfirmationToken";
import {
  applyPrivateCacheHeaders,
  resolveWarehouseStaff,
  sendGenericNotFound,
} from "./warehouseAccess";
import {
  defaultAvailabilitySources,
  loadOrderFulfillment,
  loadPublicAvailability,
  loadStaffAvailability,
  type HubAvailabilitySources,
} from "./storeHubAvailability";

type StoreOrderRow = { id: string; userId?: string | null; clientId?: string | null };

export type FindStoreOrder = (id: string) => Promise<StoreOrderRow | null>;

export interface HubAvailabilityRouteDeps {
  env?: NodeJS.ProcessEnv;
  sources?: HubAvailabilitySources;
  findOrder?: FindStoreOrder;
}

async function defaultFindOrder(id: string): Promise<StoreOrderRow | null> {
  const { db } = await import("./db");
  const { storeOrders } = await import("@shared/schema");
  const { eq, or } = await import("drizzle-orm");
  const [order] = await db
    .select({
      id: storeOrders.id,
      userId: storeOrders.userId,
      clientId: storeOrders.clientId,
    })
    .from(storeOrders)
    .where(or(eq(storeOrders.id, id), eq(storeOrders.zohoPaymentSessionId, id)))
    .limit(1);
  return order ?? null;
}

function flagOn(deps: HubAvailabilityRouteDeps): boolean {
  return isStoreHubAvailabilityEnabled(deps.env ?? process.env);
}

function sourcesOf(deps: HubAvailabilityRouteDeps): HubAvailabilitySources {
  const base = deps.sources ?? defaultAvailabilitySources();
  return { ...base, env: deps.env ?? base.env ?? process.env };
}

type JwtPayload = { userId?: string; clientId?: string; role?: string };

function canReadOrder(req: Request, order: StoreOrderRow): "buyer" | "staff" | "owner" | null {
  if (isValidOrderConfirmationToken(order.id, req.query.ct)) return "buyer";
  if (resolveWarehouseStaff(req)) return "staff";
  const authHeader = req.headers.authorization;
  const token = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : null;
  const secret = getJwtSecretOrNull();
  if (!token || !secret) return null;
  try {
    const decoded = jwt.verify(token, secret) as JwtPayload;
    if (decoded.role === "admin") return "owner";
    const owns =
      (decoded.userId && order.userId && decoded.userId === order.userId) ||
      (decoded.clientId && order.clientId && decoded.clientId === order.clientId);
    return owns ? "owner" : null;
  } catch {
    return null;
  }
}

function staffItemJson(item: HubStaffAvailabilityItem) {
  return {
    ...toPublicAvailabilityJson(item),
    unitCostCents: item.unitCostCents,
    quantityOnHand: item.quantityOnHand,
  };
}

export function registerHubAvailabilityRoutes(app: Express, deps: HubAvailabilityRouteDeps = {}): void {
  app.get("/api/store/availability", async (_req: Request, res: Response) => {
    applyPrivateCacheHeaders(res);
    if (!flagOn(deps)) {
      res.status(404).json({ error: "Not found" });
      return;
    }
    const feed = await loadPublicAvailability(sourcesOf(deps));
    if (!feed) {
      res.json({ source: "none", publishedAt: null, items: [] });
      return;
    }
    res.json({
      source: "hub",
      publishedAt: feed.publishedAt,
      items: [...feed.items.values()].map(toPublicAvailabilityJson),
    });
  });

  app.get("/api/store/availability/:siteSku", async (req: Request, res: Response) => {
    applyPrivateCacheHeaders(res);
    if (!flagOn(deps)) {
      res.status(404).json({ error: "Not found" });
      return;
    }
    const feed = await loadPublicAvailability(sourcesOf(deps));
    const item = availabilityForSiteSku(feed, String(req.params.siteSku ?? ""));
    if (!item) {
      res.json({ source: feed ? "hub" : "none", item: null });
      return;
    }
    res.json({ source: "hub", item: toPublicAvailabilityJson(item) });
  });

  app.get("/api/internal/warehouse/availability", async (req: Request, res: Response) => {
    applyPrivateCacheHeaders(res);
    if (!flagOn(deps) || !resolveWarehouseStaff(req)) {
      sendGenericNotFound(req, res);
      return;
    }
    const feed = await loadStaffAvailability(sourcesOf(deps));
    if (!feed) {
      res.json({ source: "none", publishedAt: null, items: [] });
      return;
    }
    res.json({
      source: "hub",
      publishedAt: feed.publishedAt,
      items: [...feed.items.values()].map(staffItemJson),
    });
  });

  const fulfillmentHandler = async (req: Request, res: Response, staffView: boolean) => {
    applyPrivateCacheHeaders(res);
    if (!flagOn(deps)) {
      if (staffView) sendGenericNotFound(req, res);
      else res.status(404).json({ error: "Not found" });
      return;
    }
    if (staffView && !resolveWarehouseStaff(req)) {
      sendGenericNotFound(req, res);
      return;
    }
    const findOrder = deps.findOrder ?? defaultFindOrder;
    const order = await findOrder(String(req.params.id ?? ""));
    if (!order) {
      res.status(404).json({ error: "Order not found" });
      return;
    }
    if (!staffView) {
      const access = canReadOrder(req, order);
      if (!access) {
        const authHeader = req.headers.authorization;
        const token = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : null;
        res.status(token ? 403 : 401).json({ error: token ? "Access denied" : "Authentication required" });
        return;
      }
    }
    const record = await loadOrderFulfillment(order.id, sourcesOf(deps));
    if (!record) {
      res.json({ source: "none", fulfillment: null });
      return;
    }
    res.json({ source: "hub", fulfillment: toPublicFulfillmentJson(record) });
  };

  app.get("/api/store/orders/:id/fulfillment", (req, res) => {
    void fulfillmentHandler(req, res, false);
  });

  app.get("/api/internal/warehouse/orders/:id/fulfillment", (req, res) => {
    void fulfillmentHandler(req, res, true);
  });
}
