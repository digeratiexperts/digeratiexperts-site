import { createHash } from "node:crypto";

/** Portal claims the Hub adds under the `portal` scope. */
export interface HubPortalClaims {
  portalClientId: string | null;
  hubAccountId: string | number | null;
  roles: string[];
  billingAccess: boolean;
}

export interface HubSessionRecord {
  subject: string;
  email: string;
  claims: HubPortalClaims;
  idToken: string;
  accessToken: string;
  accessExpiresAt: number;
  refreshToken: string | null;
  createdAt: number;
  lastSeenAt: number;
}

/**
 * Server-side store for Hub tokens. The browser holds only an opaque session id
 * in an HttpOnly cookie; the store keys records by SHA-256 of that id, so a
 * leaked store dump cannot be replayed as cookies.
 */
export interface HubSessionStore {
  create(record: HubSessionRecord): Promise<string>;
  get(sessionId: string): Promise<HubSessionRecord | null>;
  update(sessionId: string, patch: Partial<HubSessionRecord>): Promise<void>;
  delete(sessionId: string): Promise<void>;
}

/** Matches the Hub refresh-token lifetimes: 14 days idle, 30 days absolute. */
export const SESSION_IDLE_MS = 14 * 24 * 60 * 60 * 1000;
export const SESSION_ABSOLUTE_MS = 30 * 24 * 60 * 60 * 1000;

function key(sessionId: string): string {
  return createHash("sha256").update(sessionId).digest("hex");
}

export function createMemoryHubSessionStore(options: { newId: () => string; now?: () => number }): HubSessionStore {
  const records = new Map<string, HubSessionRecord>();
  const now = options.now ?? Date.now;

  function sweep() {
    const t = now();
    for (const [k, r] of records) {
      if (t - r.lastSeenAt > SESSION_IDLE_MS || t - r.createdAt > SESSION_ABSOLUTE_MS) records.delete(k);
    }
  }

  return {
    async create(record) {
      sweep();
      const id = options.newId();
      records.set(key(id), { ...record });
      return id;
    },
    async get(sessionId) {
      const record = records.get(key(sessionId));
      if (!record) return null;
      const t = now();
      if (t - record.lastSeenAt > SESSION_IDLE_MS || t - record.createdAt > SESSION_ABSOLUTE_MS) {
        records.delete(key(sessionId));
        return null;
      }
      record.lastSeenAt = t;
      return { ...record };
    },
    async update(sessionId, patch) {
      const record = records.get(key(sessionId));
      if (record) records.set(key(sessionId), { ...record, ...patch });
    },
    async delete(sessionId) {
      records.delete(key(sessionId));
    },
  };
}
