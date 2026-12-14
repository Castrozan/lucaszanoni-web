import { formatShortDay } from "./session-latency-figures";
import { describeTrendPoint } from "./tool-blocked-trend-descriptions";
import {
  DAY_LABEL_BASELINE,
  HOURS_BOTTOM,
  shareToY,
} from "./tool-blocked-trend-chart-layout";
import type { ToolBlockedTrendPoint } from "./tool-blocked-trend-figures";

const FULL_DAY_DOT_RADIUS = 4.5;
const THIN_DAY_RING_RADIUS = 3;

export interface ToolBlockedTrendDayColumnProps {
  readonly point: ToolBlockedTrendPoint;
  readonly centerX: number;
  readonly hoursBarWidth: number;
  readonly hoursBarHeight: number;
  readonly showsDayLabel: boolean;
}

function ShareMark({
  point,
  centerX,
}: Pick<ToolBlockedTrendDayColumnProps, "point" | "centerX">) {
  if (point.toolBlockedShare === null) {
    return null;
  }
  const centerY = shareToY(point.toolBlockedShare);
  if (point.weight === "full") {
    return (
      <circle
        cx={centerX}
        cy={centerY}
        r={FULL_DAY_DOT_RADIUS}
        className="fill-foreground"
      />
    );
  }
  return (
    <circle
      cx={centerX}
      cy={centerY}
      r={THIN_DAY_RING_RADIUS}
      strokeWidth={1.25}
      className="fill-none stroke-muted-foreground"
    />
  );
}

export function ToolBlockedTrendDayColumn({
  point,
  centerX,
  hoursBarWidth,
  hoursBarHeight,
  showsDayLabel,
}: ToolBlockedTrendDayColumnProps) {
  return (
    <g data-day={point.day} data-weight={point.weight}>
      <title>{describeTrendPoint(point)}</title>
      <ShareMark point={point} centerX={centerX} />
      <rect
        x={centerX - hoursBarWidth / 2}
        y={HOURS_BOTTOM - hoursBarHeight}
        width={hoursBarWidth}
        height={hoursBarHeight}
        className={
          point.weight === "full" ? "fill-muted-foreground" : "fill-text-faint"
        }
      />
      {showsDayLabel ? (
        <text
          x={centerX}
          y={DAY_LABEL_BASELINE}
          textAnchor="middle"
          className="fill-muted-foreground"
        >
          {formatShortDay(point.day)}
        </text>
      ) : null}
    </g>
  );
}
