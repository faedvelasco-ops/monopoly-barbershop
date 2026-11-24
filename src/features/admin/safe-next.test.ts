import { describe, expect, it } from "vitest";
import { safeAdminNext } from "./safe-next";

describe("safeAdminNext", () => {
  it.each(["/admin", "/admin/citas/123", "/admin?fecha=2026-11-29&barbero=abc"])("allows %s", (next) => {
    expect(safeAdminNext(next)).toBe(next);
  });

  it.each([
    undefined,
    "",
    "https://evil.example",
    "//evil.example/admin",
    "/admin//evil.example",
    "/\\evil.example",
    "/administrator",
    "/servicios",
    "/admin\nSet-Cookie: x",
  ])("falls back to /admin for %j", (next) => {
    expect(safeAdminNext(next)).toBe("/admin");
  });
});
