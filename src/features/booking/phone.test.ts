import { describe, expect, it } from "vitest";
import { normalizePhone } from "./phone";

describe("normalizePhone", () => {
  it.each([
    ["55 1234 5678", "+525512345678"],
    ["(55) 1234-5678", "+525512345678"],
    ["+52 55 1234 5678", "+525512345678"],
    ["0052 55 1234 5678", "+525512345678"],
    ["+1 (212) 555-0100", "+12125550100"],
  ])("%s → %s", (input, expected) => {
    expect(normalizePhone(input, "52")).toBe(expected);
  });

  it.each(["", "abc", "12", "+0 55 1234 5678", "55 1234 5678 ext 3", "+52 55 1234 5678 9012 34"])(
    "rejects %j",
    (input) => {
      expect(normalizePhone(input, "52")).toBeNull();
    },
  );
});
