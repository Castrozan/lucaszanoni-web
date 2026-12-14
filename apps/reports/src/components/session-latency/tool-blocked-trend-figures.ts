import type {
  AgentSessionLatencyDay,
  AgentSessionLatencyHarness,
} from "@platform/ingestion-contracts";

export const TOOL_BLOCKED_SHARE_TARGET = 0.2;
export const THIN_DAY_ACTIVE_SECONDS_LIMIT = 900;
export const COMPARISON_PERIOD_DAYS = 7;

const MILLISECONDS_PER_DAY = 86_400_000;

export type DayWeight = "none" | "thin" | "full";

export interface ToolBlockedPeriod {
  readonly firstDay: string;
  readonly lastDay: string;
  readonly activeSeconds: number;
  readonly toolBlockedShare: number | null;
}

export interface ToolBlockedPeriodComparison {
  readonly previousPeriod: ToolBlockedPeriod;
  readonly latestPeriod: ToolBlockedPeriod;
  readonly changeInPercentagePoints: number | null;
}

export interface ToolBlockedTrendPoint {
  readonly day: string;
  readonly activeSeconds: number;
  readonly toolBlockedShare: number | null;
  readonly weight: DayWeight;
}

export function toolBlockedShareOf(
  days: readonly AgentSessionLatencyDay[],
): number | null {
  const activeSeconds = sumActiveSeconds(days);
  if (activeSeconds === 0) {
    return null;
  }
  const toolBlockedSeconds = days.reduce(
    (total, day) => total + day.toolBlockedSeconds,
    0,
  );
  return toolBlockedSeconds / activeSeconds;
}

export function newestReportedDay(
  harnesses: readonly AgentSessionLatencyHarness[],
): string | null {
  return harnesses
    .flatMap((harnessLatency) => harnessLatency.days.map((day) => day.day))
    .reduce<
      string | null
    >((newestDay, day) => (newestDay === null || day > newestDay ? day : newestDay), null);
}

export function calendarDaysEndingOn(
  lastDay: string,
  dayCount: number,
): string[] {
  const lastDayTime = Date.parse(`${lastDay}T00:00:00Z`);
  return Array.from({ length: dayCount }, (_, index) =>
    new Date(lastDayTime - (dayCount - 1 - index) * MILLISECONDS_PER_DAY)
      .toISOString()
      .slice(0, 10),
  );
}

export function chartedDaysEndingOn(
  newestDay: string,
  windowDays: number,
): string[] {
  return calendarDaysEndingOn(
    newestDay,
    Math.max(windowDays, COMPARISON_PERIOD_DAYS * 2),
  );
}

export function compareToolBlockedPeriods(
  days: readonly AgentSessionLatencyDay[],
  newestDay: string,
): ToolBlockedPeriodComparison {
  const comparedDays = calendarDaysEndingOn(
    newestDay,
    COMPARISON_PERIOD_DAYS * 2,
  );
  const previousPeriod = summarizePeriod(
    days,
    comparedDays.slice(0, COMPARISON_PERIOD_DAYS),
  );
  const latestPeriod = summarizePeriod(
    days,
    comparedDays.slice(COMPARISON_PERIOD_DAYS),
  );
  const changeInPercentagePoints =
    previousPeriod.toolBlockedShare === null ||
    latestPeriod.toolBlockedShare === null
      ? null
      : (latestPeriod.toolBlockedShare - previousPeriod.toolBlockedShare) * 100;
  return { previousPeriod, latestPeriod, changeInPercentagePoints };
}

export function weighDay(activeSeconds: number): DayWeight {
  if (activeSeconds === 0) {
    return "none";
  }
  return activeSeconds < THIN_DAY_ACTIVE_SECONDS_LIMIT ? "thin" : "full";
}

export function buildToolBlockedTrend(
  days: readonly AgentSessionLatencyDay[],
  chartedDays: readonly string[],
): ToolBlockedTrendPoint[] {
  const daysByDate = new Map(days.map((day) => [day.day, day]));
  return chartedDays.map((chartedDay) => {
    const reportedDay = daysByDate.get(chartedDay);
    const activeSeconds = reportedDay?.activeSeconds ?? 0;
    return {
      day: chartedDay,
      activeSeconds,
      toolBlockedShare: reportedDay ? toolBlockedShareOf([reportedDay]) : null,
      weight: weighDay(activeSeconds),
    };
  });
}

export function daysBeforeChart(
  days: readonly AgentSessionLatencyDay[],
  chartedDays: readonly string[],
): string[] {
  const firstChartedDay = chartedDays[0];
  if (firstChartedDay === undefined) {
    return [];
  }
  return days
    .map((day) => day.day)
    .filter((day) => day < firstChartedDay)
    .sort((day, otherDay) => otherDay.localeCompare(day));
}

function sumActiveSeconds(days: readonly AgentSessionLatencyDay[]): number {
  return days.reduce((total, day) => total + day.activeSeconds, 0);
}

function summarizePeriod(
  days: readonly AgentSessionLatencyDay[],
  periodDays: readonly string[],
): ToolBlockedPeriod {
  const periodDaySet = new Set(periodDays);
  const daysInPeriod = days.filter((day) => periodDaySet.has(day.day));
  return {
    firstDay: periodDays[0] ?? "",
    lastDay: periodDays[periodDays.length - 1] ?? "",
    activeSeconds: sumActiveSeconds(daysInPeriod),
    toolBlockedShare: toolBlockedShareOf(daysInPeriod),
  };
}
