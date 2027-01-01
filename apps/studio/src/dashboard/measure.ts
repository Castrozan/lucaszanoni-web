import type { Film, Said } from "./board";
import { minutesBetween } from "./time";

export const LATEST = 10;

export interface Heard extends Said {
  readonly title: string;
}

export interface Made {
  readonly title: string;
  readonly draft: string;
  readonly minutes: number;
  readonly good: number | null;
}

export interface Trend {
  readonly now: number;
  readonly before: number | null;
}

export const unjudgedOf = (films: readonly Film[]) =>
  films.filter(
    (film) => !film.newer && film.verdicts.length === 0 && film.file,
  );

export const judged = (films: readonly Film[]): Heard[] =>
  films
    .filter((film) => !film.newer)
    .flatMap(({ title, verdicts }) => {
      const last = verdicts.at(-1);
      return last ? [{ ...last, title }] : [];
    })
    .sort((a, b) => Date.parse(a.time) - Date.parse(b.time));

export const madeIn = (films: readonly Film[]): Made[] =>
  films
    .filter((film) => !film.newer)
    .flatMap(({ title, brief, draft, verdicts }) => {
      if (!brief || !draft) return [];
      const good = verdicts.find((said) => said.word === "good");
      return [
        {
          title,
          draft,
          minutes: minutesBetween(brief, draft),
          good: good ? minutesBetween(brief, good.time) : null,
        },
      ];
    })
    .sort((a, b) => Date.parse(a.draft) - Date.parse(b.draft));

function median(values: readonly number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = sorted.length >> 1;
  return sorted.length % 2
    ? sorted[middle]!
    : (sorted[middle - 1]! + sorted[middle]!) / 2;
}

const goodShare = (heard: readonly Heard[]) =>
  Math.round(
    (100 * heard.filter((said) => said.word === "good").length) / heard.length,
  );

function trend<T>(
  all: readonly T[],
  measure: (some: readonly T[]) => number,
): Trend | null {
  if (all.length === 0) return null;
  const before = all.slice(-2 * LATEST, -LATEST);
  return {
    now: measure(all.slice(-LATEST)),
    before: before.length === LATEST ? measure(before) : null,
  };
}

export const liking = (heard: readonly Heard[]) => trend(heard, goodShare);

export const speed = (made: readonly Made[]) =>
  trend(made, (some) => Math.round(median(some.map((one) => one.minutes))));

export const nextToJudge = (
  films: readonly Film[],
  after: Film,
): Film | undefined => {
  const at = films.indexOf(after);
  return unjudgedOf([...films.slice(at + 1), ...films.slice(0, at)])[0];
};
