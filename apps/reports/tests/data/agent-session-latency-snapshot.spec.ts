import { describe, expect, it } from "vitest";
import {
  agentSessionLatencySnapshotUrl,
  readIngestedAgentSessionLatencySnapshot,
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

describe("the ingested agent session latency snapshot source", () => {
  it("reads the contracted latest object of its own topic", () => {
    expect(agentSessionLatencySnapshotUrl).toBe(
      "https://lucaszanoni.com/engineering/dotfiles/reports/data/snapshots/agent-session-latency/latest.json",
    );
  });

  it("carries the machine, the window and every harness of a contracted record", () => {
    const snapshot = readIngestedAgentSessionLatencySnapshot(ingestedRecord);

    expect(snapshot?.receivedAt).toBe("2026-12-13T21:30:09.000Z");
    expect(snapshot?.payload.machineLabel).toBe("71fc83e765e0");
    expect(snapshot?.payload.windowDays).toBe(14);
    expect(snapshot?.payload.harnesses).toHaveLength(2);
  });

  it("refuses a record that reports the same harness twice", () => {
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
      readIngestedAgentSessionLatencySnapshot(duplicatedHarness),
    ).toBeNull();
  });

  it("refuses a record ingested under a different topic", () => {
    const otherTopic = recordWithEventOverrides({
      topic: "dotfiles-test-coverage",
    });

    expect(readIngestedAgentSessionLatencySnapshot(otherTopic)).toBeNull();
  });

  it("refuses anything that is not an ingested record at all", () => {
    expect(readIngestedAgentSessionLatencySnapshot(null)).toBeNull();
  });
});
