import type { AgentSessionLatencyPayload } from "@platform/ingestion-contracts";
import { useIngestedAgentSessionLatencySnapshot } from "../data/agent-session-latency-snapshot";
import { formatIngestionStamp } from "./ingested/ingestion-stamp-format";
import { snapshotLoadStatusLabel } from "./ingested/snapshot-load-status";
import { HarnessLatencySection } from "./session-latency/HarnessLatencySection";
import { newestReportedDay } from "./session-latency/tool-blocked-trend-figures";

function SessionLatencyReport({
  payload,
}: {
  readonly payload: AgentSessionLatencyPayload;
}) {
  const newestDay = newestReportedDay(payload.harnesses);
  return (
    <>
      <div className="mb-6 flex flex-wrap items-baseline gap-x-8 gap-y-2">
        <span className="text-muted-foreground">
          machine <code>{payload.machineLabel}</code>
        </span>
        <span className="text-sm text-muted-foreground">
          recorded {formatIngestionStamp(payload.recordedAt)} UTC
        </span>
        <span className="text-sm text-muted-foreground">
          {payload.windowDays} day window
        </span>
      </div>
      {payload.harnesses.map((harnessLatency) => (
        <HarnessLatencySection
          key={harnessLatency.harness}
          harnessLatency={harnessLatency}
          newestDay={newestDay}
          windowDays={payload.windowDays}
        />
      ))}
    </>
  );
}

export function SessionLatencyPage() {
  const state = useIngestedAgentSessionLatencySnapshot();
  return (
    <div>
      <h1 className="mt-2 mb-1 text-2xl font-semibold">
        Agent session latency
      </h1>
      <p className="mb-4 max-w-[74ch] text-muted-foreground">
        Where coding agent session time goes on one machine, per day and per
        harness: model time, time blocked on tools, time waiting on subagents
        and the gap the harness itself adds. Shares are of the active time.
      </p>
      {state.status === "ready" ? (
        <SessionLatencyReport payload={state.snapshot.payload} />
      ) : (
        <p role="status">{snapshotLoadStatusLabel(state.status)}</p>
      )}
    </div>
  );
}
