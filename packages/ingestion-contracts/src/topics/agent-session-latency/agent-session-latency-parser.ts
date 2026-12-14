import { requireNonNegativeInteger } from "../../field-parsers/number-field-parsers";
import {
  asObjectRecord,
  rejectUnknownKeys,
  requireArray,
} from "../../field-parsers/record-shape-field-parsers";
import {
  requireString,
  requireTimestamp,
} from "../../field-parsers/text-field-parsers";
import { IngestionContractViolationError } from "../../ingestion-types";
import { parseAgentSessionLatencyDay } from "./agent-session-latency-day-parser";
import type {
  AgentSessionLatencyHarness,
  AgentSessionLatencyPayload,
} from "./agent-session-latency-types";

const PAYLOAD_CONTEXT = "agent-session-latency payload";
const MACHINE_LABEL_MAXIMUM_LENGTH = 64;
const HARNESS_NAME_MAXIMUM_LENGTH = 32;
const WINDOW_DAYS_MINIMUM = 1;
const WINDOW_DAYS_MAXIMUM = 90;
const HARNESSES_MINIMUM = 1;
const HARNESSES_MAXIMUM = 8;
const DAYS_PER_HARNESS_MAXIMUM = 90;

function requireBoundedString(
  record: Record<string, unknown>,
  key: string,
  maximumLength: number,
  context: string,
): string {
  const candidate = requireString(record, key, context);
  if (Array.from(candidate).length > maximumLength) {
    throw new IngestionContractViolationError(
      `${context} field ${key} must be at most ${maximumLength} characters`,
    );
  }
  return candidate;
}

function requireBoundedArray(
  record: Record<string, unknown>,
  key: string,
  minimumLength: number,
  maximumLength: number,
  context: string,
): readonly unknown[] {
  const candidate = requireArray(record, key, context);
  if (candidate.length < minimumLength || candidate.length > maximumLength) {
    throw new IngestionContractViolationError(
      `${context} field ${key} must hold between ${minimumLength} and ${maximumLength} items`,
    );
  }
  return candidate;
}

function parseHarness(
  value: unknown,
  index: number,
): AgentSessionLatencyHarness {
  const record = asObjectRecord(value, `${PAYLOAD_CONTEXT} harness ${index}`);
  rejectUnknownKeys(
    record,
    ["harness", "days"],
    `${PAYLOAD_CONTEXT} harness ${index}`,
  );
  const harness = requireBoundedString(
    record,
    "harness",
    HARNESS_NAME_MAXIMUM_LENGTH,
    `${PAYLOAD_CONTEXT} harness ${index}`,
  );
  const context = `${PAYLOAD_CONTEXT} harness ${harness}`;
  const days = requireBoundedArray(
    record,
    "days",
    0,
    DAYS_PER_HARNESS_MAXIMUM,
    context,
  ).map((entry, dayIndex) =>
    parseAgentSessionLatencyDay(entry, dayIndex, context),
  );
  assertDaysAreDistinct(harness, days);
  return { harness, days };
}

function assertDaysAreDistinct(
  harness: string,
  days: readonly { readonly day: string }[],
): void {
  const seen = new Set<string>();
  for (const entry of days) {
    if (seen.has(entry.day)) {
      throw new IngestionContractViolationError(
        `${PAYLOAD_CONTEXT} harness ${harness} reports the day ${entry.day} more than once`,
      );
    }
    seen.add(entry.day);
  }
}

function assertHarnessesAreDistinct(
  harnesses: readonly AgentSessionLatencyHarness[],
): void {
  const seen = new Set<string>();
  for (const entry of harnesses) {
    if (seen.has(entry.harness)) {
      throw new IngestionContractViolationError(
        `${PAYLOAD_CONTEXT} reports the harness ${entry.harness} more than once`,
      );
    }
    seen.add(entry.harness);
  }
}

function requireWindowDays(record: Record<string, unknown>): number {
  const windowDays = requireNonNegativeInteger(
    record,
    "windowDays",
    PAYLOAD_CONTEXT,
  );
  if (windowDays < WINDOW_DAYS_MINIMUM || windowDays > WINDOW_DAYS_MAXIMUM) {
    throw new IngestionContractViolationError(
      `${PAYLOAD_CONTEXT} field windowDays must be between ${WINDOW_DAYS_MINIMUM} and ${WINDOW_DAYS_MAXIMUM}`,
    );
  }
  return windowDays;
}

export function parseAgentSessionLatencyPayload(
  value: unknown,
): AgentSessionLatencyPayload {
  const record = asObjectRecord(value, PAYLOAD_CONTEXT);
  rejectUnknownKeys(
    record,
    ["recordedAt", "machineLabel", "windowDays", "harnesses"],
    PAYLOAD_CONTEXT,
  );

  const recordedAt = requireTimestamp(record, "recordedAt", PAYLOAD_CONTEXT);
  const machineLabel = requireBoundedString(
    record,
    "machineLabel",
    MACHINE_LABEL_MAXIMUM_LENGTH,
    PAYLOAD_CONTEXT,
  );
  const windowDays = requireWindowDays(record);
  const harnesses = requireBoundedArray(
    record,
    "harnesses",
    HARNESSES_MINIMUM,
    HARNESSES_MAXIMUM,
    PAYLOAD_CONTEXT,
  ).map(parseHarness);

  assertHarnessesAreDistinct(harnesses);

  return { recordedAt, machineLabel, windowDays, harnesses };
}
