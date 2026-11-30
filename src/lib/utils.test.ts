import { describe, expect, it } from "vitest";
import { formatPaise, rpcErrorMessage, safeNext } from "./utils";

describe("safeNext", () => {
  it("allows same-origin relative paths", () => {
    expect(safeNext("/academy/courses")).toBe("/academy/courses");
  });
  it("rejects open-redirect attempts", () => {
    expect(safeNext("https://evil.example")).toBe("/academy");
    expect(safeNext("//evil.example")).toBe("/academy");
    expect(safeNext("/\\evil.example")).toBe("/academy");
    expect(safeNext(null, "/x")).toBe("/x");
  });
});

describe("formatPaise", () => {
  it("formats INR from paise", () => {
    expect(formatPaise(499900)).toMatch(/4,999/);
    expect(formatPaise(null)).toBe("");
  });
});

describe("rpcErrorMessage", () => {
  it("surfaces business-rule messages only", () => {
    expect(rpcErrorMessage({ code: "P0001", message: "This batch is full" })).toBe("This batch is full");
    expect(rpcErrorMessage({ code: "42501", message: "permission denied for table x" })).toMatch(/access/);
    expect(rpcErrorMessage({ code: "XX000", message: "internal detail" })).not.toMatch(/internal/);
  });
});
