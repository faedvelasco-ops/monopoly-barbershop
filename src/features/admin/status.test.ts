import { describe, expect, it } from "vitest";
import { allowedNextStatuses, countLabel, NEXT_STATUSES } from "./status";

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

describe("allowedNextStatuses (DC-02, mirrors admin_set_appointment_status)", () => {
  const startsAt = "2026-11-29T16:00:00.000Z";
  const before = new Date("2026-11-29T15:59:59.000Z");
  const atStart = new Date(startsAt);
  const after = new Date("2026-11-29T16:20:00.000Z");

  it("does not allow completing an appointment that has not started", () => {
    expect(allowedNextStatuses("confirmed", startsAt, before)).toEqual(["cancelled"]);
  });

  it("allows completing from the start time on", () => {
    expect(allowedNextStatuses("confirmed", startsAt, atStart)).toEqual(["completed", "cancelled"]);
    expect(allowedNextStatuses("confirmed", startsAt, after)).toEqual(["completed", "cancelled"]);
  });

  it("keeps the other transitions untouched", () => {
    expect(allowedNextStatuses("pending", startsAt, before)).toEqual(["confirmed", "cancelled"]);
    expect(allowedNextStatuses("cancelled", startsAt, after)).toEqual([]);
    expect(allowedNextStatuses("completed", startsAt, after)).toEqual([]);
  });
});
