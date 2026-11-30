import { describe, expect, it } from "vitest";
import { detectProvider, joinWindow, normaliseJoinUrl } from "../live/provider";

describe("live provider", () => {
  it("detects providers and rejects non-https", () => {
    expect(detectProvider("https://us02web.zoom.us/j/123")).toBe("zoom");
    expect(detectProvider("https://meet.google.com/abc-defg-hij")).toBe("google_meet");
    expect(detectProvider("https://classroom.example.com/room")).toBe("custom");
    expect(detectProvider("http://zoom.us/j/1")).toBeNull();
    expect(detectProvider("javascript:alert(1)")).toBeNull();
    expect(normaliseJoinUrl(null)).toBeNull();
  });
  it("computes the join window", () => {
    const start = new Date("2026-12-05T10:00:00Z");
    expect(joinWindow(start, 90, new Date("2026-12-05T09:40:00Z")).state).toBe("upcoming");
    expect(joinWindow(start, 90, new Date("2026-12-05T09:50:00Z")).state).toBe("open");
    expect(joinWindow(start, 90, new Date("2026-12-05T11:40:00Z")).state).toBe("open");
    expect(joinWindow(start, 90, new Date("2026-12-05T11:50:00Z")).state).toBe("ended");
  });
});
