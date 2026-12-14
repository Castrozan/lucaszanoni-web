import Ajv from "ajv";
import addFormats from "ajv-formats";
import { describe, expect, it } from "vitest";
import ingestionEventSchema from "../src/ingestion-event.schema.json";
import { parseIngestionEvent } from "../src/ingestion-event-parser";
import { INGESTION_TOPIC_CONTRACTS } from "../src/ingestion-topic-registry";
import {
  agentSessionLatencyEventFixture,
  claudeUsageEventFixture,
  testBaselineEventFixture,
  testCoverageEventFixture,
  testQualityEventFixture,
} from "./ingestion-test-fixtures";
import { testBaselineEvidenceEventFixture } from "./test-baseline-evidence-fixture";

const ajv = new Ajv({ allErrors: true });
addFormats(ajv);
const validateEnvelope = ajv.compile(ingestionEventSchema);

function validatePayload(topic: string, payload: unknown): boolean {
  const contract = INGESTION_TOPIC_CONTRACTS.find(
    (candidate) => candidate.topic === topic,
  );
  if (contract === undefined) {
    throw new Error(`no contract registered for topic ${topic}`);
  }
  return ajv.validate(contract.payloadSchema, payload);
}

const structurallyInvalidEvents: readonly {
  readonly label: string;
  readonly event: Record<string, unknown>;
}[] = [
  {
    label: "an unknown envelope property",
    event: { ...testBaselineEventFixture, ingestedAt: "2026-07-24T00:00:00Z" },
  },
  {
    label: "a topic that is not a url safe label",
    event: { ...testBaselineEventFixture, topic: "Dotfiles/Test Baseline" },
  },
  {
    label: "a fractional schema version",
    event: { ...testBaselineEventFixture, schemaVersion: 1.5 },
  },
  {
    label: "a produced at stamp without a timezone designator",
    event: { ...testBaselineEventFixture, producedAt: "2026-07-24T03:26:24" },
  },
  {
    label: "an unknown property inside the source block",
    event: {
      ...testBaselineEventFixture,
      source: { ...testBaselineEventFixture.source, branch: "main" },
    },
  },
  {
    label: "a missing payload",
    event: (() => {
      const { payload: _omitted, ...withoutPayload } = testBaselineEventFixture;
      return withoutPayload;
    })(),
  },
];

const structurallyInvalidPayloads: readonly {
  readonly label: string;
  readonly payload: Record<string, unknown>;
}[] = [
  {
    label: "an unknown payload property",
    payload: { ...testBaselineEventFixture.payload, durationSeconds: 12 },
  },
  {
    label: "a pass rate outside the unit interval",
    payload: { ...testBaselineEventFixture.payload, passRate: 1.4 },
  },
  {
    label: "a fractional test count",
    payload: { ...testBaselineEventFixture.payload, totalTests: 6.5 },
  },
  {
    label: "an empty category list",
    payload: { ...testBaselineEventFixture.payload, categories: [] },
  },
  {
    label: "a partial eval evidence extension",
    payload: {
      ...testBaselineEventFixture.payload,
      oldestEvidenceAt: "2026-07-20T03:26:24.774576+00:00",
    },
  },
];

const referenceEvents: readonly {
  readonly label: string;
  readonly event: { readonly topic: string; readonly payload: unknown };
}[] = [
  { label: "dotfiles-test-baseline", event: testBaselineEventFixture },
  {
    label: "dotfiles-test-baseline evidence",
    event: testBaselineEvidenceEventFixture,
  },
  { label: "dotfiles-test-coverage", event: testCoverageEventFixture },
  { label: "dotfiles-test-quality", event: testQualityEventFixture },
  { label: "claude-usage", event: claudeUsageEventFixture },
  { label: "agent-session-latency", event: agentSessionLatencyEventFixture },
];

const latencyDay = agentSessionLatencyEventFixture.payload.harnesses[0].days[0];

