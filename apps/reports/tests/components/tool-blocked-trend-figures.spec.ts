import fc from "fast-check";
import { describe, expect, it } from "vitest";
import type { AgentSessionLatencyDay } from "@platform/ingestion-contracts";
import {
  COMPARISON_PERIOD_DAYS,
  THIN_DAY_ACTIVE_SECONDS_LIMIT,
  buildToolBlockedTrend,
  calendarDaysEndingOn,
  chartedDaysEndingOn,
  compareToolBlockedPeriods,
  daysBeforeChart,
  newestReportedDay,
  toolBlockedShareOf,
  weighDay,
} from "../../src/components/session-latency/tool-blocked-trend-figures";
import { latencyDayWith } from "./session-latency-day-fixture";

const MILLISECONDS_PER_DAY = 86_400_000;
const FIRST_DAY_TIME = Date.parse("2025-01-01T00:00:00Z");

function dayAtOffset(offset: number): string {
  return new Date(FIRST_DAY_TIME + offset * MILLISECONDS_PER_DAY)
    .toISOString()
    .slice(0, 10);
}

const calendarDayArbitrary = fc.integer({ min: 0, max: 800 }).map(dayAtOffset);

const latencyDayArbitrary = fc
  .record({
    day: calendarDayArbitrary,
    activeSeconds: fc.oneof(
      fc.constant(0),
      fc.integer({ min: 1, max: THIN_DAY_ACTIVE_SECONDS_LIMIT * 40 }),
    ),
    toolBlockedFraction: fc.double({ min: 0, max: 1, noNaN: true }),
  })
  .map(({ day, activeSeconds, toolBlockedFraction }) =>
    latencyDayWith({
      day,
      activeSeconds,
      toolBlockedSeconds: activeSeconds * toolBlockedFraction,
    }),
  );

const latencyDaysArbitrary = fc.uniqueArray(latencyDayArbitrary, {
  selector: (day) => day.day,
  maxLength: 40,
});

function dailyShares(days: readonly AgentSessionLatencyDay[]): number[] {
  return days
    .filter((day) => day.activeSeconds > 0)
    .map((day) => day.toolBlockedSeconds / day.activeSeconds);
}

describe("tool-blocked share over days", () => {
  it("weights by active time rather than averaging days", () => {
    const days = [
      latencyDayWith({ activeSeconds: 100, toolBlockedSeconds: 100 }),
      latencyDayWith({
        day: "2026-12-06",
        activeSeconds: 900,
        toolBlockedSeconds: 0,
      }),
    ];

    expect(toolBlockedShareOf(days)).toBeCloseTo(0.1);
  });

  it("has no share without active time and otherwise lies between the extreme daily shares", () => {
    fc.assert(
      fc.property(latencyDaysArbitrary, (days) => {
        const share = toolBlockedShareOf(days);
        const shares = dailyShares(days);
        if (shares.length === 0) {
          expect(share).toBeNull();
          return;
        }
        expect(share).not.toBeNull();
        expect(share!).toBeGreaterThanOrEqual(Math.min(...shares) - 1e-9);
        expect(share!).toBeLessThanOrEqual(Math.max(...shares) + 1e-9);
      }),
    );
  });
});

describe("calendar days", () => {
  it("lists consecutive calendar days oldest first ending on the given day", () => {
    fc.assert(
      fc.property(
        calendarDayArbitrary,
        fc.integer({ min: 1, max: 90 }),
        (lastDay, dayCount) => {
          const days = calendarDaysEndingOn(lastDay, dayCount);
          expect(days).toHaveLength(dayCount);
          expect(days[dayCount - 1]).toBe(lastDay);
          days.slice(1).forEach((day, index) => {
            expect(
              Date.parse(`${day}T00:00:00Z`) -
                Date.parse(`${days[index]}T00:00:00Z`),
            ).toBe(MILLISECONDS_PER_DAY);
          });
        },
      ),
    );
  });

  it("crosses month and year ends", () => {
    expect(calendarDaysEndingOn("2027-01-01", 3)).toEqual([
      "2026-12-30",
      "2026-12-31",
      "2027-01-01",
    ]);
  });

  it("charts the window but never fewer days than the two compared periods", () => {
    expect(chartedDaysEndingOn("2026-12-13", 5)).toHaveLength(
      COMPARISON_PERIOD_DAYS * 2,
    );
    expect(chartedDaysEndingOn("2026-12-13", 30)).toHaveLength(30);
    expect(chartedDaysEndingOn("2026-12-13", 14)[0]).toBe("2026-11-30");
  });

  it("finds the newest day across every harness", () => {
    expect(
      newestReportedDay([
        { harness: "claude", days: [latencyDayWith({ day: "2026-12-12" })] },
        { harness: "codex", days: [] },
        {
          harness: "opencode",
          days: [
            latencyDayWith({ day: "2026-12-13" }),
            latencyDayWith({ day: "2026-11-01" }),
          ],
        },
      ]),
    ).toBe("2026-12-13");
    expect(newestReportedDay([{ harness: "codex", days: [] }])).toBeNull();
  });
});

