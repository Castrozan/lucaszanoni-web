import { describe, expect, it } from "vitest";
import {
  agentSessionLatencyMachineSnapshotsUrl,
  readIngestedAgentSessionLatencyMachineSnapshots,
} from "../../src/data/agent-session-latency-snapshot";

const ingestedRecord = {
  receivedAt: "2026-12-13T21:30:09.000Z",
  event: {
    topic: "agent-session-latency",
    schemaVersion: 1,
    producedAt: "2026-12-13T21:30:02.410Z",
    producer: "dotfiles-session-latency-exporter",
    payload: {
      recordedAt: "2026-12-13T21:30:00Z",
      machineLabel: "71fc83e765e0",
      windowDays: 14,
      harnesses: [
        {
          harness: "claude",
          days: [
            {
              day: "2026-12-05",
              sessionCount: 3,
              activeSeconds: 7200.5,
              modelSeconds: 3000,
              toolBlockedSeconds: 4000.2,
              delegationSeconds: 500,
              harnessGapSeconds: 200.3,
            },
          ],
        },
        { harness: "codex", days: [] },
      ],
    },
  },
};

function recordWithEventOverrides(overrides: Record<string, unknown>) {
  return {
    ...ingestedRecord,
    event: { ...ingestedRecord.event, ...overrides },
  };
}

function readOne(record: unknown) {
  return readIngestedAgentSessionLatencyMachineSnapshots([record]);
}

describe("the ingested agent session latency snapshots of every machine", () => {
  it("reads the contracted latest per machine object of its own topic", () => {
    expect(agentSessionLatencyMachineSnapshotsUrl).toBe(
      "https://lucaszanoni.com/engineering/dotfiles/reports/data/snapshots/agent-session-latency/latest-per-machine.json",
    );
  });

  it("carries the machine, the window and every harness of a contracted record", () => {
    const [snapshot] = readOne(ingestedRecord) ?? [];

    expect(snapshot?.receivedAt).toBe("2026-12-13T21:30:09.000Z");
    expect(snapshot?.payload.machineLabel).toBe("71fc83e765e0");
    expect(snapshot?.payload.windowDays).toBe(14);
    expect(snapshot?.payload.harnesses).toHaveLength(2);
  });

  it("keeps one snapshot per machine in the order storage served them", () => {
    const otherMachine = recordWithEventOverrides({
      payload: {
        ...ingestedRecord.event.payload,
        machineLabel: "44311640c9af",
      },
    });

    expect(
      readIngestedAgentSessionLatencyMachineSnapshots([
        ingestedRecord,
        otherMachine,
      ])?.map((snapshot) => snapshot.payload.machineLabel),
    ).toEqual(["71fc83e765e0", "44311640c9af"]);
  });

  it("reads an empty collection as no machine at all", () => {
    expect(readIngestedAgentSessionLatencyMachineSnapshots([])).toEqual([]);
  });

  it("refuses the whole collection when one record reports the same harness twice", () => {
    const duplicatedHarness = recordWithEventOverrides({
      payload: {
        ...ingestedRecord.event.payload,
        harnesses: [
          ingestedRecord.event.payload.harnesses[1],
          ingestedRecord.event.payload.harnesses[1],
        ],
      },
    });

    expect(
      readIngestedAgentSessionLatencyMachineSnapshots([
        ingestedRecord,
        duplicatedHarness,
      ]),
    ).toBeNull();
  });

  it("refuses a record ingested under a different topic", () => {
    const otherTopic = recordWithEventOverrides({
      topic: "dotfiles-test-coverage",
    });

    expect(readOne(otherTopic)).toBeNull();
  });

  it("refuses a single record that is not wrapped in a collection", () => {
    expect(
      readIngestedAgentSessionLatencyMachineSnapshots(ingestedRecord),
    ).toBeNull();
  });

  it("refuses anything that is not an ingested record at all", () => {
    expect(readIngestedAgentSessionLatencyMachineSnapshots(null)).toBeNull();
    expect(readOne(null)).toBeNull();
  });
});
