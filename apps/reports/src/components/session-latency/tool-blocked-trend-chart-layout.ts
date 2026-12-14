export const VIEW_WIDTH = 960;
export const VIEW_HEIGHT = 250;
export const PLOT_LEFT = 48;
export const PLOT_RIGHT = 860;
export const SHARE_TOP = 12;
export const SHARE_BOTTOM = 152;
export const HOURS_TOP = 172;
export const HOURS_BOTTOM = 216;
export const DAY_LABEL_BASELINE = 236;
export const LABEL_FONT_SIZE = 11;
export const LABEL_GAP = 8;
export const AXIS_SHARES = [0, 0.5, 1] as const;

const PERIOD_SEGMENT_INSET = 4;
const HOURS_BAR_WIDTH_RATIO = 0.55;

export interface TrendChartColumns {
  readonly center: (index: number) => number;
  readonly hoursBarWidth: number;
  readonly spanStart: (index: number) => number;
  readonly spanEnd: (index: number) => number;
}

export function shareToY(share: number): number {
  return SHARE_BOTTOM - share * (SHARE_BOTTOM - SHARE_TOP);
}

export function hoursBarHeight(
  activeSeconds: number,
  largestActiveSeconds: number,
): number {
  return (activeSeconds / largestActiveSeconds) * (HOURS_BOTTOM - HOURS_TOP);
}

export function layOutColumns(columnCount: number): TrendChartColumns {
  const width = (PLOT_RIGHT - PLOT_LEFT) / Math.max(columnCount, 1);
  return {
    center: (index) => PLOT_LEFT + width * (index + 0.5),
    hoursBarWidth: width * HOURS_BAR_WIDTH_RATIO,
    spanStart: (index) => PLOT_LEFT + width * index + PERIOD_SEGMENT_INSET,
    spanEnd: (index) => PLOT_LEFT + width * (index + 1) - PERIOD_SEGMENT_INSET,
  };
}

export function isLabelledDay(index: number, columnCount: number): boolean {
  return (columnCount - 1 - index) % 2 === 0;
}
