import type { IngestionTopicContract } from "../../ingestion-types";
import agentSessionLatencyPayloadSchema from "./agent-session-latency.schema.json";
import { parseAgentSessionLatencyPayload } from "./agent-session-latency-parser";
import {
  AGENT_SESSION_LATENCY_SCHEMA_VERSION,
  AGENT_SESSION_LATENCY_TOPIC,
  type AgentSessionLatencyPayload,
} from "./agent-session-latency-types";

export const agentSessionLatencyContract: IngestionTopicContract<AgentSessionLatencyPayload> =
  {
    topic: AGENT_SESSION_LATENCY_TOPIC,
    schemaVersion: AGENT_SESSION_LATENCY_SCHEMA_VERSION,
    description:
      "One machine's per day split of coding agent session time into model, tool blocked and harness gap seconds, per harness",
    payloadSchema: agentSessionLatencyPayloadSchema,
    parsePayload: parseAgentSessionLatencyPayload,
    readMachineLabel: (payload) => payload.machineLabel,
  };