function latencyPayloadWithDay(day: Record<string, unknown>) {
  return {
    ...agentSessionLatencyEventFixture.payload,
    harnesses: [{ harness: "claude", days: [day] }],
  };
}

const latencyStructurallyInvalidPayloads: readonly {
  readonly label: string;
  readonly payload: Record<string, unknown>;
}[] = [
  {
    label: "an unknown payload property",
    payload: { ...agentSessionLatencyEventFixture.payload, hostname: "kira" },
  },
  {
    label: "an unknown property on a harness",
    payload: {
      ...agentSessionLatencyEventFixture.payload,
      harnesses: [{ harness: "claude", days: [], version: 2 }],
    },
  },
  {
    label: "an unknown property on a day",
    payload: latencyPayloadWithDay({ ...latencyDay, tokens: 4 }),
  },
  {
    label: "a day missing a field",
    payload: latencyPayloadWithDay(
      (({ harnessGapSeconds: _omitted, ...rest }) => rest)(latencyDay),
    ),
  },
  {
    label: "an empty machine label",
    payload: { ...agentSessionLatencyEventFixture.payload, machineLabel: "" },
  },
  {
    label: "a machine label past sixty four characters",
    payload: {
      ...agentSessionLatencyEventFixture.payload,
      machineLabel: "m".repeat(65),
    },
  },
  {
    label: "a window of zero days",
    payload: { ...agentSessionLatencyEventFixture.payload, windowDays: 0 },
  },
  {
    label: "a window past ninety days",
    payload: { ...agentSessionLatencyEventFixture.payload, windowDays: 91 },
  },
  {
    label: "a fractional window",
    payload: { ...agentSessionLatencyEventFixture.payload, windowDays: 14.5 },
  },
  {
    label: "no harness at all",
    payload: { ...agentSessionLatencyEventFixture.payload, harnesses: [] },
  },
  {
    label: "more than eight harnesses",
    payload: {
      ...agentSessionLatencyEventFixture.payload,
      harnesses: Array.from({ length: 9 }, (_, index) => ({
        harness: `harness-${index}`,
        days: [],
      })),
    },
  },
  {
    label: "an empty harness name",
    payload: {
      ...agentSessionLatencyEventFixture.payload,
      harnesses: [{ harness: "", days: [] }],
    },
  },
  {
    label: "a harness name past thirty two characters",
    payload: {
      ...agentSessionLatencyEventFixture.payload,
      harnesses: [{ harness: "h".repeat(33), days: [] }],
    },
  },
  {
    label: "more than ninety days for one harness",
    payload: {
      ...agentSessionLatencyEventFixture.payload,
      harnesses: [
        {
          harness: "claude",
          days: Array.from({ length: 91 }, (_, offset) => ({
            ...latencyDay,
            day: new Date(Date.UTC(2026, 0, 1 + offset))
              .toISOString()
              .slice(0, 10),
          })),
        },
      ],
    },
  },
  {
    label: "a day that is not written YYYY-MM-DD",
    payload: latencyPayloadWithDay({ ...latencyDay, day: "12/05/2026" }),
  },
  {
    label: "a fractional session count",
    payload: latencyPayloadWithDay({ ...latencyDay, sessionCount: 1.5 }),
  },
  {
    label: "negative model seconds",
    payload: latencyPayloadWithDay({ ...latencyDay, modelSeconds: -1 }),
  },
  {
    label: "negative delegation seconds",
    payload: latencyPayloadWithDay({ ...latencyDay, delegationSeconds: -1 }),
  },
  {
    label: "seconds written as text",
    payload: latencyPayloadWithDay({ ...latencyDay, activeSeconds: "7200" }),
  },
];

