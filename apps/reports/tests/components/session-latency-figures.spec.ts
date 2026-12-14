import { describe, expect, it } from "vitest";
import {
  formatActiveHours,
  formatPercentagePointChange,
  formatShare,
  formatShareOfActiveTime,
  formatShortDay,
  formatWholePercent,
  rankNewestDayFirst,
} from "../../src/components/session-latency/session-latency-figures";
import { latencyDayWith } from "./session-latency-day-fixture";

describe("session latency figures", () => {
  it("writes active time in hours with one decimal", () => {
    expect(formatActiveHours(7200.5)).toBe("2.0");
    expect(formatActiveHours(5400)).toBe("1.5");
    expect(formatActiveHours(0)).toBe("0.0");
    expect(formatActiveHours(180)).toBe("0.1");
  });

  it("writes a sliver of active time as under a tenth of an hour instead of zero", () => {
    expect(formatActiveHours(1)).toBe("<0.1");
    expect(formatActiveHours(179)).toBe("<0.1");
  });

  it("writes a share with one decimal and a dash when there is none", () => {
    expect(formatShare(0.25)).toBe("25.0%");
    expect(formatShare(0)).toBe("0.0%");
    expect(formatShare(null)).toBe("–");
  });

  it("writes a share of active time and refuses to divide by zero active time", () => {
    expect(formatShareOfActiveTime(250, 1000)).toBe("25.0%");
    expect(formatShareOfActiveTime(1, 3)).toBe("33.3%");
    expect(formatShareOfActiveTime(0, 0)).toBe("–");
  });

  it("signs a percentage point change and drops the sign when it rounds to nothing", () => {
    expect(formatPercentagePointChange(-21.94)).toBe("−21.9 pp");
    expect(formatPercentagePointChange(3)).toBe("+3.0 pp");
    expect(formatPercentagePointChange(-0.04)).toBe("0.0 pp");
    expect(formatPercentagePointChange(0)).toBe("0.0 pp");
    expect(formatPercentagePointChange(null)).toBe("–");
  });

  it("shortens a day to month and day and a share to whole percent", () => {
    expect(formatShortDay("2026-12-05")).toBe("12-05");
    expect(formatWholePercent(0.2)).toBe("20%");
  });

  it("orders days newest first without touching the input order", () => {
    const days = [
      latencyDayWith({ day: "2026-12-04" }),
      latencyDayWith({ day: "2026-12-06" }),
      latencyDayWith({ day: "2026-12-05" }),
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
});
