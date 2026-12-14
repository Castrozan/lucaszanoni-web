import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@platform/design-system";
import type { AgentSessionLatencyHarness } from "@platform/ingestion-contracts";
import {
  TOOL_BLOCKED_SHARE_TARGET_LABEL,
  formatActiveHours,
  formatShareOfActiveTime,
  formatToolBlockedShareOverWindow,
  rankNewestDayFirst,
} from "./session-latency-figures";

export interface HarnessLatencySectionProps {
  readonly harnessLatency: AgentSessionLatencyHarness;
}

export function HarnessLatencySection({
  harnessLatency,
}: HarnessLatencySectionProps) {
  const { harness, days } = harnessLatency;
  return (
    <section className="mb-6 rounded-lg border border-border bg-surface px-5 py-4">
      <div className="flex flex-wrap items-baseline gap-x-8 gap-y-2">
        <h2 className="text-sm tracking-wide text-muted-foreground uppercase">
          {harness}
        </h2>
        <span className="text-muted-foreground">tool-blocked share</span>
        <span className="text-2xl font-semibold">
          {formatToolBlockedShareOverWindow(days)}
        </span>
        <span className="text-muted-foreground">
          {TOOL_BLOCKED_SHARE_TARGET_LABEL}
        </span>
      </div>
      {days.length === 0 ? (
        <p className="mt-3 text-sm text-muted-foreground">
          no sessions in this window
        </p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>day</TableHead>
              <TableHead>sessions</TableHead>
              <TableHead>active time (h)</TableHead>
              <TableHead>model %</TableHead>
              <TableHead>tool-blocked %</TableHead>
              <TableHead>subagent waits %</TableHead>
              <TableHead>harness gap %</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rankNewestDayFirst(days).map((day) => (
              <TableRow key={day.day}>
                <TableCell>{day.day}</TableCell>
                <TableCell>{day.sessionCount}</TableCell>
                <TableCell>{formatActiveHours(day.activeSeconds)}</TableCell>
                <TableCell>
                  {formatShareOfActiveTime(day.modelSeconds, day.activeSeconds)}
                </TableCell>
                <TableCell>
                  {formatShareOfActiveTime(
                    day.toolBlockedSeconds,
                    day.activeSeconds,
                  )}
                </TableCell>
                <TableCell>
                  {formatShareOfActiveTime(
                    day.delegationSeconds,
                    day.activeSeconds,
                  )}
                </TableCell>
                <TableCell>
                  {formatShareOfActiveTime(
                    day.harnessGapSeconds,
                    day.activeSeconds,
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </section>
  );
}
