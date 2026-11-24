import { describe, expect, it } from "vitest";
import { cn } from "./cn";

describe("cn", () => {
  it("lets a later utility override a conflicting earlier one", () => {
    expect(cn("text-sm", "text-3xl")).toBe("text-3xl");
    expect(cn("inline-flex", "hidden md:inline-flex")).toBe("hidden md:inline-flex");
  });

  it("drops falsy values", () => {
    expect(cn("a", false, null, undefined, "b")).toBe("a b");
  });

  it("understands project theme tokens", () => {
    expect(cn("text-muted", "text-accent")).toBe("text-accent");
  });
});
