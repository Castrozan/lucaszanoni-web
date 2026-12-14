import type { AgentSessionLatencyDay } from "@platform/ingestion-contracts";

export function latencyDayWith(
  overrides: Partial<AgentSessionLatencyDay>,
): AgentSessionLatencyDay {
  return {
    day: "2026-12-05",
    sessionCount: 1,
    activeSeconds: 1000,
    modelSeconds: 0,
    toolBlockedSeconds: 0,
    delegationSeconds: 0,
    harnessGapSeconds: 0,
    ...overrides,
  };
}
