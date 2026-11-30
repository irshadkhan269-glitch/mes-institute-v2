import { describe, expect, it, vi } from "vitest";

// No service-role key in unit tests: the limiter must fall back to its in-memory window.
vi.mock("@/lib/supabase/admin", () => ({ createAdminClient: () => null }));

import { clientIp, hashKey, memoryRateLimit, rateLimit } from "./rate-limit";

describe("rateLimit", () => {
  it("allows up to the limit then blocks within the window (in-memory fallback without a service-role key)", async () => {
    const key = `t:${Math.random()}`;
    expect((await rateLimit(key, 2, 60_000)).ok).toBe(true);
    expect((await rateLimit(key, 2, 60_000)).ok).toBe(true);
    const third = await rateLimit(key, 2, 60_000);
    expect(third.ok).toBe(false);
    expect(third.retryAfter).toBeGreaterThan(0);
    expect(third.shared).toBe(false);
  });

  it("memory window resets after it expires", () => {
    const key = `m:${Math.random()}`;
    expect(memoryRateLimit(key, 1, 1).ok).toBe(true);
    return new Promise<void>((resolve) =>
      setTimeout(() => {
        expect(memoryRateLimit(key, 1, 1).ok).toBe(true);
        resolve();
      }, 5),
    );
  });

  it("hashes the client part of the key and keeps the action readable", () => {
    const k = hashKey("enquiry:203.0.113.5");
    expect(k.startsWith("enquiry:")).toBe(true);
    expect(k).not.toContain("203.0.113.5");
    expect(k).toBe(hashKey("enquiry:203.0.113.5"));
    expect(k).not.toBe(hashKey("enquiry:203.0.113.6"));
    expect(k.length).toBeLessThanOrEqual(200);
  });

  it("reads the first forwarded IP", () => {
    expect(clientIp(new Headers({ "x-forwarded-for": "203.0.113.5, 10.0.0.1" }))).toBe("203.0.113.5");
    expect(clientIp(new Headers())).toBe("unknown");
  });
});
