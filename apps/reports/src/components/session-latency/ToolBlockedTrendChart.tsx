import {
  formatActiveHours,
  formatWholePercent,
} from "./session-latency-figures";
import { describeToolBlockedTrend } from "./tool-blocked-trend-descriptions";
import {
  AXIS_SHARES,
  HOURS_BOTTOM,
  HOURS_TOP,
  LABEL_FONT_SIZE,
  LABEL_GAP,
  PLOT_LEFT,
  PLOT_RIGHT,
  VIEW_HEIGHT,
  VIEW_WIDTH,
  hoursBarHeight,
  isLabelledDay,
  layOutColumns,
  shareToY,
  type TrendChartColumns,
} from "./tool-blocked-trend-chart-layout";
import {
  THIN_DAY_ACTIVE_SECONDS_LIMIT,
  TOOL_BLOCKED_SHARE_TARGET,
  type ToolBlockedPeriod,
  type ToolBlockedPeriodComparison,
  type ToolBlockedTrendPoint,
} from "./tool-blocked-trend-figures";
import { ToolBlockedTrendDayColumn } from "./ToolBlockedTrendDayColumn";
import { ToolBlockedTrendLegend } from "./ToolBlockedTrendLegend";

export interface ToolBlockedTrendChartProps {
  readonly harness: string;
  readonly trend: readonly ToolBlockedTrendPoint[];
  readonly comparison: ToolBlockedPeriodComparison;
}

function PeriodSegment({
  period,
  periodName,
  trend,
  columns,
}: {
  readonly period: ToolBlockedPeriod;
  readonly periodName: string;
  readonly trend: readonly ToolBlockedTrendPoint[];
  readonly columns: TrendChartColumns;
}) {
  const firstIndex = trend.findIndex((point) => point.day === period.firstDay);
  const lastIndex = trend.findIndex((point) => point.day === period.lastDay);
  if (
    period.toolBlockedShare === null ||
    firstIndex === -1 ||
    lastIndex === -1
  ) {
    return null;
  }
  const y = shareToY(period.toolBlockedShare);
  return (
    <line
      data-period={periodName}
      x1={columns.spanStart(firstIndex)}
      x2={columns.spanEnd(lastIndex)}
      y1={y}
      y2={y}
      strokeWidth={2.5}
      strokeLinecap="round"
      className="stroke-primary"
    />
  );
}

function HorizontalRule({ y }: { readonly y: number }) {
  return (
    <line
      x1={PLOT_LEFT}
      x2={PLOT_RIGHT}
      y1={y}
      y2={y}
      className="stroke-border"
    />
  );
}

export function ToolBlockedTrendChart({
  harness,
  trend,
  comparison,
}: ToolBlockedTrendChartProps) {
  const columns = layOutColumns(trend.length);
  const largestActiveSeconds = Math.max(
    THIN_DAY_ACTIVE_SECONDS_LIMIT,
    ...trend.map((point) => point.activeSeconds),
  );
  const targetY = shareToY(TOOL_BLOCKED_SHARE_TARGET);
  return (
    <figure className="mt-4 mb-2">
      <div className="overflow-x-auto [direction:rtl]">
        <svg
          role="img"
          aria-label={describeToolBlockedTrend(harness, trend, comparison)}
          viewBox={`0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}`}
          className="h-auto w-full min-w-[720px] [direction:ltr]"
          fontSize={LABEL_FONT_SIZE}
        >
          {AXIS_SHARES.map((share) => (
            <g key={share}>
              <HorizontalRule y={shareToY(share)} />
              <text
                x={PLOT_LEFT - LABEL_GAP}
                y={shareToY(share)}
                textAnchor="end"
                dominantBaseline="middle"
                className="fill-muted-foreground"
              >
                {formatWholePercent(share)}
              </text>
            </g>
          ))}
          <line
            data-target-line=""
            x1={PLOT_LEFT}
            x2={PLOT_RIGHT}
            y1={targetY}
            y2={targetY}
            strokeDasharray="6 4"
            strokeWidth={1.5}
            className="stroke-status-positive"
          />
          <text
            x={PLOT_RIGHT + LABEL_GAP}
            y={targetY}
            dominantBaseline="middle"
            className="fill-status-positive"
          >
            target {formatWholePercent(TOOL_BLOCKED_SHARE_TARGET)}
          </text>
          <PeriodSegment
            period={comparison.previousPeriod}
            periodName="previous"
            trend={trend}
            columns={columns}
          />
          <PeriodSegment
            period={comparison.latestPeriod}
            periodName="latest"
            trend={trend}
            columns={columns}
          />
          {trend.map((point, index) => (
            <ToolBlockedTrendDayColumn
              key={point.day}
              point={point}
              centerX={columns.center(index)}
              hoursBarWidth={columns.hoursBarWidth}
              hoursBarHeight={hoursBarHeight(
                point.activeSeconds,
                largestActiveSeconds,
              )}
              showsDayLabel={isLabelledDay(index, trend.length)}
            />
          ))}
          <HorizontalRule y={HOURS_BOTTOM} />
          <text
            x={PLOT_RIGHT + LABEL_GAP}
            y={HOURS_TOP}
            dominantBaseline="hanging"
            className="fill-muted-foreground"
          >
            {formatActiveHours(largestActiveSeconds)} h
          </text>
          <text
            x={PLOT_RIGHT + LABEL_GAP}
            y={HOURS_BOTTOM}
            className="fill-muted-foreground"
          >
            active
          </text>
        </svg>
      </div>
      <ToolBlockedTrendLegend />
    </figure>
  );
}
