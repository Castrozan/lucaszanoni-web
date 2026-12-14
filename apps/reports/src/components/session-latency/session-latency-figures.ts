import type { AgentSessionLatencyDay } from "@platform/ingestion-contracts";

const SECONDS_PER_HOUR = 3600;
const SMALLEST_SHOWN_HOURS = 0.1;
const NO_ACTIVE_TIME_PLACEHOLDER = "–";
const MINUS_SIGN = "−";

export function formatActiveHours(activeSeconds: number): string {
  const activeHours = activeSeconds / SECONDS_PER_HOUR;
  if (activeHours > 0 && activeHours < SMALLEST_SHOWN_HOURS / 2) {
    return `<${SMALLEST_SHOWN_HOURS}`;
  }
  return activeHours.toFixed(1);
}

export function formatShare(share: number | null): string {
  if (share === null) {
    return NO_ACTIVE_TIME_PLACEHOLDER;
  }
  return `${(share * 100).toFixed(1)}%`;
}

export function formatShareOfActiveTime(
  seconds: number,
  activeSeconds: number,
): string {
  return formatShare(activeSeconds === 0 ? null : seconds / activeSeconds);
}

export function formatPercentagePointChange(
  changeInPercentagePoints: number | null,
): string {
  if (changeInPercentagePoints === null) {
    return NO_ACTIVE_TIME_PLACEHOLDER;
  }
  const roundedMagnitude = Math.abs(changeInPercentagePoints).toFixed(1);
  if (Number(roundedMagnitude) === 0) {
    return `${roundedMagnitude} pp`;
  }
  const sign = changeInPercentagePoints < 0 ? MINUS_SIGN : "+";
  return `${sign}${roundedMagnitude} pp`;
}

export function formatShortDay(day: string): string {
  return day.slice(5);
}

export function rankNewestDayFirst(
  days: readonly AgentSessionLatencyDay[],
): AgentSessionLatencyDay[] {
  return [...days].sort((day, otherDay) => otherDay.day.localeCompare(day.day));
}

export function formatWholePercent(share: number): string {
  return `${Math.round(share * 100)}%`;
}
