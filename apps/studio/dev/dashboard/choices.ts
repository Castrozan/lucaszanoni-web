import { execFile } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { appendFile } from "node:fs/promises";
import type { IncomingMessage } from "node:http";
import { join } from "node:path";
import { promisify } from "node:util";
import type { Choice, OpenSession } from "../../src/dashboard/board";
import { readJson, Refusal } from "../http";
import { LIBRARY } from "../reviewPlugin";
import { slug } from "../../src/dashboard/slug";
import { readOpen, type Open, type OpenVerdict, type OpenWords } from "./open";
import { changeQueue, QUEUE } from "./queue";

export const CHOICES = "sessions/dashboard/choices.jsonl";
const SAID = "sessions/dashboard/said.jsonl";
const OWNER = /^video-main(-\d+)?$/;
const KINDS = ["next", "queue", "way", "model", "plan"] as const;
const LONGEST = 8000;
const run = promisify(execFile);

const now = () => new Date().toISOString();

const add = (file: string, row: object) =>
  appendFile(join(LIBRARY, file), `${JSON.stringify(row)}\n`);

export function text(given: Record<string, unknown>, key: string): string {
  const value = given[key] ?? "";
  if (typeof value !== "string" || value.length > LONGEST)
    throw new Refusal(400, `${key} is a short text`);
  return value.trim();
}

const stillOpen = (): Choice[] =>
  Object.values(readOpen()).flatMap((one) => {
    if (one.recorded || (one.kind !== "choice" && one.word)) return [];
    const given =
      one.kind === "choice"
        ? one.given
        : {
            kind: "words" as const,
            about: `film/${slug(one.title)}`,
            name: one.title,
            session: null,
            page: "",
          };
    const { changed: time, words } = one;
    return [{ ...given, time, words, choice: null, open: true }];
  });

export function readChoices(): Choice[] {
  const file = join(LIBRARY, CHOICES);
  const kept = existsSync(file)
    ? readFileSync(file, "utf8")
        .split("\n")
        .filter(Boolean)
        .map((line) => JSON.parse(line) as Choice)
    : [];
  return [...kept, ...stillOpen()];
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

const MOVED: Record<string, string> = {
  first: "put first in the plan",
  drop: "dropped from the plan",
  back: "brought back into the plan",
};

const MESSAGE: Record<(typeof KINDS)[number], (choice: Choice) => string> = {
  next: ({ name, choice, words }) =>
    `chose what we make next: ${name}, "${choice}".${quoted(words)}`,
  queue: ({ about, name, choice }) =>
    `${MOVED[choice ?? ""]}: ${name} (${QUEUE}, ${about}, already changed there)`,
  way: ({ name, choice, words }) =>
    `chose the way for the next ${name}: "${choice}".${quoted(words)}`,
  model: ({ name, choice, words }) =>
    `chose the model for ${name}: "${choice}".${quoted(words)}`,
  plan: ({ choice, words }) =>
    `wants the plan "${choice}". Nothing is bought yet.${quoted(words)}`,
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
  if (!choice.choice) throw new Refusal(400, "there is nothing in it");
  if (kind === "queue") changeQueue(choice.about, choice.choice);
  await add(CHOICES, choice);
  const told = await tell(
    session ?? ownerOf(sessions),
    CHOICES,
    `Lucas, on the dashboard, ${MESSAGE[kind](choice)} (${CHOICES})`,
  );
  return { ...choice, told };
}

export const recordWords = ({
  given,
  words,
}: Pick<OpenWords, "given" | "words">) =>
  add(CHOICES, { time: now(), ...given, choice: null, words });

export const recordSaid = ({
  title,
  word,
  words,
}: Pick<OpenVerdict, "title" | "words"> & { readonly word: "good" | "bad" }) =>
  add(SAID, { title, time: now(), word, words, from: SAID });

export async function tellOf(
  open: Open,
  sessions: readonly OpenSession[],
): Promise<void> {
  const owner = ownerOf(sessions);
  if (open.kind === "choice") {
    const { kind, name, session } = open.given;
    const did =
      kind === "answer"
        ? `answered "${name}": "${open.words}"`
        : `wrote about "${name}": "${open.words}"`;
    const there = sessions.some((one) => one.id === session);
    await tell(
      there ? session : owner,
      CHOICES,
      `Lucas, on the dashboard, ${did} (${CHOICES})`,
    );
    return;
  }
  if (open.kind === "draft" && open.word) return;
  await tell(
    owner,
    open.word ? SAID : CHOICES,
    open.word
      ? `Lucas, on the dashboard, judged the film "${open.title}": ${open.word}.${quoted(open.words)} (${SAID})`
      : `Lucas, on the dashboard, wrote about the film "${open.title}", with no Good or Bad yet: "${open.words}" (${CHOICES})`,
  );
}
