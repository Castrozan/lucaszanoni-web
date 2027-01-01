import { execFile } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { appendFile } from "node:fs/promises";
import type { IncomingMessage } from "node:http";
import { join } from "node:path";
import { promisify } from "node:util";
import type { Choice, OpenSession } from "../../src/dashboard/board";
import { readJson, Refusal } from "../http";
import { LIBRARY } from "../reviewPlugin";
import { readFilms } from "./films";

export const CHOICES = "sessions/dashboard/choices.jsonl";
const SAID = "sessions/dashboard/said.jsonl";
const OWNER = /^video-main(-\d+)?$/;
const KINDS = ["next", "way", "model", "plan", "answer", "words"] as const;
const LONGEST = 8000;
const run = promisify(execFile);

const now = () => new Date().toISOString();

const add = (file: string, row: object) =>
  appendFile(join(LIBRARY, file), `${JSON.stringify(row)}\n`);

function text(given: Record<string, unknown>, key: string): string {
  const value = given[key] ?? "";
  if (typeof value !== "string" || value.length > LONGEST)
    throw new Refusal(400, `${key} is a short text`);
  return value.trim();
}

export function readChoices(): Choice[] {
  const file = join(LIBRARY, CHOICES);
  if (!existsSync(file)) return [];
  return readFileSync(file, "utf8")
    .split("\n")
    .filter(Boolean)
    .map((line) => JSON.parse(line) as Choice);
}

const ownerOf = (sessions: readonly OpenSession[]) =>
  sessions
    .filter((one) => OWNER.test(one.folder))
    .toSorted((a, b) => b.started - a.started)[0]?.id ?? null;

async function tell(session: string | null, kept: string, message: string) {
  if (!session) return false;
  try {
    await run("a2a", ["send", "--sender", "dashboard", session, message]);
    return true;
  } catch (error) {
    throw new Refusal(
      502,
      `kept in ${kept}, but no session got it: ${(error as Error).message.split("\n")[0]}`,
    );
  }
}

const quoted = (words: string) => (words ? ` His words: "${words}"` : "");

const MESSAGE: Record<Choice["kind"], (choice: Choice) => string> = {
  next: ({ name, choice, words }) =>
    `chose what we make next: ${name}, "${choice}".${quoted(words)}`,
  way: ({ name, choice, words }) =>
    `chose the way for the next ${name}: "${choice}".${quoted(words)}`,
  model: ({ name, choice, words }) =>
    `chose the model for ${name}: "${choice}".${quoted(words)}`,
  plan: ({ choice, words }) =>
    `wants the plan "${choice}". Nothing is bought yet.${quoted(words)}`,
  answer: ({ name, words }) => `answered "${name}": "${words}"`,
  words: ({ name, words }) => `wrote about "${name}": "${words}"`,
};

export async function recordChoice(
  request: IncomingMessage,
  sessions: readonly OpenSession[],
): Promise<Choice & { told: boolean }> {
  const given = await readJson(request);
  const kind = KINDS.find((one) => one === given.kind);
  if (!kind) throw new Refusal(400, "no such kind of choice");
  const session = text(given, "session") || null;
  if (session && !sessions.some((one) => one.id === session))
    throw new Refusal(404, "that session is closed");
  const choice: Choice = {
    time: now(),
    kind,
    about: text(given, "about"),
    name: text(given, "name"),
    choice: text(given, "choice") || null,
    words: text(given, "words"),
    session,
    page: text(given, "page"),
  };
  if (!choice.about || !choice.name)
    throw new Refusal(400, "a choice is about something");
  if (kind === "answer" || kind === "words" ? !choice.words : !choice.choice)
    throw new Refusal(400, "there is nothing in it");
  await add(CHOICES, choice);
  const told = await tell(
    session ?? ownerOf(sessions),
    CHOICES,
    `Lucas, on the dashboard, ${MESSAGE[kind](choice)} (${CHOICES})`,
  );
  return { ...choice, told };
}

export async function recordVerdict(
  request: IncomingMessage,
  sessions: readonly OpenSession[],
) {
  const given = await readJson(request);
  const title = text(given, "title");
  const { word } = given;
  if (word !== "good" && word !== "bad")
    throw new Refusal(400, "verdict is good or bad");
  if (!readFilms().some((film) => film.title === title))
    throw new Refusal(404, "no such film");
  const words = text(given, "words");
  await add(SAID, { title, time: now(), word, words, from: SAID });
  const told = await tell(
    ownerOf(sessions),
    SAID,
    `Lucas, on the dashboard, judged the film "${title}": ${word}.${quoted(words)} (${SAID})`,
  );
  return { told };
}
