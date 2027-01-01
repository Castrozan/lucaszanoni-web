import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { LIBRARY, readVerdicts } from "../reviewPlugin";
import { readChoices } from "./choices";
import { openVerdicts } from "./open";
import type {
  Best,
  Credits,
  Film,
  Focus,
  Lesson,
  Level,
  Model,
  Ranking,
  Said,
  Subscription,
  Way,
  Word,
} from "../../src/dashboard/board";

const BUTTON = "sessions/showcase/verdicts.jsonl";
const SAID = "sessions/dashboard/said.jsonl";
const BESIDE = 600_000;
const LESSONS = 4;
const BEST = 6;

interface Draft {
  readonly title: string;
  readonly version: number;
  readonly source: string;
  readonly made: string;
  readonly type: string;
  readonly session: string | null;
  readonly brief: string | null;
  readonly briefFrom: string | null;
}

interface Spoken extends Said {
  readonly title: string;
}

interface Kind {
  readonly id: string;
  readonly name: string;
  readonly next: string;
}

interface Shown {
  readonly id: string;
  readonly file: string;
}

const textOf = (path: string) => readFileSync(join(LIBRARY, path), "utf8");

const jsonOf = <T>(path: string) => JSON.parse(textOf(path)) as T;

const linesOf = <T>(path: string): T[] =>
  existsSync(join(LIBRARY, path))
    ? textOf(path)
        .split("\n")
        .filter(Boolean)
        .map((line) => JSON.parse(line) as T)
    : [];

export const makersOfDrafts = () =>
  new Map(
    linesOf<Draft>("sessions/showcase/drafts.jsonl").flatMap(
      ({ title, briefFrom }) =>
        briefFrom ? [[title, briefFrom.split(" ")[0]!] as const] : [],
    ),
  );

export const readFocus = () => jsonOf<Focus>("sessions/dashboard/focus.json");

export const readCredits = () =>
  jsonOf<Credits>("sessions/dashboard/credits.json");

const byTime = (a: Said, b: Said) => Date.parse(a.time) - Date.parse(b.time);

function pressed(title: string): Said[] {
  return readVerdicts()
    .filter((one) => one.title === title)
    .map((one) => ({
      time: one.date,
      word: one.verdict as Word,
      words: one.note,
      from: BUTTON,
    }));
}

const isSame = (a: Said, b: Said) =>
  a.from === b.from && Math.abs(Date.parse(a.time) - Date.parse(b.time)) < 1000;

const wordsBeside = (film: Film, one: Said): string =>
  readChoices()
    .filter(
      ({ kind, about, name, time }) =>
        kind === "words" &&
        about.startsWith("film/") &&
        name === film.title &&
        Math.abs(Date.parse(time) - Date.parse(one.time)) < BESIDE,
    )
    .map(({ words }) => words)
    .join(" ");

function withVerdicts(film: Film, spoken: readonly Spoken[]): Film {
  const later = [
    ...spoken.filter((one) => one.title === film.title),
    ...pressed(film.title),
  ].filter((one) => !film.verdicts.some((known) => isSame(known, one)));
  const verdicts = [...film.verdicts, ...later].sort(byTime);
  const last = verdicts.at(-1);
  if (last && !last.words)
    verdicts.splice(-1, 1, { ...last, words: wordsBeside(film, last) });
  return { ...film, verdicts };
}

function filmOf(versions: readonly Draft[]): Film {
  const first = versions[0]!;
  const last = versions.at(-1)!;
  return {
    title: first.title,
    id: null,
    file: last.source.replace(`${LIBRARY}/`, ""),
    type: last.type,
    session: first.session,
    private: true,
    review: null,
    newer: null,
    brief: first.brief,
    briefFrom: first.briefFrom,
    draft: first.made,
    draftFrom: "sessions/showcase/drafts.jsonl",
    verdicts: [],
    unknown: first.brief
      ? null
      : "Its session made another film before, so its own start is not known.",
  };
}

export function readFilms(): Film[] {
  const made = jsonOf<(Film & { readonly replaced_by?: string })[]>(
    "sessions/dashboard/films-made.json",
  );
  const known = new Set(made.map((film) => film.title));
  const past = made.map(({ replaced_by: newer = null, ...film }) => {
    if (newer && !known.has(newer))
      throw new Error(`${film.title} is replaced by an unknown film, ${newer}`);
    return { ...film, newer };
  });
  const fresh = new Map<string, Draft[]>();
  for (const draft of linesOf<Draft>("sessions/showcase/drafts.jsonl")) {
    if (known.has(draft.title) || draft.type === "none") continue;
    fresh.set(draft.title, [...(fresh.get(draft.title) ?? []), draft]);
  }
  const spoken = [
    ...linesOf<Spoken>(SAID),
    ...openVerdicts("film").map(({ title, word, words, changed }) => ({
      title,
      word,
      words,
      time: changed,
      from: SAID,
    })),
  ];
  return [...past, ...[...fresh.values()].map(filmOf)].map((film) =>
    withVerdicts(film, spoken),
  );
}

const lastWord = (film: Film) => film.verdicts.at(-1) ?? null;

