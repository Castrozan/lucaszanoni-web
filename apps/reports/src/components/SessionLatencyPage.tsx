import { useState } from "react";
import { Badge, Button } from "@platform/design-system";
import type {
  AgentSessionLatencyHarness,
  AgentSessionLatencyPayload,
} from "@platform/ingestion-contracts";
import { useIngestedAgentSessionLatencyMachineSnapshots } from "../data/agent-session-latency-snapshot";
import { formatIngestionStamp } from "./ingested/ingestion-stamp-format";
import { snapshotLoadStatusLabel } from "./ingested/snapshot-load-status";
import { HarnessLatencySection } from "./session-latency/HarnessLatencySection";
import {
  combineMachineLatency,
  rankByMachineLabel,
  summarizeMachine,
  type MachineLatencySummary,
} from "./session-latency/machine-latency-views";
import { newestReportedDay } from "./session-latency/tool-blocked-trend-figures";

const STALE_MACHINE_DETAIL = "stale, recorded over 48 h ago";

function StaleMachineBadge() {
  return (
    <Badge variant="outline" className="text-status-caution">
      stale
    </Badge>
  );
}

function MachinePicker({
  machines,
  selectedMachineLabel,
  onSelectMachine,
}: {
  readonly machines: readonly MachineLatencySummary[];
  readonly selectedMachineLabel: string | null;
  readonly onSelectMachine: (machineLabel: string | null) => void;
}) {
  return (
    <div
      role="group"
      aria-label="machines"
      className="mb-4 flex flex-wrap gap-2"
    >
      <Button
        size="sm"
        variant={selectedMachineLabel === null ? "default" : "outline"}
        aria-pressed={selectedMachineLabel === null}
        onClick={() => onSelectMachine(null)}
      >
        all machines
      </Button>
      {machines.map((machine) => (
        <Button
          key={machine.machineLabel}
          size="sm"
          variant={
            selectedMachineLabel === machine.machineLabel
              ? "default"
              : "outline"
          }
          aria-pressed={selectedMachineLabel === machine.machineLabel}
          onClick={() => onSelectMachine(machine.machineLabel)}
        >
          <span className="font-mono">{machine.machineLabel}</span>
          {machine.stale ? <StaleMachineBadge /> : null}
        </Button>
      ))}
    </div>
  );
}

function HarnessLatencySections({
  harnesses,
  windowDays,
}: {
  readonly harnesses: readonly AgentSessionLatencyHarness[];
  readonly windowDays: number;
}) {
  const newestDay = newestReportedDay(harnesses);
  return harnesses.map((harnessLatency) => (
    <HarnessLatencySection
      key={harnessLatency.harness}
      harnessLatency={harnessLatency}
      newestDay={newestDay}
      windowDays={windowDays}
    />
  ));
}

function CombinedMachinesReport({
  payloads,
  machines,
}: {
  readonly payloads: readonly AgentSessionLatencyPayload[];
  readonly machines: readonly MachineLatencySummary[];
}) {
  const combinedLatency = combineMachineLatency(payloads);
  const newestRecordedAt = machines
    .map((machine) => machine.recordedAt)
    .reduce((newest, recordedAt) =>
      Date.parse(recordedAt) > Date.parse(newest) ? recordedAt : newest,
    );
  const staleMachines = machines.filter((machine) => machine.stale);
  return (
    <>
      <div className="mb-6">
        <div className="flex flex-wrap items-baseline gap-x-8 gap-y-2">
          <span className="text-muted-foreground">
            {machines.length === 1
              ? "1 machine"
              : `${machines.length} machines combined`}
          </span>
          <span className="text-sm text-muted-foreground">
            newest recorded {formatIngestionStamp(newestRecordedAt)} UTC
          </span>
          <span className="text-sm text-muted-foreground">
            {combinedLatency.windowDays} day window
          </span>
        </div>
        {staleMachines.length === 0 ? null : (
          <ul className="mt-2 text-sm text-muted-foreground">
            {staleMachines.map((machine) => (
              <li key={machine.machineLabel}>
                <code>{machine.machineLabel}</code> {STALE_MACHINE_DETAIL}, last
                recorded {formatIngestionStamp(machine.recordedAt)} UTC
              </li>
            ))}
          </ul>
        )}
      </div>
      <HarnessLatencySections
        harnesses={combinedLatency.harnesses}
        windowDays={combinedLatency.windowDays}
      />
    </>
  );
}

function SingleMachineReport({
  payload,
  machine,
}: {
  readonly payload: AgentSessionLatencyPayload;
  readonly machine: MachineLatencySummary;
}) {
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
        {machine.stale ? (
          <span className="text-sm text-status-caution">
            {STALE_MACHINE_DETAIL}
          </span>
        ) : null}
      </div>
      <HarnessLatencySections
        harnesses={payload.harnesses}
        windowDays={payload.windowDays}
      />
    </>
  );
}

function SessionLatencyReport({
  payloads,
}: {
  readonly payloads: readonly AgentSessionLatencyPayload[];
}) {
  const [now] = useState(Date.now);
  const [selectedMachineLabel, setSelectedMachineLabel] = useState<
    string | null
  >(null);
  const rankedPayloads = rankByMachineLabel(payloads);
  const machines = rankedPayloads.map((payload) =>
    summarizeMachine(payload, now),
  );
  const selectedIndex = rankedPayloads.findIndex(
    (payload) => payload.machineLabel === selectedMachineLabel,
  );
  const selectedPayload = rankedPayloads[selectedIndex];
  const selectedMachine = machines[selectedIndex];
  return (
    <>
      <MachinePicker
        machines={machines}
        selectedMachineLabel={selectedPayload ? selectedMachineLabel : null}
        onSelectMachine={setSelectedMachineLabel}
      />
      {selectedPayload && selectedMachine ? (
        <SingleMachineReport
          payload={selectedPayload}
          machine={selectedMachine}
        />
      ) : (
        <CombinedMachinesReport payloads={rankedPayloads} machines={machines} />
      )}
    </>
  );
}

export function SessionLatencyPage() {
  const state = useIngestedAgentSessionLatencyMachineSnapshots();
  return (
    <div>
      <h1 className="mt-2 mb-1 text-2xl font-semibold">
        Agent session latency
      </h1>
      <p className="mb-4 max-w-[74ch] text-muted-foreground">
        Where coding agent session time goes on every machine that publishes,
        per day and per harness: model time, time blocked on tools, time waiting
        on subagents and the gap the harness itself adds. Shares are of the
        active time; the combined view sums each day's seconds over all machines
        before taking shares.
      </p>
      {state.status === "ready" && state.snapshots.length > 0 ? (
        <SessionLatencyReport
          payloads={state.snapshots.map((snapshot) => snapshot.payload)}
        />
      ) : (
        <p role="status">
          {snapshotLoadStatusLabel(
            state.status === "ready" ? "missing" : state.status,
          )}
        </p>
      )}
    </div>
  );
}
