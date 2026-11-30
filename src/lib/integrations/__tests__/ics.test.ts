import { describe, expect, it } from "vitest";
import { buildIcs, foldLine, icsDate, icsEscape } from "../calendar/ics";

describe("ics", () => {
  it("formats UTC dates", () => {
    expect(icsDate(new Date("2026-12-02T04:30:00Z"))).toBe("20261202T043000Z");
  });
  it("escapes text", () => {
    expect(icsEscape("a,b;c\\d\ne")).toBe("a\\,b\;c\\\\d\\ne");
  });
  it("folds long lines at 75 octets", () => {
    const folded = foldLine("DESCRIPTION:" + "x".repeat(200));
    for (const line of folded.split("\r\n")) expect(Buffer.byteLength(line)).toBeLessThanOrEqual(75);
  });
  it("builds a calendar with events", () => {
    const ics = buildIcs("MES Batch", [
      { uid: "s1@mesinstitute.com", title: "Candlestick Reading", start: new Date("2026-12-05T04:30:00Z"), durationMinutes: 90, url: "https://zoom.us/j/1" },
    ], new Date("2026-11-20T00:00:00Z"));
    expect(ics.startsWith("BEGIN:VCALENDAR\r\n")).toBe(true);
    expect(ics).toContain("DTSTART:20261205T043000Z");
    expect(ics).toContain("DTEND:20261205T060000Z");
    expect(ics).toContain("SUMMARY:Candlestick Reading");
    expect(ics.trim().endsWith("END:VCALENDAR")).toBe(true);
  });
});
