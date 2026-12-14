import {
  requireNonNegativeInteger,
  requireNonNegativeNumber,
} from "../../field-parsers/number-field-parsers";
import {
  asObjectRecord,
  rejectUnknownKeys,
} from "../../field-parsers/record-shape-field-parsers";
import { requireString } from "../../field-parsers/text-field-parsers";
import { IngestionContractViolationError } from "../../ingestion-types";
import type { AgentSessionLatencyDay } from "./agent-session-latency-types";

const CALENDAR_DAY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function requireCalendarDay(
  record: Record<string, unknown>,
  context: string,
): string {
  const day = requireString(record, "day", context);
  const parsedDay = new Date(`${day}T00:00:00Z`);
  if (
    !CALENDAR_DAY_PATTERN.test(day) ||
    Number.isNaN(parsedDay.valueOf()) ||
    parsedDay.toISOString().slice(0, 10) !== day
  ) {
    throw new IngestionContractViolationError(
      `${context} field day must be a calendar date written YYYY-MM-DD`,
    );
  }
  return day;
}

export function parseAgentSessionLatencyDay(
  value: unknown,
  index: number,
  harnessContext: string,
): AgentSessionLatencyDay {
  const context = `${harnessContext} day ${index}`;
  const record = asObjectRecord(value, context);
  rejectUnknownKeys(
    record,
    [
      "day",
      "sessionCount",
      "activeSeconds",
      "modelSeconds",
      "toolBlockedSeconds",
      "delegationSeconds",
      "harnessGapSeconds",
    ],
    context,
  );
  return {
    day: requireCalendarDay(record, context),
    sessionCount: requireNonNegativeInteger(record, "sessionCount", context),
    activeSeconds: requireNonNegativeNumber(record, "activeSeconds", context),
    modelSeconds: requireNonNegativeNumber(record, "modelSeconds", context),
    toolBlockedSeconds: requireNonNegativeNumber(
      record,
      "toolBlockedSeconds",
      context,
    ),
    delegationSeconds: requireNonNegativeNumber(
      record,
      "delegationSeconds",
      context,
    ),
    harnessGapSeconds: requireNonNegativeNumber(
      record,
      "harnessGapSeconds",
      context,
    ),
  };
}
