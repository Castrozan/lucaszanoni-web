import type { AgentSessionLatencyDay } from "@platform/ingestion-contracts";

export const TOOL_BLOCKED_SHARE_TARGET_LABEL = "target 20%";

const SECONDS_PER_HOUR = 3600;
const NO_ACTIVE_TIME_PLACEHOLDER = "–";

export function formatActiveHours(activeSeconds: number): string {
  return (activeSeconds / SECONDS_PER_HOUR).toFixed(1);
}

export function formatShareOfActiveTime(
  seconds: number,
  activeSeconds: number,
): string {
  if (activeSeconds === 0) {
    return NO_ACTIVE_TIME_PLACEHOLDER;
  }
  return `${((seconds / activeSeconds) * 100).toFixed(1)}%`;
}

export function rankNewestDayFirst(
  days: readonly AgentSessionLatencyDay[],
): AgentSessionLatencyDay[] {
  return [...days].sort((day, otherDay) => otherDay.day.localeCompare(day.day));
}

export function formatToolBlockedShareOverWindow(
  days: readonly AgentSessionLatencyDay[],
): string {
  const activeSeconds = days.reduce(
    (total, day) => total + day.activeSeconds,
    0,
  );
  const toolBlockedSeconds = days.reduce(
    (total, day) => total + day.toolBlockedSeconds,
    0,
  );
  return formatShareOfActiveTime(toolBlockedSeconds, activeSeconds);
}
