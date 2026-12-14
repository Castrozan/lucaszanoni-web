import {
  formatActiveHours,
  formatPercentagePointChange,
  formatShare,
  formatShortDay,
  formatWholePercent,
} from "./session-latency-figures";
import {
  TOOL_BLOCKED_SHARE_TARGET,
  type ToolBlockedPeriod,
  type ToolBlockedPeriodComparison,
} from "./tool-blocked-trend-figures";

export interface ToolBlockedPeriodFiguresProps {
  readonly comparison: ToolBlockedPeriodComparison;
}

function Figure({
  term,
  value,
  detail,
}: {
  readonly term: string;
  readonly value: string;
  readonly detail: string;
}) {
  return (
    <div>
      <dt className="text-sm text-muted-foreground">{term}</dt>
      <dd className="text-2xl font-semibold">{value}</dd>
      <dd className="text-sm text-muted-foreground">{detail}</dd>
    </div>
  );
}

function PeriodFigure({
  periodName,
  period,
}: {
  readonly periodName: string;
  readonly period: ToolBlockedPeriod;
}) {
  return (
    <Figure
      term={`${periodName} · ${formatShortDay(period.firstDay)} to ${formatShortDay(period.lastDay)}`}
      value={formatShare(period.toolBlockedShare)}
      detail={`of ${formatActiveHours(period.activeSeconds)} active h`}
    />
  );
}

export function ToolBlockedPeriodFigures({
  comparison,
}: ToolBlockedPeriodFiguresProps) {
  return (
    <dl className="mt-3 grid grid-cols-2 gap-x-6 gap-y-3 sm:flex sm:flex-wrap sm:gap-x-10">
      <PeriodFigure
        periodName="previous 7 days"
        period={comparison.previousPeriod}
      />
      <PeriodFigure
        periodName="latest 7 days"
        period={comparison.latestPeriod}
      />
      <Figure
        term="change"
        value={formatPercentagePointChange(comparison.changeInPercentagePoints)}
        detail="percentage points"
      />
      <Figure
        term="target"
        value={formatWholePercent(TOOL_BLOCKED_SHARE_TARGET)}
        detail="of active time"
      />
    </dl>
  );
}
