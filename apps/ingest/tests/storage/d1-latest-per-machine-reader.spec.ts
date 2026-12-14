import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { IngestedSnapshotRecord } from "@platform/ingestion-contracts";
import { agentSessionLatencyEventFixture } from "../../../../packages/ingestion-contracts/tests/ingestion-test-fixtures";
import { createD1SnapshotObjectReader } from "../../src/storage/d1-snapshot-object-reader";
import { createD1SnapshotObjectWriter } from "../../src/storage/d1-snapshot-object-writer";
import { openLocalD1Store, type LocalD1Store } from "./local-d1-store";
import {
  eventKeyFor,
  receivedAt,
  recordProducedAt,
} from "./snapshot-write-helpers";

const latencyTopic = "agent-session-latency";
const latencyLatestKey = `snapshots/${latencyTopic}/latest.json`;
const latencyLatestPerMachineKey = `snapshots/${latencyTopic}/latest-per-machine.json`;

let store: LocalD1Store;

beforeAll(async () => {
  store = await openLocalD1Store();
});
afterAll(async () => {
  await store?.dispose();
});
beforeEach(async () => {
  await store.clear();
});

function latencyRecord(
  machineLabel: string,
  producedAt: string,
): IngestedSnapshotRecord {
  return {
    receivedAt,
    event: {
      ...agentSessionLatencyEventFixture,
      producedAt,
      payload: { ...agentSessionLatencyEventFixture.payload, machineLabel },
    },
  } as unknown as IngestedSnapshotRecord;
}

async function publishLatency(machineLabel: string, producedAt: string) {
  await createD1SnapshotObjectWriter(store.database).writeSnapshot({
    eventObjectKey: `snapshots/${latencyTopic}/events/${producedAt}-dotfiles-session-latency-publisher.json`,
    record: latencyRecord(machineLabel, producedAt),
    machineLabel,
  });
}

async function readJson(objectKey: string): Promise<unknown> {
  const stored = await createD1SnapshotObjectReader(
    store.database,
  ).readSnapshotObject(objectKey);
  return stored === null
    ? null
    : JSON.parse(new TextDecoder().decode(stored.body));
}

function machinesAndStamps(records: unknown) {
  return (records as IngestedSnapshotRecord[]).map((record) => [
    (record.event.payload as { machineLabel: string }).machineLabel,
    record.event.producedAt,
  ]);
}

describe("keeping the latest snapshot of every machine", () => {
  it("serves the newest record of each machine even after another machine published later", async () => {
    await publishLatency("44311640c9af", "2026-12-13T20:00:00.000Z");
    await publishLatency("961d49af71cf", "2026-12-13T20:05:00.000Z");

    expect(
      machinesAndStamps(await readJson(latencyLatestPerMachineKey)),
    ).toEqual([
      ["44311640c9af", "2026-12-13T20:00:00.000Z"],
      ["961d49af71cf", "2026-12-13T20:05:00.000Z"],
    ]);
    expect(
      (
        (await readJson(latencyLatestKey)) as {
          event: { payload: { machineLabel: string } };
        }
      ).event.payload.machineLabel,
    ).toBe("961d49af71cf");
  });

  it("keeps a machine's newer record when its older one arrives late", async () => {
    await publishLatency("44311640c9af", "2026-12-13T21:00:00.000Z");
    await publishLatency("44311640c9af", "2026-12-13T19:00:00.000Z");

    expect(
      machinesAndStamps(await readJson(latencyLatestPerMachineKey)),
    ).toEqual([["44311640c9af", "2026-12-13T21:00:00.000Z"]]);
  });

  it("serves the stored bytes of each record unchanged", async () => {
    await publishLatency("44311640c9af", "2026-12-13T21:00:00.000Z");

    expect(await readJson(latencyLatestPerMachineKey)).toEqual([
      latencyRecord("44311640c9af", "2026-12-13T21:00:00.000Z"),
    ]);
  });

  it("answers nothing for a topic whose writes carry no machine", async () => {
    await createD1SnapshotObjectWriter(store.database).writeSnapshot({
      eventObjectKey: eventKeyFor("2026-07-24T03:26:24.774Z"),
      record: recordProducedAt("2026-07-24T03:26:24.774Z"),
    });
    await publishLatency("44311640c9af", "2026-12-13T21:00:00.000Z");

    expect(
      await readJson(
        "snapshots/dotfiles-test-baseline/latest-per-machine.json",
      ),
    ).toBeNull();
    expect(
      (await readJson(latencyLatestPerMachineKey)) as unknown[],
    ).toHaveLength(1);
  });

  it("answers nothing before any machine published", async () => {
    expect(await readJson(latencyLatestPerMachineKey)).toBeNull();
  });
});
