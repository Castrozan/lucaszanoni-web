import { agentSessionLatencyContract } from "@platform/ingestion-contracts";
import { createIngestedMachineSnapshotsSource } from "./ingested-machine-snapshots-source";
import { artifactStoreBaseUrl } from "./report-artifact-sources";

const agentSessionLatencyMachineSnapshotsSource =
  createIngestedMachineSnapshotsSource(
    agentSessionLatencyContract,
    artifactStoreBaseUrl,
  );

export const agentSessionLatencyMachineSnapshotsUrl =
  agentSessionLatencyMachineSnapshotsSource.snapshotsUrl;

export const readIngestedAgentSessionLatencyMachineSnapshots =
  agentSessionLatencyMachineSnapshotsSource.readSnapshots;

export const useIngestedAgentSessionLatencyMachineSnapshots =
  agentSessionLatencyMachineSnapshotsSource.useSnapshots;
