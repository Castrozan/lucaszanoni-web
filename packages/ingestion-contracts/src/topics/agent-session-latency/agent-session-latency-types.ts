export const AGENT_SESSION_LATENCY_TOPIC = "agent-session-latency";

export const AGENT_SESSION_LATENCY_SCHEMA_VERSION = 1;

export interface AgentSessionLatencyDay {
  readonly day: string;
  readonly sessionCount: number;
  readonly activeSeconds: number;
  readonly modelSeconds: number;
  readonly toolBlockedSeconds: number;
  readonly delegationSeconds: number;
  readonly harnessGapSeconds: number;
}

export interface AgentSessionLatencyHarness {
  readonly harness: string;
  readonly days: readonly AgentSessionLatencyDay[];
}

export interface AgentSessionLatencyPayload {
  readonly recordedAt: string;
  readonly machineLabel: string;
  readonly windowDays: number;
  readonly harnesses: readonly AgentSessionLatencyHarness[];
}
