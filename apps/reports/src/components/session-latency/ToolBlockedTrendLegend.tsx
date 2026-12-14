import { formatWholePercent } from "./session-latency-figures";
import { TOOL_BLOCKED_SHARE_TARGET } from "./tool-blocked-trend-figures";

const LEGEND_ENTRIES = [
  { symbol: "●", meaning: "day with at least 0.25 active h" },
  { symbol: "○", meaning: "day with less, too thin to judge" },
  { symbol: "━", meaning: "share over each 7 days, weighted by active time" },
  {
    symbol: "┄",
    meaning: `target ${formatWholePercent(TOOL_BLOCKED_SHARE_TARGET)}`,
  },
  { symbol: "▮", meaning: "active hours per day" },
] as const;

export function ToolBlockedTrendLegend() {
  return (
    <figcaption>
      <ul className="mt-2 flex flex-wrap gap-x-6 gap-y-1 text-sm text-muted-foreground">
        {LEGEND_ENTRIES.map((entry) => (
          <li key={entry.symbol}>
            <span aria-hidden="true">{entry.symbol} </span>
            {entry.meaning}
          </li>
        ))}
      </ul>
    </figcaption>
  );
}
