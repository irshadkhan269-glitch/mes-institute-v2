import { describe, expect, it } from "vitest";
import { retryAfterSeconds } from "./retry";

describe("retryAfterSeconds", () => {
  it("reads per-minute and daily retry hints", () => {
    expect(retryAfterSeconds("Please retry in 45s or upgrade your tier")).toBe(45);
    expect(retryAfterSeconds("Please retry in 23h42m54s or upgrade")).toBe(23 * 3600 + 42 * 60 + 54);
    expect(retryAfterSeconds("retry in 1m30s")).toBe(90);
    expect(retryAfterSeconds("retry in 2.5s")).toBe(2.5);
  });

  it("returns null when there is no usable hint", () => {
    expect(retryAfterSeconds("Internal error")).toBeNull();
    expect(retryAfterSeconds("retry in 500ms")).toBeNull();
  });
});
