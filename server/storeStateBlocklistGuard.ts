import type { Response } from "express";
import {
  isBlockedUsRegion,
  normalizeUsRegion,
  storeStateBlocklistPayload,
} from "@shared/storeStateBlocklist";

/** 409 with the published notice when any supplied region is blocked. */
export function rejectIfStoreStateBlocked(
  res: Response,
  ...values: Array<string | null | undefined>
): boolean {
  if (!values.some((value) => isBlockedUsRegion(value))) return false;
  res.status(409).json(storeStateBlocklistPayload());
  return true;
}

/**
 * Require a recognizable US state, then refuse a blocked one.
 * Use this on flows that collect a service, billing, or ship-to state.
 */
export function rejectMissingOrBlockedStoreState(res: Response, value: unknown): boolean {
  const raw = typeof value === "string" ? value : "";
  if (!normalizeUsRegion(raw)) {
    res.status(400).json({
      code: "SERVICE_STATE_REQUIRED",
      error: "A US state is required.",
    });
    return true;
  }
  return rejectIfStoreStateBlocked(res, raw);
}

export function readStateField(body: unknown, keys: string[]): string {
  if (!body || typeof body !== "object") return "";
  const record = body as Record<string, unknown>;
  for (const key of keys) {
    const value = record[key];
    if (typeof value === "string" && value.trim()) return value;
  }
  return "";
}
