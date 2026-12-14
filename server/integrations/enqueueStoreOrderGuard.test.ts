import { beforeEach, describe, expect, it } from "vitest";
import { resetStoreOrderEventMemory, shouldEnqueueStoreOrderEvent } from "./enqueueStoreOrder";

const on = { HUB_PAID_ORDER_HANDOFF: "on" } as NodeJS.ProcessEnv;
const off = {} as NodeJS.ProcessEnv;

beforeEach(() => resetStoreOrderEventMemory());

describe("store.order_created is sent once per order status", () => {
  it("drops a repeat of the same status", () => {
    expect(shouldEnqueueStoreOrderEvent({ id: "o1", status: "pending" }, off)).toBe(true);
    expect(shouldEnqueueStoreOrderEvent({ id: "o1", status: "pending" }, off)).toBe(false);
  });

  it("still sends the paid event when the paid-order hand-off is off, because the Hub uses it to start fulfilment", () => {
    expect(shouldEnqueueStoreOrderEvent({ id: "o1", status: "awaiting_payment" }, off)).toBe(true);
    expect(shouldEnqueueStoreOrderEvent({ id: "o1", status: "paid" }, off)).toBe(true);
    expect(shouldEnqueueStoreOrderEvent({ id: "o1", status: "paid" }, off)).toBe(false);
  });

  it("skips the paid event when the hand-off is on, since the paid-order outbox is the paid signal", () => {
    expect(shouldEnqueueStoreOrderEvent({ id: "o2", status: "awaiting_payment" }, on)).toBe(true);
    expect(shouldEnqueueStoreOrderEvent({ id: "o2", status: "paid" }, on)).toBe(false);
  });

  it("keeps different orders apart", () => {
    expect(shouldEnqueueStoreOrderEvent({ id: "a", status: "pending" }, off)).toBe(true);
    expect(shouldEnqueueStoreOrderEvent({ id: "b", status: "pending" }, off)).toBe(true);
  });
});
