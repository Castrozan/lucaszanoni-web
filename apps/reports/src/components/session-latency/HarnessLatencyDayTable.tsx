import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  cn,
} from "@platform/design-system";
import type { AgentSessionLatencyDay } from "@platform/ingestion-contracts";
import {
  formatActiveHours,
  formatShareOfActiveTime,
  rankNewestDayFirst,
} from "./session-latency-figures";
import { weighDay } from "./tool-blocked-trend-figures";

const NUMERIC_COLUMN_CLASS_NAME = "text-right tabular-nums";

const NUMERIC_COLUMN_HEADINGS = [
  "sessions",
  "active time (h)",
  "model %",
  "tool-blocked %",
  "subagent waits %",
  "harness gap %",
] as const;

export interface HarnessLatencyDayTableProps {
  readonly days: readonly AgentSessionLatencyDay[];
}

function dayCells(day: AgentSessionLatencyDay): string[] {
  return [
    String(day.sessionCount),
    formatActiveHours(day.activeSeconds),
    formatShareOfActiveTime(day.modelSeconds, day.activeSeconds),
    formatShareOfActiveTime(day.toolBlockedSeconds, day.activeSeconds),
    formatShareOfActiveTime(day.delegationSeconds, day.activeSeconds),
    formatShareOfActiveTime(day.harnessGapSeconds, day.activeSeconds),
  ];
}

export function HarnessLatencyDayTable({ days }: HarnessLatencyDayTableProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>day</TableHead>
          {NUMERIC_COLUMN_HEADINGS.map((heading) => (
            <TableHead key={heading} className={NUMERIC_COLUMN_CLASS_NAME}>
              {heading}
            </TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {rankNewestDayFirst(days).map((day) => (
          <TableRow
            key={day.day}
            data-weight={weighDay(day.activeSeconds)}
            className={cn(
              weighDay(day.activeSeconds) !== "full" && "text-muted-foreground",
            )}
          >
            <TableCell className="whitespace-nowrap tabular-nums">
              {day.day}
            </TableCell>
            {dayCells(day).map((cell, index) => (
              <TableCell
                key={NUMERIC_COLUMN_HEADINGS[index]}
                className={NUMERIC_COLUMN_CLASS_NAME}
              >
                {cell}
              </TableCell>
            ))}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
