import type { StoredSnapshotObject } from "../snapshot-object-reader";
import { buildMachineLatestPointerScopePattern } from "./machine-latest-pointer-scope";
import { bytesFromDatabaseValue, concatenateChunks } from "./object-chunking";
import type { SnapshotDatabase } from "./snapshot-database";

const LATEST_PER_MACHINE_SQL = `SELECT l.topic AS pointer_scope, o.byte_length AS byte_length, c.bytes AS bytes
FROM snapshot_latest l
JOIN snapshot_objects o ON o.object_key = l.event_object_key
LEFT JOIN snapshot_object_chunks c ON c.object_key = o.object_key
WHERE l.topic GLOB ?1
ORDER BY l.topic, c.chunk_index`;

const JSON_CONTENT_TYPE = "application/json";

interface MachineLatestChunkRow {
  readonly pointer_scope: string;
  readonly byte_length: number;
  readonly bytes: unknown;
}

interface MachineLatestRecordBytes {
  readonly byteLength: number;
  readonly chunks: Uint8Array[];
}

const encoder = new TextEncoder();

function groupChunksByPointerScope(
  rows: readonly MachineLatestChunkRow[],
): Map<string, MachineLatestRecordBytes> {
  const recordsByPointerScope = new Map<string, MachineLatestRecordBytes>();
  for (const row of rows) {
    const recordBytes = recordsByPointerScope.get(row.pointer_scope) ?? {
      byteLength: row.byte_length,
      chunks: [],
    };
    if (row.bytes !== null) {
      recordBytes.chunks.push(bytesFromDatabaseValue(row.bytes));
    }
    recordsByPointerScope.set(row.pointer_scope, recordBytes);
  }
  return recordsByPointerScope;
}

function joinRecordBytes(
  pointerScope: string,
  recordBytes: MachineLatestRecordBytes,
): Uint8Array {
  const body = concatenateChunks(recordBytes.chunks);
  if (body.byteLength !== recordBytes.byteLength) {
    throw new Error(
      `the latest object of ${pointerScope} holds ${body.byteLength} bytes but its metadata records ${recordBytes.byteLength}`,
    );
  }
  return body;
}

export async function readLatestPerMachineRecords(
  database: SnapshotDatabase,
  topic: string,
): Promise<StoredSnapshotObject | null> {
  const { results } = await database
    .prepare(LATEST_PER_MACHINE_SQL)
    .bind(buildMachineLatestPointerScopePattern(topic))
    .all<MachineLatestChunkRow>();
  const recordsByPointerScope = groupChunksByPointerScope(results);
  if (recordsByPointerScope.size === 0) {
    return null;
  }

  const parts: Uint8Array[] = [encoder.encode("[")];
  let separator = "";
  for (const [pointerScope, recordBytes] of recordsByPointerScope) {
    parts.push(
      encoder.encode(separator),
      joinRecordBytes(pointerScope, recordBytes),
    );
    separator = ",";
  }
  parts.push(encoder.encode("]"));
  return { body: concatenateChunks(parts), contentType: JSON_CONTENT_TYPE };
}
