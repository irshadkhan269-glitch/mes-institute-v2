import "server-only";
import { createHash } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";

export type RateLimitResult = { ok: boolean; remaining: number; retryAfter: number; shared: boolean };

/**
 * Fixed-window rate limiter keyed by action + client.
 *
 * With SUPABASE_SERVICE_ROLE_KEY set, counts live in Postgres (`public.rate_limit_hit`, service-role only), so
 * limits hold across every serverless instance. Without it — or if the database call fails — it falls back to a
 * per-instance in-memory window, which still blunts bursts. Keys are hashed before they leave the process, so no
 * raw IP address is ever stored.
 */
export async function rateLimit(key: string, limit: number, windowMs: number): Promise<RateLimitResult> {
  const hashed = hashKey(key);
  const admin = sharedClient();
  if (admin) {
    const { data, error } = await admin.rpc("rate_limit_hit", {
      p_key: hashed,
      p_limit: limit,
      p_window_seconds: Math.max(1, Math.round(windowMs / 1000)),
    });
    const row = Array.isArray(data) ? data[0] : null;
    if (!error && row) return { ok: row.allowed, remaining: row.remaining, retryAfter: row.retry_after, shared: true };
    // Fall through to memory — never block legitimate users because the limiter itself had a problem.
  }
  return { ...memoryRateLimit(hashed, limit, windowMs), shared: false };
}

/** "action:client" → "action:<sha256 of client>" — readable action, unreadable client. */
export function hashKey(key: string): string {
  const i = key.indexOf(":");
  const action = i > 0 ? key.slice(0, i) : "rl";
  const rest = i > 0 ? key.slice(i + 1) : key;
  return `${action.slice(0, 40)}:${createHash("sha256").update(rest).digest("hex").slice(0, 40)}`;
}

let cachedClient: ReturnType<typeof createAdminClient> | undefined;
function sharedClient() {
  if (cachedClient === undefined) cachedClient = createAdminClient();
  return cachedClient;
}

/** True when limits are shared across instances (service-role key configured). */
export function isSharedRateLimit(): boolean {
  return sharedClient() !== null;
}

// ─── In-memory fallback (per instance) ───────────────────────────────────────
type Bucket = { count: number; resetAt: number };
const store = new Map<string, Bucket>();

export function memoryRateLimit(key: string, limit: number, windowMs: number) {
  const now = Date.now();
  const bucket = store.get(key);
  if (!bucket || bucket.resetAt <= now) {
    store.set(key, { count: 1, resetAt: now + windowMs });
    if (store.size > 10_000) {
      for (const [k, b] of store) if (b.resetAt <= now) store.delete(k);
    }
    return { ok: true, remaining: limit - 1, retryAfter: 0 };
  }
  bucket.count += 1;
  if (bucket.count > limit) {
    return { ok: false, remaining: 0, retryAfter: Math.ceil((bucket.resetAt - now) / 1000) };
  }
  return { ok: true, remaining: limit - bucket.count, retryAfter: 0 };
}

export function clientIp(headers: Headers) {
  return headers.get("x-forwarded-for")?.split(",")[0]?.trim() || headers.get("x-real-ip") || "unknown";
}
