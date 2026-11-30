import { beforeAll, describe, expect, it, vi } from "vitest";

describe("isPrimarySite", () => {
  let isPrimarySite: (url?: string) => boolean;
  beforeAll(async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "sb_publishable_test_key_0000000000");
    ({ isPrimarySite } = await import("./env"));
  });

  it("allows indexing only on mesinstitute.com", () => {
    expect(isPrimarySite("https://mesinstitute.com")).toBe(true);
    expect(isPrimarySite("https://www.mesinstitute.com/")).toBe(true);
    expect(isPrimarySite("https://mes-institute-bice.vercel.app")).toBe(false);
    expect(isPrimarySite("https://mes-institute-git-main-ai-1509.vercel.app")).toBe(false);
    expect(isPrimarySite("http://localhost:3000")).toBe(false);
    expect(isPrimarySite("https://mesinstitute.com.example.net")).toBe(false);
  });
});
