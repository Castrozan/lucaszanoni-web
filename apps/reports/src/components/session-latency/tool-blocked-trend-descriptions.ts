import {
  formatActiveHours,
  formatShare,
  formatWholePercent,
} from "./session-latency-figures";
import {
  TOOL_BLOCKED_SHARE_TARGET,
  type ToolBlockedPeriodComparison,
  type ToolBlockedTrendPoint,
} from "./tool-blocked-trend-figures";

export function describeToolBlockedTrend(
  harness: string,
  trend: readonly ToolBlockedTrendPoint[],
  comparison: ToolBlockedPeriodComparison,
): string {
  const firstDay = trend[0]?.day ?? "";
  const lastDay = trend[trend.length - 1]?.day ?? "";
  return [
    `${harness} tool-blocked share per day from ${firstDay} to ${lastDay}`,
    `${formatShare(comparison.previousPeriod.toolBlockedShare)} over the previous 7 days`,
    `${formatShare(comparison.latestPeriod.toolBlockedShare)} over the latest 7 days`,
    `target ${formatWholePercent(TOOL_BLOCKED_SHARE_TARGET)}. Each day's figures are in the table below.`,
  ].join(", ");
}

export function describeTrendPoint(point: ToolBlockedTrendPoint): string {
  if (point.weight === "none") {
    return `${point.day}: no active time`;
  }
  const thinNote = point.weight === "thin" ? ", too little time to judge" : "";
  return `${point.day}: ${formatShare(point.toolBlockedShare)} tool-blocked of ${formatActiveHours(point.activeSeconds)} active h${thinNote}`;
}
