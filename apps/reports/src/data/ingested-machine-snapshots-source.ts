import {
  buildLatestPerMachineSnapshotObjectKey,
  type IngestionTopicContract,
} from "@platform/ingestion-contracts";
import { readIngestedSnapshot } from "./ingested-snapshot-source";
import type {
  IngestedMachineSnapshotsLoadState,
  IngestedSnapshot,
} from "./ingested-snapshot-state";
import { useSnapshotDocument } from "./snapshot-document-loader";

export interface IngestedMachineSnapshotsSource<PayloadShape> {
  readonly snapshotsUrl: string;
  readonly readSnapshots: (
    value: unknown,
  ) => readonly IngestedSnapshot<PayloadShape>[] | null;
  readonly useSnapshots: () => IngestedMachineSnapshotsLoadState<PayloadShape>;
}

export function createIngestedMachineSnapshotsSource<PayloadShape>(
  contract: IngestionTopicContract<PayloadShape>,
  artifactStoreBaseUrl: string,
): IngestedMachineSnapshotsSource<PayloadShape> {
  const snapshotsUrl = new URL(
    buildLatestPerMachineSnapshotObjectKey(contract.topic),
    artifactStoreBaseUrl,
  ).toString();

  function readSnapshots(
    value: unknown,
  ): readonly IngestedSnapshot<PayloadShape>[] | null {
    if (!Array.isArray(value)) {
      return null;
    }
    const snapshots: IngestedSnapshot<PayloadShape>[] = [];
    for (const record of value) {
      const snapshot = readIngestedSnapshot(contract, record);
      if (snapshot === null) {
        return null;
      }
      snapshots.push(snapshot);
    }
    return snapshots;
  }

  function readReadyState(value: unknown) {
    const snapshots = readSnapshots(value);
    return snapshots ? { status: "ready" as const, snapshots } : null;
  }

  function useSnapshots(): IngestedMachineSnapshotsLoadState<PayloadShape> {
    return useSnapshotDocument(snapshotsUrl, readReadyState);
  }

  return { snapshotsUrl, readSnapshots, useSnapshots };
}
