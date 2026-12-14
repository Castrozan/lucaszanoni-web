import { describe, expect, it } from "vitest";
import { agentSessionLatencyContract } from "../../src/topics/agent-session-latency/agent-session-latency-contract";
import { parseAgentSessionLatencyPayload } from "../../src/topics/agent-session-latency/agent-session-latency-parser";
import { IngestionContractViolationError } from "../../src/ingestion-types";
import { agentSessionLatencyPayloadFixture } from "../ingestion-test-fixtures";

describe("parseAgentSessionLatencyPayload", () => {
  const validPayload = agentSessionLatencyPayloadFixture;
  const claudeDay = validPayload.harnesses[0].days[0];

  function payloadWithClaudeDays(days: readonly unknown[]) {
    return {
      ...validPayload,
      harnesses: [{ harness: "claude", days }, validPayload.harnesses[1]],
    };
  }

  it("accepts a well formed latency payload", () => {
    const payload = parseAgentSessionLatencyPayload(validPayload);
    expect(payload.machineLabel).toBe("71fc83e765e0");
    expect(payload.windowDays).toBe(14);
    expect(payload.harnesses.map((entry) => entry.harness)).toEqual([
      "claude",
      "codex",
    ]);
    expect(payload.harnesses[0]?.days[0]?.activeSeconds).toBe(7200.5);
  });

  it("keys the latest snapshot of each machine by the machine label the payload carries", () => {
    const payload = parseAgentSessionLatencyPayload(validPayload);
    expect(agentSessionLatencyContract.readMachineLabel?.(payload)).toBe(
      "71fc83e765e0",
    );
  });

  it("accepts a harness that has no days in the window", () => {
    const payload = parseAgentSessionLatencyPayload(validPayload);
    expect(payload.harnesses[1]?.days).toEqual([]);
  });

  it("accepts any non-empty harness name rather than a closed list", () => {
    const payload = parseAgentSessionLatencyPayload({
      ...validPayload,
      harnesses: [{ harness: "opencode", days: [] }],
    });
    expect(payload.harnesses[0]?.harness).toBe("opencode");
  });

  it("does not enforce that the time split sums to the active time", () => {
    const payload = parseAgentSessionLatencyPayload(
      payloadWithClaudeDays([{ ...claudeDay, modelSeconds: 1 }]),
    );
    expect(payload.harnesses[0]?.days[0]?.modelSeconds).toBe(1);
  });

  it("accepts the limits of every bounded field", () => {
    const days = Array.from({ length: 90 }, (_, offset) => ({
      ...claudeDay,
      day: new Date(Date.UTC(2026, 0, 1 + offset)).toISOString().slice(0, 10),
    }));
    const payload = parseAgentSessionLatencyPayload({
      ...validPayload,
      machineLabel: "m".repeat(64),
      windowDays: 90,
      harnesses: [
        { harness: "h".repeat(32), days },
        ...Array.from({ length: 7 }, (_, index) => ({
          harness: `harness-${index}`,
          days: [],
        })),
      ],
    });
    expect(payload.harnesses).toHaveLength(8);
    expect(payload.harnesses[0]?.days).toHaveLength(90);
  });

  const rejectedPayloads: readonly {
    readonly label: string;
    readonly payload: unknown;
    readonly rejection: RegExp;
  }[] = [
    {
      label: "an unknown payload property",
      payload: { ...validPayload, hostname: "kira" },
      rejection: /hostname/,
    },
    {
      label: "an unknown property on a harness",
      payload: {
        ...validPayload,
        harnesses: [{ harness: "claude", days: [], version: 2 }],
      },
      rejection: /version/,
    },
    {
      label: "an unknown property on a day",
      payload: payloadWithClaudeDays([{ ...claudeDay, tokens: 4 }]),
      rejection: /tokens/,
    },
    {
      label: "a recorded stamp without a timezone designator",
      payload: { ...validPayload, recordedAt: "2026-12-13 21:30:00" },
      rejection: /recordedAt/,
    },
    {
      label: "an empty machine label",
      payload: { ...validPayload, machineLabel: "" },
      rejection: /machineLabel/,
    },
    {
      label: "a machine label past sixty four characters",
      payload: { ...validPayload, machineLabel: "m".repeat(65) },
      rejection: /machineLabel/,
    },
    {
      label: "a window of zero days",
      payload: { ...validPayload, windowDays: 0 },
      rejection: /windowDays/,
    },
    {
      label: "a window past ninety days",
      payload: { ...validPayload, windowDays: 91 },
      rejection: /windowDays/,
    },
    {
      label: "a fractional window",
      payload: { ...validPayload, windowDays: 14.5 },
      rejection: /windowDays/,
    },
    {
      label: "no harness at all",
      payload: { ...validPayload, harnesses: [] },
      rejection: /harnesses/,
    },
    {
      label: "more than eight harnesses",
      payload: {
        ...validPayload,
        harnesses: Array.from({ length: 9 }, (_, index) => ({
          harness: `harness-${index}`,
          days: [],
        })),
      },
      rejection: /harnesses/,
    },
    {
      label: "an empty harness name",
      payload: { ...validPayload, harnesses: [{ harness: "", days: [] }] },
      rejection: /harness/,
    },
    {
      label: "a harness name past thirty two characters",
      payload: {
        ...validPayload,
        harnesses: [{ harness: "h".repeat(33), days: [] }],
      },
      rejection: /harness/,
    },
    {
      label: "the same harness twice",
      payload: {
        ...validPayload,
        harnesses: [
          { harness: "claude", days: [] },
          { harness: "claude", days: [] },
        ],
      },
      rejection: /more than once/,
    },
    {
      label: "the same day twice within a harness",
      payload: payloadWithClaudeDays([claudeDay, claudeDay]),
      rejection: /more than once/,
    },
    {
      label: "more than ninety days for one harness",
      payload: payloadWithClaudeDays(
        Array.from({ length: 91 }, (_, offset) => ({
          ...claudeDay,
          day: new Date(Date.UTC(2026, 0, 1 + offset))
            .toISOString()
            .slice(0, 10),
        })),
      ),
      rejection: /days/,
    },
    {
      label: "a day that is not written YYYY-MM-DD",
      payload: payloadWithClaudeDays([{ ...claudeDay, day: "12/05/2026" }]),
      rejection: /day/,
    },
    {
      label: "a day that is not on the calendar",
      payload: payloadWithClaudeDays([{ ...claudeDay, day: "2026-02-30" }]),
      rejection: /day/,
    },
    {
      label: "a fractional session count",
      payload: payloadWithClaudeDays([{ ...claudeDay, sessionCount: 1.5 }]),
      rejection: /sessionCount/,
    },
    {
      label: "a negative session count",
      payload: payloadWithClaudeDays([{ ...claudeDay, sessionCount: -1 }]),
      rejection: /sessionCount/,
    },
    {
      label: "negative active seconds",
      payload: payloadWithClaudeDays([{ ...claudeDay, activeSeconds: -0.1 }]),
      rejection: /activeSeconds/,
    },
    {
      label: "negative model seconds",
      payload: payloadWithClaudeDays([{ ...claudeDay, modelSeconds: -1 }]),
      rejection: /modelSeconds/,
    },
    {
      label: "negative tool blocked seconds",
      payload: payloadWithClaudeDays([
        { ...claudeDay, toolBlockedSeconds: -1 },
      ]),
      rejection: /toolBlockedSeconds/,
    },
    {
      label: "negative delegation seconds",
      payload: payloadWithClaudeDays([{ ...claudeDay, delegationSeconds: -1 }]),
      rejection: /delegationSeconds/,
    },
    {
      label: "negative harness gap seconds",
      payload: payloadWithClaudeDays([{ ...claudeDay, harnessGapSeconds: -1 }]),
      rejection: /harnessGapSeconds/,
    },
    {
      label: "seconds written as text",
      payload: payloadWithClaudeDays([{ ...claudeDay, modelSeconds: "3000" }]),
      rejection: /modelSeconds/,
    },
    {
      label: "a day missing a field",
      payload: payloadWithClaudeDays([
        (({ harnessGapSeconds: _omitted, ...rest }) => rest)(claudeDay),
      ]),
      rejection: /harnessGapSeconds/,
    },
  ];

  it.each(rejectedPayloads)("rejects $label", ({ payload, rejection }) => {
    expect(() => parseAgentSessionLatencyPayload(payload)).toThrow(rejection);
  });

  it("throws the contract violation type so the api answers with four hundred", () => {
    expect(() => parseAgentSessionLatencyPayload({})).toThrow(
      IngestionContractViolationError,
    );
  });
});
