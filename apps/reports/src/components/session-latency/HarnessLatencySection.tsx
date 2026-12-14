import { useId } from "react";
import type { AgentSessionLatencyHarness } from "@platform/ingestion-contracts";
import { HarnessLatencyDayTable } from "./HarnessLatencyDayTable";
import {
  buildToolBlockedTrend,
  chartedDaysEndingOn,
  compareToolBlockedPeriods,
  daysBeforeChart,
} from "./tool-blocked-trend-figures";
import { ToolBlockedPeriodFigures } from "./ToolBlockedPeriodFigures";
import { ToolBlockedTrendChart } from "./ToolBlockedTrendChart";

export interface HarnessLatencySectionProps {
  readonly harnessLatency: AgentSessionLatencyHarness;
  readonly newestDay: string | null;
  readonly windowDays: number;
}

function HarnessLatencyFindings({
  harnessLatency,
  newestDay,
  windowDays,
}: HarnessLatencySectionProps & { readonly newestDay: string }) {
  const { harness, days } = harnessLatency;
  const chartedDays = chartedDaysEndingOn(newestDay, windowDays);
  const comparison = compareToolBlockedPeriods(days, newestDay);
  const unchartedDays = daysBeforeChart(days, chartedDays);
  return (
    <>
      <ToolBlockedPeriodFigures comparison={comparison} />
      {days.length === 0 ? (
        <NoSessionsNotice />
      ) : (
        <>
          <ToolBlockedTrendChart
            harness={harness}
            trend={buildToolBlockedTrend(days, chartedDays)}
            comparison={comparison}
          />
          {unchartedDays.length === 0 ? null : (
            <p className="mb-2 text-sm text-muted-foreground">
              before the charted days, only in the table:{" "}
              {unchartedDays.join(", ")}
            </p>
          )}
          <HarnessLatencyDayTable days={days} />
        </>
      )}
    </>
  );
}

function NoSessionsNotice() {
  return (
    <p className="mt-3 text-sm text-muted-foreground">
      no sessions in this window
    </p>
  );
}

export function HarnessLatencySection({
  harnessLatency,
  newestDay,
  windowDays,
}: HarnessLatencySectionProps) {
  const headingId = useId();
  return (
    <section
      aria-labelledby={headingId}
      className="mb-6 rounded-lg border border-border bg-surface px-5 py-4"
    >
      <div className="flex flex-wrap items-baseline gap-x-4">
        <h2
          id={headingId}
          className="text-sm tracking-wide text-muted-foreground uppercase"
        >
          {harnessLatency.harness}
        </h2>
        <span className="text-muted-foreground">tool-blocked share</span>
      </div>
      {newestDay === null ? (
        <NoSessionsNotice />
      ) : (
        <HarnessLatencyFindings
          harnessLatency={harnessLatency}
          newestDay={newestDay}
          windowDays={windowDays}
        />
      )}
    </section>
  );
}