const crossFieldViolations: readonly {
  readonly label: string;
  readonly topic: string;
  readonly event: Record<string, unknown>;
  readonly payload: Record<string, unknown>;
  readonly rejection: RegExp;
}[] = [
  {
    label: "an eval total that contradicts its categories",
    topic: testBaselineEventFixture.topic,
    event: testBaselineEventFixture,
    payload: { ...testBaselineEventFixture.payload, totalTests: 7 },
    rejection: /totalTests/,
  },
  {
    label: "measured files that do not account for the run totals",
    topic: testCoverageEventFixture.topic,
    event: testCoverageEventFixture,
    payload: {
      ...testCoverageEventFixture.payload,
      files: testCoverageEventFixture.payload.files.slice(1),
    },
    rejection: /account for/,
  },
  {
    label: "more passing evals than the suite ran",
    topic: testQualityEventFixture.topic,
    event: testQualityEventFixture,
    payload: {
      ...testQualityEventFixture.payload,
      staticEvals: {
        ...testQualityEventFixture.payload.staticEvals,
        passedTests: 200,
      },
    },
    rejection: /passedTests/,
  },
  {
    label: "a usage spend the per model costs do not account for",
    topic: claudeUsageEventFixture.topic,
    event: claudeUsageEventFixture,
    payload: { ...claudeUsageEventFixture.payload, totalCostUsd: 400 },
    rejection: /totalCostUsd/,
  },
  {
    label: "the same harness reported twice",
    topic: agentSessionLatencyEventFixture.topic,
    event: agentSessionLatencyEventFixture,
    payload: {
      ...agentSessionLatencyEventFixture.payload,
      harnesses: [
        { harness: "claude", days: [] },
        { harness: "claude", days: [] },
      ],
    },
    rejection: /more than once/,
  },
  {
    label: "the same day reported twice for one harness",
    topic: agentSessionLatencyEventFixture.topic,
    event: agentSessionLatencyEventFixture,
    payload: {
      ...agentSessionLatencyEventFixture.payload,
      harnesses: [{ harness: "claude", days: [latencyDay, latencyDay] }],
    },
    rejection: /more than once/,
  },
  {
    label: "a day that is not on the calendar",
    topic: agentSessionLatencyEventFixture.topic,
    event: agentSessionLatencyEventFixture,
    payload: latencyPayloadWithDay({ ...latencyDay, day: "2026-02-30" }),
    rejection: /day/,
  },
];

describe("dual enforcement of the ingestion contracts", () => {
  it.each(referenceEvents)(
    "accepts the $label reference event on both the schema and the parser",
    ({ event }) => {
      expect(validateEnvelope(event)).toBe(true);
      expect(validatePayload(event.topic, event.payload)).toBe(true);
      expect(() => parseIngestionEvent(event)).not.toThrow();
    },
  );

  it.each(structurallyInvalidEvents)(
    "rejects $label on both the schema and the parser",
    ({ event }) => {
      expect(validateEnvelope(event)).toBe(false);
      expect(() => parseIngestionEvent(event)).toThrow();
    },
  );

  it.each(structurallyInvalidPayloads)(
    "rejects $label on both the schema and the parser",
    ({ payload }) => {
      expect(validatePayload(testBaselineEventFixture.topic, payload)).toBe(
        false,
      );
      expect(() =>
        parseIngestionEvent({ ...testBaselineEventFixture, payload }),
      ).toThrow();
    },
  );

  it.each(latencyStructurallyInvalidPayloads)(
    "rejects $label in an agent session latency payload on both the schema and the parser",
    ({ payload }) => {
      expect(
        validatePayload(agentSessionLatencyEventFixture.topic, payload),
      ).toBe(false);
      expect(() =>
        parseIngestionEvent({ ...agentSessionLatencyEventFixture, payload }),
      ).toThrow();
    },
  );

  it.each(crossFieldViolations)(
    "relies on the parser alone to reject $label",
    ({ topic, event, payload, rejection }) => {
      expect(validatePayload(topic, payload)).toBe(true);
      expect(() => parseIngestionEvent({ ...event, payload })).toThrow(
        rejection,
      );
    },
  );

  it("compiles the payload schema of every registered topic", () => {
    for (const contract of INGESTION_TOPIC_CONTRACTS) {
      expect(() => ajv.compile(contract.payloadSchema)).not.toThrow();
    }
  });
});
