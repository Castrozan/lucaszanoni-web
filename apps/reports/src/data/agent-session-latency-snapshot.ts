import {
  agentSessionLatencyContract,
  type AgentSessionLatencyPayload,
} from "@platform/ingestion-contracts";
import { createIngestedSnapshotSource } from "./ingested-snapshot-source";
import type { IngestedSnapshot } from "./ingested-snapshot-state";
import { artifactStoreBaseUrl } from "./report-artifact-sources";

export type IngestedAgentSessionLatencySnapshot =
  IngestedSnapshot<AgentSessionLatencyPayload>;

const agentSessionLatencySnapshotSource = createIngestedSnapshotSource(
  agentSessionLatencyContract,
  artifactStoreBaseUrl,
);

export const agentSessionLatencySnapshotUrl =
  agentSessionLatencySnapshotSource.snapshotUrl;

export const readIngestedAgentSessionLatencySnapshot =
  agentSessionLatencySnapshotSource.readSnapshot;

export const useIngestedAgentSessionLatencySnapshot =
  agentSessionLatencySnapshotSource.useSnapshot;
