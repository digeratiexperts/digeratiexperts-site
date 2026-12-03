import { describe, expect, it, vi } from "vitest";
import {
  queuePublicSolutionSalesHandoff,
  recoverPublicSolutionSalesHandoffs,
  type PublicSolutionSalesHandoffDeps,
} from "./publicSolutionSalesHandoff";

const record = (id: string, extra: Record<string, unknown> = {}) => ({
  id,
  correlationId: "22222222-2222-4222-8222-222222222222",
  reference: "DE-ABC123",
  salesHandoffRequiredAt: "2026-12-03T23:00:00.000Z",
  salesHandoffQueuedAt: null,
  selectedNeeds: [],
  fulfillment: { installation: "", remoteSupport: "" },
  contactName: "Riley",
  contactEmail: "r@example.com",
  contactPhone: "4805550100",
  organizationName: "Riley Co",
  intent: "quote",
  ...extra,
}) as any;

function deps(pending: any[] = []): PublicSolutionSalesHandoffDeps {
  return {
    enqueue: vi.fn(async () => ({ eventId: "event" } as any)),
    listPending: vi.fn(async () => pending),
    markQueued: vi.fn(async () => record("marked", { salesHandoffQueuedAt: "2026-12-03T23:01:00.000Z" })),
    now: () => new Date("2026-12-03T23:01:00.000Z"),
  };
}

describe("public solution Sales handoff", () => {
  it("queues the immutable request UUID and marks it only after enqueue succeeds", async () => {
    const d = deps();
    const r = record("11111111-1111-4111-8111-111111111111");
    await expect(queuePublicSolutionSalesHandoff(r, d)).resolves.toBe("queued");
    expect(d.enqueue).toHaveBeenCalledWith(expect.objectContaining({ id: r.id }), "lead.created", {
      eventId: r.id,
      correlationId: r.correlationId,
    });
    expect(d.markQueued).toHaveBeenCalledAfter(d.enqueue as any);
  });

  it("leaves the durable marker pending when the outbox insert fails", async () => {
    const d = deps();
    vi.mocked(d.enqueue).mockRejectedValueOnce(new Error("outbox down"));
    await expect(queuePublicSolutionSalesHandoff(record("11111111-1111-4111-8111-111111111111"), d)).rejects.toThrow("outbox down");
    expect(d.markQueued).not.toHaveBeenCalled();
  });

  it("keeps recovery pending when the durable queued marker fails after the idempotent insert", async () => {
    const d = deps([record("11111111-1111-4111-8111-111111111111")]);
    vi.mocked(d.markQueued).mockRejectedValueOnce(new Error("marker write failed"));
    await expect(recoverPublicSolutionSalesHandoffs(d)).resolves.toEqual({ recovered: 0, waiting: 1 });
    expect(d.enqueue).toHaveBeenCalledTimes(1);
  });

  it("does not backfill a legacy submitted row or requeue an already marked row", async () => {
    const d = deps();
    await expect(queuePublicSolutionSalesHandoff(record("legacy", { salesHandoffRequiredAt: null }), d)).resolves.toBe("not_required");
    await expect(queuePublicSolutionSalesHandoff(record("done", { salesHandoffQueuedAt: "2026-12-03T23:02:00.000Z" }), d)).resolves.toBe("already_queued");
    expect(d.enqueue).not.toHaveBeenCalled();
  });

  it("recovers other pending rows when one enqueue fails", async () => {
    const one = record("11111111-1111-4111-8111-111111111111");
    const two = record("33333333-3333-4333-8333-333333333333");
    const d = deps([one, two]);
    vi.mocked(d.enqueue).mockRejectedValueOnce(new Error("first failed")).mockResolvedValue({ eventId: "second" } as any);
    await expect(recoverPublicSolutionSalesHandoffs(d)).resolves.toEqual({ recovered: 1, waiting: 1 });
    expect(d.enqueue).toHaveBeenCalledTimes(2);
    expect(d.markQueued).toHaveBeenCalledTimes(1);
  });
});
