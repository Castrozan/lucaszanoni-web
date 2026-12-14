import fc from "fast-check";
import { describe, expect, it } from "vitest";
import type {
  AgentSessionLatencyDay,
  AgentSessionLatencyPayload,
} from "@platform/ingestion-contracts";
import {
  STALE_MACHINE_SNAPSHOT_AGE_SECONDS,
  combineMachineLatency,
  isStaleMachineSnapshot,
  rankByMachineLabel,
  summarizeMachine,
} from "../../src/components/session-latency/machine-latency-views";
import { toolBlockedShareOf } from "../../src/components/session-latency/tool-blocked-trend-figures";
import { latencyDayWith } from "./session-latency-day-fixture";

const SUMMED_FIELDS = [
  "sessionCount",
  "activeSeconds",
  "modelSeconds",
  "toolBlockedSeconds",
  "delegationSeconds",
  "harnessGapSeconds",
] as const;

function machinePayload(
  overrides: Partial<AgentSessionLatencyPayload>,
): AgentSessionLatencyPayload {
  return {
    recordedAt: "2026-12-13T21:30:00Z",
    machineLabel: "71fc83e765e0",
    windowDays: 14,
    harnesses: [],
    ...overrides,
  };
}

const harnessNameArbitrary = fc.constantFrom("claude", "codex", "opencode");
const dayArbitrary = fc.constantFrom(
  "2026-12-01",
  "2026-12-02",
  "2026-12-03",
  "2026-12-04",
);
const secondsArbitrary = fc.integer({ min: 0, max: 50_000 });

const latencyDayArbitrary = fc
  .record({
    day: dayArbitrary,
    sessionCount: fc.integer({ min: 0, max: 30 }),
    activeSeconds: secondsArbitrary,
    modelSeconds: secondsArbitrary,
    toolBlockedSeconds: secondsArbitrary,
    delegationSeconds: secondsArbitrary,
    harnessGapSeconds: secondsArbitrary,
  })
  .map((day) => latencyDayWith(day));

const machinePayloadArbitrary = fc
  .record({
    machineLabel: fc.stringMatching(/^[0-9a-f]{12}$/),
    windowDays: fc.integer({ min: 1, max: 60 }),
    harnesses: fc.uniqueArray(
      fc.record({
        harness: harnessNameArbitrary,
        days: fc.uniqueArray(latencyDayArbitrary, {
          selector: (day) => day.day,
          maxLength: 4,
        }),
      }),
      { selector: (harness) => harness.harness, maxLength: 3 },
    ),
  })
  .map((payload) => machinePayload(payload));

const machinePayloadsArbitrary = fc.uniqueArray(machinePayloadArbitrary, {
  selector: (payload) => payload.machineLabel,
  minLength: 1,
  maxLength: 5,
});

function reportedDaysOf(
  payloads: readonly AgentSessionLatencyPayload[],
  harness: string,
  day: string,
): AgentSessionLatencyDay[] {
  return payloads.flatMap((payload) =>
    payload.harnesses
      .filter((harnessLatency) => harnessLatency.harness === harness)
      .flatMap((harnessLatency) =>
        harnessLatency.days.filter((reportedDay) => reportedDay.day === day),
      ),
  );
}

