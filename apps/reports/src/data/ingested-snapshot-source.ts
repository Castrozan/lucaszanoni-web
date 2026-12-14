import {
  buildLatestSnapshotObjectKey,
  parseIngestedSnapshotRecordForTopic,
  type IngestionTopicContract,
} from "@platform/ingestion-contracts";
import type {
  IngestedSnapshot,
  IngestedSnapshotLoadState,
} from "./ingested-snapshot-state";
import { useSnapshotDocument } from "./snapshot-document-loader";

export interface IngestedSnapshotSource<PayloadShape> {
  readonly snapshotUrl: string;
  readonly readSnapshot: (
    value: unknown,
  ) => IngestedSnapshot<PayloadShape> | null;
  readonly useSnapshot: () => IngestedSnapshotLoadState<PayloadShape>;
}

export function readIngestedSnapshot<PayloadShape>(
  contract: IngestionTopicContract<PayloadShape>,
  value: unknown,
): IngestedSnapshot<PayloadShape> | null {
  try {
    const record = parseIngestedSnapshotRecordForTopic(contract, value);
    return {
      receivedAt: record.receivedAt,
      producedAt: record.event.producedAt,
      payload: record.event.payload,
    };
  } catch {
    return null;
  }
}

export function createIngestedSnapshotSource<PayloadShape>(
  contract: IngestionTopicContract<PayloadShape>,
  artifactStoreBaseUrl: string,
): IngestedSnapshotSource<PayloadShape> {
  const snapshotUrl = new URL(
    buildLatestSnapshotObjectKey(contract.topic),
    artifactStoreBaseUrl,
  ).toString();

  function readSnapshot(value: unknown): IngestedSnapshot<PayloadShape> | null {
    return readIngestedSnapshot(contract, value);
  }

  function readReadyState(value: unknown) {
    const snapshot = readSnapshot(value);
    return snapshot ? { status: "ready" as const, snapshot } : null;
  }

  function useSnapshot(): IngestedSnapshotLoadState<PayloadShape> {
    return useSnapshotDocument(snapshotUrl, readReadyState);
  }

  return { snapshotUrl, readSnapshot, useSnapshot };
}
