import { describe, expect, it } from "vitest";
import {
  formatActiveHours,
  formatShareOfActiveTime,
  formatToolBlockedShareOverWindow,
  rankNewestDayFirst,
} from "../../src/components/session-latency/session-latency-figures";

function dayWith(overrides: Record<string, unknown>) {
  return {
    day: "2026-12-05",
    sessionCount: 1,
    activeSeconds: 1000,
    modelSeconds: 0,
    toolBlockedSeconds: 0,
    delegationSeconds: 0,
    harnessGapSeconds: 0,
    ...overrides,
  };
}

describe("session latency figures", () => {
  it("writes active time in hours with one decimal", () => {
    expect(formatActiveHours(7200.5)).toBe("2.0");
    expect(formatActiveHours(5400)).toBe("1.5");
    expect(formatActiveHours(0)).toBe("0.0");
  });

  it("writes a share of active time with one decimal", () => {
    expect(formatShareOfActiveTime(250, 1000)).toBe("25.0%");
    expect(formatShareOfActiveTime(1, 3)).toBe("33.3%");
  });

  it("shows a dash instead of dividing by zero active time", () => {
    expect(formatShareOfActiveTime(0, 0)).toBe("–");
  });

  it("orders days newest first without touching the input order", () => {
    const days = [
      dayWith({ day: "2026-12-04" }),
      dayWith({ day: "2026-12-06" }),
      dayWith({ day: "2026-12-05" }),
    ];

    expect(rankNewestDayFirst(days).map((day) => day.day)).toEqual([
      "2026-12-06",
      "2026-12-05",
      "2026-12-04",
    ]);
    expect(days.map((day) => day.day)).toEqual([
      "2026-12-04",
      "2026-12-06",
      "2026-12-05",
    ]);
  });

  it("weights the window tool-blocked share by active time rather than averaging days", () => {
    const days = [
      dayWith({ activeSeconds: 100, toolBlockedSeconds: 100 }),
      dayWith({ day: "2026-12-06", activeSeconds: 900, toolBlockedSeconds: 0 }),
    ];

    expect(formatToolBlockedShareOverWindow(days)).toBe("10.0%");
  });

  it("shows a dash for a window with no active time", () => {
    expect(formatToolBlockedShareOverWindow([])).toBe("–");
    expect(
      formatToolBlockedShareOverWindow([dayWith({ activeSeconds: 0 })]),
    ).toBe("–");
  });
});