describe("combining the latency of every machine", () => {
  it("sums every second and session of a harness day over the machines that reported it", () => {
    fc.assert(
      fc.property(machinePayloadsArbitrary, (payloads) => {
        const combined = combineMachineLatency(payloads);
        for (const { harness, days } of combined.harnesses) {
          for (const combinedDay of days) {
            const reportedDays = reportedDaysOf(
              payloads,
              harness,
              combinedDay.day,
            );
            expect(reportedDays.length).toBeGreaterThan(0);
            for (const field of SUMMED_FIELDS) {
              expect(combinedDay[field]).toBe(
                reportedDays.reduce((total, day) => total + day[field], 0),
              );
            }
          }
        }
      }),
    );
  });

  it("keeps every harness and day some machine reported, each day once and oldest first", () => {
    fc.assert(
      fc.property(machinePayloadsArbitrary, (payloads) => {
        const combined = combineMachineLatency(payloads);
        const reportedPairs = new Set(
          payloads.flatMap((payload) =>
            payload.harnesses.flatMap(({ harness, days }) =>
              days.map((day) => `${harness} ${day.day}`),
            ),
          ),
        );
        const combinedPairs = combined.harnesses.flatMap(({ harness, days }) =>
          days.map((day) => `${harness} ${day.day}`),
        );
        expect(new Set(combinedPairs)).toEqual(reportedPairs);
        expect(combinedPairs).toHaveLength(reportedPairs.size);
        for (const { days } of combined.harnesses) {
          const dayNames = days.map((day) => day.day);
          expect(dayNames).toEqual([...dayNames].sort());
        }
        expect(
          new Set(combined.harnesses.map(({ harness }) => harness)),
        ).toEqual(
          new Set(
            payloads.flatMap((payload) =>
              payload.harnesses.map(({ harness }) => harness),
            ),
          ),
        );
      }),
    );
  });

  it("does not depend on the order machines arrive in", () => {
    fc.assert(
      fc.property(machinePayloadsArbitrary, (payloads) => {
        expect(combineMachineLatency([...payloads].reverse())).toEqual(
          combineMachineLatency(payloads),
        );
      }),
    );
  });

  it("weights shares by each machine's seconds rather than averaging machine shares", () => {
    const busyMachine = machinePayload({
      machineLabel: "44311640c9af",
      harnesses: [
        {
          harness: "claude",
          days: [
            latencyDayWith({
              day: "2026-12-05",
              activeSeconds: 9000,
              toolBlockedSeconds: 900,
            }),
          ],
        },
      ],
    });
    const quietMachine = machinePayload({
      machineLabel: "961d49af71cf",
      harnesses: [
        {
          harness: "claude",
          days: [
            latencyDayWith({
              day: "2026-12-05",
              activeSeconds: 1000,
              toolBlockedSeconds: 1000,
            }),
          ],
        },
      ],
    });

    const combined = combineMachineLatency([busyMachine, quietMachine]);

    expect(toolBlockedShareOf(combined.harnesses[0]?.days ?? [])).toBeCloseTo(
      0.19,
    );
  });

  it("covers the widest window any machine reported", () => {
    expect(
      combineMachineLatency([
        machinePayload({ machineLabel: "a", windowDays: 7 }),
        machinePayload({ machineLabel: "b", windowDays: 28 }),
      ]).windowDays,
    ).toBe(28);
  });
});

describe("telling machines apart", () => {
  const now = Date.parse("2026-12-13T22:00:00Z");

  it("marks a machine stale once its snapshot is older than 48 hours", () => {
    expect(STALE_MACHINE_SNAPSHOT_AGE_SECONDS).toBe(48 * 60 * 60);
    expect(isStaleMachineSnapshot("2026-12-11T22:00:00Z", now)).toBe(false);
    expect(isStaleMachineSnapshot("2026-12-11T21:59:59Z", now)).toBe(true);
  });

  it("does not call a snapshot from the future stale", () => {
    expect(isStaleMachineSnapshot("2026-12-14T22:00:00Z", now)).toBe(false);
  });

  it("summarizes a machine by its label, recording moment, window and staleness", () => {
    expect(
      summarizeMachine(
        machinePayload({
          machineLabel: "961d49af71cf",
          recordedAt: "2026-12-10T08:00:00Z",
          windowDays: 21,
        }),
        now,
      ),
    ).toEqual({
      machineLabel: "961d49af71cf",
      recordedAt: "2026-12-10T08:00:00Z",
      windowDays: 21,
      stale: true,
    });
  });

  it("ranks machines by label so the order does not follow arrival", () => {
    expect(
      rankByMachineLabel([
        machinePayload({ machineLabel: "961d49af71cf" }),
        machinePayload({ machineLabel: "44311640c9af" }),
      ]).map((payload) => payload.machineLabel),
    ).toEqual(["44311640c9af", "961d49af71cf"]);
  });
});
