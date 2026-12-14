import type {
  AgentSessionLatencyDay,
  AgentSessionLatencyHarness,
  AgentSessionLatencyPayload,
} from "@platform/ingestion-contracts";
import { freshnessAt } from "../../data/overview/evidence-status";

export const STALE_MACHINE_SNAPSHOT_AGE_SECONDS = 48 * 60 * 60;

export interface MachineLatencySummary {
  readonly machineLabel: string;
  readonly recordedAt: string;
  readonly windowDays: number;
  readonly stale: boolean;
}

export interface CombinedLatency {
  readonly windowDays: number;
  readonly harnesses: readonly AgentSessionLatencyHarness[];
}

type SummedSeconds = Omit<AgentSessionLatencyDay, "day">;

export function isStaleMachineSnapshot(
  recordedAt: string,
  now: number,
): boolean {
  return (
    freshnessAt(recordedAt, STALE_MACHINE_SNAPSHOT_AGE_SECONDS, now) === "stale"
  );
}

export function rankByMachineLabel(
  payloads: readonly AgentSessionLatencyPayload[],
): AgentSessionLatencyPayload[] {
  return [...payloads].sort((payload, otherPayload) =>
    payload.machineLabel.localeCompare(otherPayload.machineLabel),
  );
}

export function summarizeMachine(
  payload: AgentSessionLatencyPayload,
  now: number,
): MachineLatencySummary {
  return {
    machineLabel: payload.machineLabel,
    recordedAt: payload.recordedAt,
    windowDays: payload.windowDays,
    stale: isStaleMachineSnapshot(payload.recordedAt, now),
  };
}

function addDay(
  summedSeconds: SummedSeconds | undefined,
  day: AgentSessionLatencyDay,
): SummedSeconds {
  return {
    sessionCount: (summedSeconds?.sessionCount ?? 0) + day.sessionCount,
    activeSeconds: (summedSeconds?.activeSeconds ?? 0) + day.activeSeconds,
    modelSeconds: (summedSeconds?.modelSeconds ?? 0) + day.modelSeconds,
    toolBlockedSeconds:
      (summedSeconds?.toolBlockedSeconds ?? 0) + day.toolBlockedSeconds,
    delegationSeconds:
      (summedSeconds?.delegationSeconds ?? 0) + day.delegationSeconds,
    harnessGapSeconds:
      (summedSeconds?.harnessGapSeconds ?? 0) + day.harnessGapSeconds,
  };
}

export function combineMachineLatency(
  payloads: readonly AgentSessionLatencyPayload[],
): CombinedLatency {
  const summedDaysByHarness = new Map<string, Map<string, SummedSeconds>>();
  for (const payload of rankByMachineLabel(payloads)) {
    for (const { harness, days } of payload.harnesses) {
      const summedDays =
        summedDaysByHarness.get(harness) ?? new Map<string, SummedSeconds>();
      for (const day of days) {
        summedDays.set(day.day, addDay(summedDays.get(day.day), day));
      }
      summedDaysByHarness.set(harness, summedDays);
    }
  }
  return {
    windowDays: Math.max(0, ...payloads.map((payload) => payload.windowDays)),
    harnesses: Array.from(summedDaysByHarness, ([harness, summedDays]) => ({
      harness,
      days: Array.from(summedDays, ([day, summedSeconds]) => ({
        day,
        ...summedSeconds,
      })).sort((day, otherDay) => day.day.localeCompare(otherDay.day)),
    })),
  };
}
