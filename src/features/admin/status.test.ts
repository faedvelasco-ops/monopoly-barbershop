import { describe, expect, it } from "vitest";
import { countLabel, NEXT_STATUSES } from "./status";

describe("admin status helpers", () => {
  it("pluralizes counts", () => {
    expect(countLabel("confirmed", 1)).toBe("1 confirmada");
    expect(countLabel("confirmed", 3)).toBe("3 confirmadas");
    expect(countLabel("pending", 2)).toBe("2 pendientes");
  });

  it("never reopens terminal states (mirrors the DB function)", () => {
    expect(NEXT_STATUSES.cancelled).toEqual([]);
    expect(NEXT_STATUSES.completed).toEqual([]);
  });
});
