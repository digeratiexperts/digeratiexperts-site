import { enqueueWebsiteCommand } from "./integrations/enqueueWebsiteCommand";
import { solutionLeadEvent } from "./publicSolutionFallback";
import { loadPublicSolutionRequestsPendingSalesHandoff } from "./publicSolutionRequestPersistence";
import {
  markPublicSolutionRequestSalesHandoffQueuedDurable,
  type PublicSolutionRequest,
} from "./publicSolutionRequestStore";

export type PublicSolutionSalesHandoffDeps = {
  enqueue: typeof enqueueWebsiteCommand;
  listPending: typeof loadPublicSolutionRequestsPendingSalesHandoff;
  markQueued: typeof markPublicSolutionRequestSalesHandoffQueuedDurable;
  now: () => Date;
};

const defaultDeps: PublicSolutionSalesHandoffDeps = {
  enqueue: enqueueWebsiteCommand,
  listPending: loadPublicSolutionRequestsPendingSalesHandoff,
  markQueued: markPublicSolutionRequestSalesHandoffQueuedDurable,
  now: () => new Date(),
};

export async function queuePublicSolutionSalesHandoff(
  record: PublicSolutionRequest,
  deps: PublicSolutionSalesHandoffDeps = defaultDeps,
): Promise<"not_required" | "already_queued" | "queued"> {
  if (!record.salesHandoffRequiredAt) return "not_required";
  if (record.salesHandoffQueuedAt) return "already_queued";

  await deps.enqueue(solutionLeadEvent(record), "lead.created", {
    eventId: record.id,
    correlationId: record.correlationId,
  });
  await deps.markQueued(record.id, deps.now().toISOString());
  return "queued";
}

export async function recoverPublicSolutionSalesHandoffs(
  deps: PublicSolutionSalesHandoffDeps = defaultDeps,
): Promise<{ recovered: number; waiting: number }> {
  const pending = await deps.listPending();
  let recovered = 0;
  for (const record of pending) {
    try {
      const result = await queuePublicSolutionSalesHandoff(record, deps);
      if (result === "queued" || result === "already_queued") recovered += 1;
    } catch (error: any) {
      console.warn("[solution-handoff] Sales handoff still pending:", {
        id: record.id,
        reference: record.reference,
        error: error?.message || error,
      });
    }
  }
  return { recovered, waiting: pending.length - recovered };
}