function levelOf(films: readonly Film[]): Level["level"] {
  if (films.length === 0) return 0;
  const judged = films
    .filter((film) => lastWord(film))
    .sort((a, b) => byTime(lastWord(b)!, lastWord(a)!));
  const isGood = (film: Film) => lastWord(film)!.word === "good";
  const good = judged.filter(isGood).length;
  if (good === 0) return 1;
  if (good === 1) return 2;
  return judged.length >= 3 && judged.slice(0, 3).every(isGood) ? 4 : 3;
}

export function readLevels(films: readonly Film[]): Level[] {
  return jsonOf<Kind[]>("types.json")
    .map(({ id, name }) => {
      const ours = films.filter((film) => film.type === id && !film.newer);
      return { id, name, level: levelOf(ours), films: ours };
    })
    .sort((a, b) => b.level - a.level);
}

export function readBest(films: readonly Film[]): Best[] {
  return jsonOf<Shown[]>("sessions/showcase/films.json")
    .slice(0, BEST)
    .map(({ id, file }) => {
      const film = films.find((one) => one.id === id);
      return { id, file, said: film ? lastWord(film) : null };
    });
}

function taughtBy(session: string | null): string | null {
  if (!session) return null;
  const row = textOf("EXPERIMENTS.md")
    .split("\n")
    .find(
      (line) =>
        line.startsWith("|") && line.split("|")[2]?.includes(`\`${session}\``),
    );
  return row?.split("|").at(-2)?.trim() || null;
}

export function readLessons(films: readonly Film[]): Lesson[] {
  return films
    .filter(
      (film) =>
        !film.newer && lastWord(film) && lastWord(film)!.word !== "good",
    )
    .sort((a, b) => byTime(lastWord(b)!, lastWord(a)!))
    .slice(0, LESSONS)
    .map((film) => ({
      title: film.title,
      said: lastWord(film)!,
      taught: taughtBy(film.session),
    }));
}

export function isFilm(file: string): boolean {
  return (
    readFilms().some((film) => film.file === file) ||
    jsonOf<Shown[]>("sessions/showcase/films.json").some(
      (film) => film.file === file,
    )
  );
}

export const isProof = (reference: string) =>
  readFilms().some(
    (film) =>
      film.briefFrom === reference ||
      film.draftFrom === reference ||
      film.verdicts.some((one) => one.from === reference),
  );

const OPTIONS = "sessions/dashboard/options";

export const optionFiles = () =>
  readdirSync(join(LIBRARY, OPTIONS))
    .filter((name) => name.endsWith(".json"))
    .map((name) => `${OPTIONS}/${name}`);

const inFile = <T>(rows: readonly T[] | undefined, file: string) =>
  (rows ?? []).map((row) => ({ ...row, file }));

export function readOptions(file: string): {
  models: Model[];
  subscriptions: Subscription[];
} {
  const found = jsonOf<{
    models?: Omit<Model, "file">[];
    subscriptions?: Omit<Subscription, "file">[];
  }>(file);
  return {
    models: inFile(found.models, file) as Model[],
    subscriptions: inFile(found.subscriptions, file) as Subscription[],
  };
}

export const readWays = (levels: readonly Level[]): Way[] =>
  jsonOf<Kind[]>("types.json")
    .map(({ id, name, next }) => ({
      id,
      name,
      next,
      level: levels.find((one) => one.id === id)?.level ?? 0,
    }))
    .sort((a, b) => a.level - b.level);

export const RANKING = "sessions/types/ranking/rows";

interface RankedRow extends Pick<Ranking, "id" | "name" | "kind"> {
  readonly ways?: readonly {
    readonly name: string;
    readonly who?: string;
    readonly cost?: string;
    readonly time?: string;
    readonly steps?: readonly string[];
    readonly proof?: readonly {
      readonly url?: string;
      readonly file?: string;
    }[];
  }[];
  readonly waiting?: readonly {
    readonly name: string;
    readonly url?: string;
  }[];
}

const CLIP = /^(ours|sessions)\/(?!.*\.\.).+\.mp4$/;

export const readRanking = (): Ranking[] =>
  readdirSync(join(LIBRARY, RANKING))
    .filter((name) => name.endsWith(".json"))
    .map((entry) => {
      const file = `${RANKING}/${entry}`;
      const {
        id,
        name,
        kind,
        ways = [],
        waiting = [],
      } = jsonOf<RankedRow>(file);
      return {
        id,
        name,
        kind,
        file,
        ways: [
          ...ways.map(
            ({ name: way, who, cost, time, steps = [], proof = [] }) => ({
              name: way,
              who: who ?? null,
              cost: cost ?? null,
              time: time ?? null,
              steps,
              clip:
                proof.find(
                  (one) =>
                    one.file &&
                    CLIP.test(one.file) &&
                    existsSync(join(LIBRARY, one.file)),
                )?.file ?? null,
              url: proof.find((one) => one.url)?.url ?? null,
              tried: true,
            }),
          ),
          ...waiting.map(({ name: way, url }) => ({
            name: way,
            who: null,
            cost: null,
            time: null,
            steps: [],
            clip: null,
            url: url ?? null,
            tried: false,
          })),
        ],
      };
    });

export const isClip = (file: string) =>
  readRanking().some((row) => row.ways.some((way) => way.clip === file));
