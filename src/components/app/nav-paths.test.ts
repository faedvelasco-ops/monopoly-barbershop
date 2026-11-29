import { describe, expect, it } from "vitest";
import { isActive } from "./nav-paths";

describe("isActive", () => {
  it("treats Vercel's internal '/index' as the home page", () => {
    expect(isActive("/index", "/")).toBe(true);
    expect(isActive("/index", "/servicios")).toBe(false);
  });

  it("matches sections and their sub-pages, but home only exactly", () => {
    expect(isActive("/", "/")).toBe(true);
    expect(isActive("/servicios", "/")).toBe(false);
    expect(isActive("/perfil", "/perfil")).toBe(true);
    expect(isActive("/reservar/paso", "/reservar")).toBe(true);
    expect(isActive("/perfiles", "/perfil")).toBe(false);
  });
});
