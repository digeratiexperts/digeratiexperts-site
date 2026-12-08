import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  db: {
    update: vi.fn(),
    select: vi.fn(),
  },
  sendOrderConfirmation: vi.fn(),
  eventEmit: vi.fn(),
  handOffPaidOrder: vi.fn(),
  raiseAlert: vi.fn(),
  deskCreateTicket: vi.fn(),
  deskContactLookup: vi.fn(),
}));

vi.mock("../db", () => ({ db: mocks.db }));
vi.mock("./notificationService", () => ({
  notificationService: {
    sendOrderConfirmation: mocks.sendOrderConfirmation,
  },
}));
// The paid path must never reach Zoho Desk or Books: these would record a call if it did.
vi.mock("../zoho/zohoClient", () => ({
  zohoClient: { isDeskConfigured: () => true },
}));
vi.mock("../zoho/zohoDesk", () => ({
  zohoDeskService: {
    createTicket: mocks.deskCreateTicket,
    getContactByEmail: mocks.deskContactLookup,
  },
}));
vi.mock("../integrations/hubPaidOrderHandoff", () => ({
  handOffPaidOrder: mocks.handOffPaidOrder,
}));
vi.mock("../integrations/hubPaidOrderAlerts", () => ({
  raisePaidOrderAlert: mocks.raiseAlert,
}));
vi.mock("../eventBus", () => ({
  eventBus: { emit: mocks.eventEmit },
  EventTypes: { LEAD_CREATED: "lead.created" },
}));

import { fulfillPaidOrder, reconcilePaidOrders } from "./orderFulfillment";

const paidOrder = {
  id: "order-1",
  orderNumber: "ORD-TEST-1",
  userId: "user-1",
  clientId: "client-1",
  status: "paid",
  paymentMethod: "zoho",
  lineItems: [],
  subtotal: "100.00",
  tax: "0.00",
  total: "100.00",
  billingEmail: "buyer@example.com",
  billingName: "Test Buyer",
  billingCompany: "Example Co",
  billingAddress: null,
  zohoPaymentId: "pay-1",
  zohoPaymentSessionId: "session-1",
  notes: null,
  paidAt: new Date("2026-08-24T16:00:00Z"),
  createdAt: new Date("2026-08-24T15:55:00Z"),
  updatedAt: new Date("2026-08-24T16:00:00Z"),
};

type ScriptedResult = unknown[] | Error;
let updateResults: ScriptedResult[];
let selectResults: unknown[][];
let updateSets: Array<Record<string, unknown>>;

function nextUpdateResult() {
  const result = updateResults.shift();
  if (result instanceof Error) return Promise.reject(result);
  if (result === undefined) throw new Error("Unexpected db.update().returning() call");
  return Promise.resolve(result);
}

function nextSelectResult() {
  const result = selectResults.shift();
  if (result === undefined) throw new Error("Unexpected db.select() call");
  return Promise.resolve(result);
}

beforeEach(() => {
  updateResults = [];
  selectResults = [];
  updateSets = [];

  mocks.sendOrderConfirmation.mockReset().mockResolvedValue(true);
  mocks.eventEmit.mockReset().mockResolvedValue(undefined);
  mocks.handOffPaidOrder.mockReset().mockResolvedValue({ state: "pending", duplicate: false });
  mocks.raiseAlert.mockReset();
  mocks.deskCreateTicket.mockReset();
  mocks.deskContactLookup.mockReset();

  mocks.db.update.mockReset().mockImplementation(() => ({
    set: (values: Record<string, unknown>) => {
      updateSets.push(values);
      return {
        where: () => ({
          returning: () => nextUpdateResult(),
        }),
      };
    },
  }));

  mocks.db.select.mockReset().mockImplementation(() => ({
    from: () => ({
      where: () => ({
        limit: () => nextSelectResult(),
      }),
    }),
  }));
});