describe("comparing the latest 7 days with the 7 before them", () => {
  it("splits the 14 days ending on the newest day into two adjacent periods", () => {
    const comparison = compareToolBlockedPeriods([], "2026-12-13");

    expect(comparison.previousPeriod).toMatchObject({
      firstDay: "2026-11-30",
      lastDay: "2026-12-06",
      activeSeconds: 0,
      toolBlockedShare: null,
    });
    expect(comparison.latestPeriod).toMatchObject({
      firstDay: "2026-12-07",
      lastDay: "2026-12-13",
    });
    expect(comparison.changeInPercentagePoints).toBeNull();
  });

  it("weights each period by active time and reports the change in percentage points", () => {
    const comparison = compareToolBlockedPeriods(
      [
        latencyDayWith({
          day: "2026-12-01",
          activeSeconds: 3000,
          toolBlockedSeconds: 1800,
        }),
        latencyDayWith({
          day: "2026-12-06",
          activeSeconds: 1000,
          toolBlockedSeconds: 600,
        }),
        latencyDayWith({
          day: "2026-12-13",
          activeSeconds: 2000,
          toolBlockedSeconds: 500,
        }),
      ],
      "2026-12-13",
    );

    expect(comparison.previousPeriod.toolBlockedShare).toBeCloseTo(0.6);
    expect(comparison.previousPeriod.activeSeconds).toBe(4000);
    expect(comparison.latestPeriod.toolBlockedShare).toBeCloseTo(0.25);
    expect(comparison.changeInPercentagePoints).toBeCloseTo(-35);
  });

  it("ignores days outside the two periods and derives the change from the period shares", () => {
    fc.assert(
      fc.property(
        latencyDaysArbitrary,
        calendarDayArbitrary,
        (days, newestDay) => {
          const comparedDays = new Set(
            calendarDaysEndingOn(newestDay, COMPARISON_PERIOD_DAYS * 2),
          );
          const comparison = compareToolBlockedPeriods(days, newestDay);
          const comparisonOfComparedDaysOnly = compareToolBlockedPeriods(
            days.filter((day) => comparedDays.has(day.day)),
            newestDay,
          );
          expect(comparison).toEqual(comparisonOfComparedDaysOnly);
          const { previousPeriod, latestPeriod } = comparison;
          if (
            previousPeriod.toolBlockedShare === null ||
            latestPeriod.toolBlockedShare === null
          ) {
            expect(comparison.changeInPercentagePoints).toBeNull();
            return;
          }
          expect(comparison.changeInPercentagePoints).toBeCloseTo(
            (latestPeriod.toolBlockedShare - previousPeriod.toolBlockedShare) *
              100,
          );
        },
      ),
    );
  });
});

describe("daily trend points", () => {
  it("weighs a day by its active time", () => {
    expect(weighDay(0)).toBe("none");
    expect(weighDay(1)).toBe("thin");
    expect(weighDay(THIN_DAY_ACTIVE_SECONDS_LIMIT - 1)).toBe("thin");
    expect(weighDay(THIN_DAY_ACTIVE_SECONDS_LIMIT)).toBe("full");
  });

  it("gives every charted day one point in order, empty where nothing was reported", () => {
    fc.assert(
      fc.property(
        latencyDaysArbitrary,
        calendarDayArbitrary,
        fc.integer({ min: 1, max: 90 }),
        (days, newestDay, windowDays) => {
          const chartedDays = chartedDaysEndingOn(newestDay, windowDays);
          const trend = buildToolBlockedTrend(days, chartedDays);
          const reportedDays = new Map(days.map((day) => [day.day, day]));
          expect(trend.map((point) => point.day)).toEqual(chartedDays);
          trend.forEach((point) => {
            const reportedDay = reportedDays.get(point.day);
            expect(point.activeSeconds).toBe(reportedDay?.activeSeconds ?? 0);
            expect(point.weight).toBe(weighDay(point.activeSeconds));
            expect(point.toolBlockedShare === null).toBe(
              point.activeSeconds === 0,
            );
          });
        },
      ),
    );
  });

  it("lists reported days older than the chart newest first", () => {
    const chartedDays = chartedDaysEndingOn("2026-12-13", 14);
    const days = [
      latencyDayWith({ day: "2026-11-14" }),
      latencyDayWith({ day: "2026-11-30" }),
      latencyDayWith({ day: "2026-11-29" }),
      latencyDayWith({ day: "2026-12-13" }),
    ];

    expect(daysBeforeChart(days, chartedDays)).toEqual([
      "2026-11-29",
      "2026-11-14",
    ]);
    expect(daysBeforeChart(days, [])).toEqual([]);
  });
});
