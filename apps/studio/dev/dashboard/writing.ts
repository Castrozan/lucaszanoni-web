import type { IncomingMessage } from "node:http";
import type { OpenSession } from "../../src/dashboard/board";
import { readJson, Refusal } from "../http";
import { listDrafts, recordVerdict } from "../reviewPlugin";
import { slug } from "../../src/dashboard/slug";
import { recordSaid, recordWords, tellOf, text } from "./choices";
import { readFilms } from "./films";
import { changeOpen, readOpen, type Open } from "./open";

const QUIET = 180_000;
const AGAIN = 60_000;

interface Running {
  readonly timers: Map<string, NodeJS.Timeout>;
  readonly settling: Map<string, Promise<void>>;
  readonly newest: Map<string, number>;
}

const acrossRestarts = globalThis as { studioWriting?: Running };
const { timers, settling, newest } = (acrossRestarts.studioWriting ??= {
  timers: new Map(),
  settling: new Map(),
  newest: new Map(),
});
let sessions: () => readonly OpenSession[] = () => [];

function settleIn(key: string, wait: number): void {
  clearTimeout(timers.get(key));
  timers.set(
    key,
    setTimeout(() => void settle(key), wait),
  );
}

function record(open: Open): Promise<unknown> {
  if (open.kind === "choice") return recordWords(open);
  if (!open.word)
    return recordWords({
      words: open.words,
      given: {
        kind: "words",
        about: `film/${readFilms().find((film) => film.title === open.title)?.id ?? slug(open.title)}`,
        name: open.title,
        session: null,
        page: "",
      },
    });
  return open.kind === "draft"
    ? recordVerdict({ ...open, word: open.word })
    : recordSaid({ ...open, word: open.word });
}

async function close(key: string): Promise<void> {
  const open = readOpen()[key];
  if (!open) return;
  if (!open.recorded) {
    await record(open);
    changeOpen(key, { ...open, recorded: true });
  }
  await tellOf(open, sessions());
  if (readOpen()[key]?.changed === open.changed) changeOpen(key, null);
}

function settle(key: string): Promise<void> {
  clearTimeout(timers.get(key));
  timers.delete(key);
  const before = settling.get(key) ?? Promise.resolve();
  const now = before
    .then(() => close(key))
    .catch((error: Error) => {
      console.error(`His words on ${key} are kept, not told: ${error.message}`);
      settleIn(key, AGAIN);
    });
  settling.set(key, now);
  return now;
}

export function startWriting(read: () => readonly OpenSession[]): void {
  sessions = read;
  for (const [key, open] of Object.entries(readOpen()))
    settleIn(key, Math.max(0, Date.parse(open.changed) + QUIET - Date.now()));
}

function opened(given: Record<string, unknown>, base: string): [string, Open] {
  const kept = {
    words: text(given, "words"),
    changed: new Date().toISOString(),
    recorded: false,
  };
  if (given.kind === "words" || given.kind === "answer") {
    const session = text(given, "session") || null;
    const about = text(given, "about");
    const name = text(given, "name");
    if (!about || !name) throw new Refusal(400, "words are about something");
    return [
      `${given.kind}/${about}/${name}`,
      {
        ...kept,
        kind: "choice",
        given: {
          kind: given.kind,
          about,
          name,
          session,
          page: text(given, "page"),
        },
      },
    ];
  }
  const title = text(given, "title");
  const { word, version, seconds } = given;
  if (word !== "good" && word !== "bad" && word !== null)
    throw new Refusal(400, "verdict is good or bad");
  const draft = listDrafts(base).find((one) => one.title === title);
  const judged = draft?.versions.find((one) => one.n === version);
  const shown = version === null ? draft?.versions.at(-1) : judged;
  if (version !== null && !shown) throw new Refusal(404, "no such version");
  if (!shown && !readFilms().some((film) => film.title === title))
    throw new Refusal(404, "no such film");
  return [
    `verdict/${title}/${shown?.n ?? 0}`,
    {
      ...kept,
      kind: shown ? "draft" : "film",
      title,
      version: shown?.n ?? 0,
      source: shown?.source ?? "",
      word,
      seconds: typeof seconds === "number" && seconds >= 0 ? seconds : 0,
    },
  ];
}

export async function keepWriting(request: IncomingMessage, base: string) {
  const given = await readJson(request);
  const { at, done } = given;
  if (typeof at !== "number") throw new Refusal(400, "at is a time");
  const [key, open] = opened(given, base);
  if (at <= (newest.get(key) ?? 0)) return { kept: true };
  const empty = !open.words && (open.kind === "choice" || !open.word);
  changeOpen(key, empty ? null : open);
  newest.set(key, at);
  if (empty) clearTimeout(timers.get(key));
  else if (done === true) void settle(key);
  else settleIn(key, QUIET);
  return { kept: true };
}