describe("paid-order fulfillment behavior", () => {
  it("hands the paid order to the Hub outbox and leaves it processing, not completed", async () => {
    updateResults.push([{ ...paidOrder }], [{ id: paidOrder.id }]);

    await expect(fulfillPaidOrder(paidOrder.id)).resolves.toBe(true);

    expect(mocks.handOffPaidOrder).toHaveBeenCalledTimes(1);
    expect(mocks.handOffPaidOrder).toHaveBeenCalledWith(expect.objectContaining({ orderNumber: "ORD-TEST-1" }));
    expect(updateSets.map((set) => set.status)).toEqual(["provisioning", "processing"]);
    expect(String(updateSets[1].notes)).toMatch(/\[HANDED_OFF\] at .* \| hubHandoff:pending$/);
    expect(String(updateSets[1].notes)).not.toMatch(/FULFILLED|deskTicket|booksInvoice/);
  });

  it("never opens a Zoho Desk ticket or touches Zoho Books on the paid path", async () => {
    updateResults.push([{ ...paidOrder }], [{ id: paidOrder.id }]);

    await fulfillPaidOrder(paidOrder.id);

    expect(mocks.deskCreateTicket).not.toHaveBeenCalled();
    expect(mocks.deskContactLookup).not.toHaveBeenCalled();
  });

  it("keeps a held order out of completed, says so on the order, and reports it as not fulfilled", async () => {
    mocks.handOffPaidOrder.mockResolvedValueOnce({ state: "held", duplicate: false });
    updateResults.push([{ ...paidOrder }], [{ id: paidOrder.id }]);

    await expect(fulfillPaidOrder(paidOrder.id)).resolves.toBe(false);

    expect(updateSets[1]).toMatchObject({ status: "processing" });
    expect(String(updateSets[1].notes)).toMatch(/hubHandoff:held$/);
    expect(updateSets.map((set) => set.status)).not.toContain("completed");
  });

  it("keeps a failed hand-off out of completed and visible on the order", async () => {
    mocks.handOffPaidOrder.mockResolvedValueOnce({ state: "failed", duplicate: false });
    updateResults.push([{ ...paidOrder }], [{ id: paidOrder.id }]);

    await expect(fulfillPaidOrder(paidOrder.id)).resolves.toBe(false);

    expect(updateSets[1]).toMatchObject({ status: "processing" });
    expect(String(updateSets[1].notes)).toMatch(/hubHandoff:failed$/);
    expect(updateSets.map((set) => set.status)).not.toContain("completed");
  });

  it("returns the order to paid and raises an alert when the outbox cannot be written", async () => {
    mocks.handOffPaidOrder.mockRejectedValueOnce(new Error("outbox write failed"));
    updateResults.push([{ ...paidOrder }], [{ id: paidOrder.id, orderNumber: paidOrder.orderNumber }]);

    await expect(fulfillPaidOrder(paidOrder.id)).resolves.toBe(false);

    expect(updateSets.map((set) => set.status)).toEqual(["provisioning", "paid"]);
    expect(mocks.raiseAlert).toHaveBeenCalledWith(
      expect.objectContaining({ kind: "fulfillment_error", orderId: paidOrder.id, detail: "outbox write failed" }),
    );
  });

  it("does not skip a failing hand-off silently when a confirmation email also fails", async () => {
    mocks.sendOrderConfirmation.mockRejectedValueOnce(new Error("mail down"));
    mocks.handOffPaidOrder.mockRejectedValueOnce(new Error("outbox write failed"));
    updateResults.push([{ ...paidOrder }], [{ id: paidOrder.id, orderNumber: paidOrder.orderNumber }]);

    await expect(fulfillPaidOrder(paidOrder.id)).resolves.toBe(false);
    expect(updateSets.map((set) => set.status)).not.toContain("completed");
    expect(mocks.raiseAlert).toHaveBeenCalledTimes(1);
  });
  it("allows only one concurrent caller to own the paid -> provisioning claim", async () => {
    let releaseConfirmation!: () => void;
    const confirmationGate = new Promise<boolean>((resolve) => {
      releaseConfirmation = () => resolve(true);
    });
    mocks.sendOrderConfirmation.mockImplementationOnce(() => confirmationGate);

    updateResults.push(
      [{ ...paidOrder }],
      [],
      [{ id: paidOrder.id }],
    );
    selectResults.push([{ ...paidOrder, status: "provisioning" }]);

    const first = fulfillPaidOrder(paidOrder.id);
    await vi.waitFor(() => expect(mocks.sendOrderConfirmation).toHaveBeenCalledTimes(1));

    const second = await fulfillPaidOrder(paidOrder.id);
    expect(second).toBe(false);

    releaseConfirmation();
    await expect(first).resolves.toBe(true);

    expect(mocks.sendOrderConfirmation).toHaveBeenCalledTimes(1);
    expect(mocks.eventEmit).not.toHaveBeenCalled();
    expect(updateSets.map((set) => set.status)).toEqual([
      "provisioning",
      "provisioning",
      "processing",
    ]);
  });

  it("returns a claimed order to paid when recording the hand-off fails fatally", async () => {
    updateResults.push(
      [{ ...paidOrder }],
      new Error("completion write failed"),
      [{ id: paidOrder.id, orderNumber: paidOrder.orderNumber }],
    );

    await expect(fulfillPaidOrder(paidOrder.id)).resolves.toBe(false);

    expect(updateSets.map((set) => set.status)).toEqual([
      "provisioning",
      "processing",
      "paid",
    ]);
  });

  it("keeps completed fulfillment idempotent on repeated delivery", async () => {
    updateResults.push([]);
    selectResults.push([
      {
        ...paidOrder,
        status: "completed",
        notes: "[FULFILLED] at 2026-08-24T16:05:00.000Z",
      },
    ]);

    await expect(fulfillPaidOrder(paidOrder.id)).resolves.toBe(false);

    expect(mocks.sendOrderConfirmation).not.toHaveBeenCalled();
    expect(mocks.eventEmit).not.toHaveBeenCalled();
    expect(updateSets.map((set) => set.status)).toEqual(["provisioning"]);
  });

  it("recovers stale provisioning work and fulfills it during reconciliation", async () => {
    updateResults.push(
      [{ id: paidOrder.id, orderNumber: paidOrder.orderNumber }],
      [{ ...paidOrder }],
      [{ id: paidOrder.id }],
    );
    selectResults.push([{ id: paidOrder.id }]);

    await expect(reconcilePaidOrders()).resolves.toEqual({
      recovered: 1,
      attempted: 1,
      fulfilled: 1,
    });

    expect(updateSets.map((set) => set.status)).toEqual([
      "paid",
      "provisioning",
      "processing",
    ]);
    expect(mocks.sendOrderConfirmation).toHaveBeenCalledTimes(1);
  });
});
