import type { CSSProperties } from "react";
import type { Film } from "./board";
import { day, lasting, minutesBetween } from "./time";
import { proofOf } from "./useBoard";

const LEAST = 10;
const MOST = 10_080;
const TICKS = [
  [10, "10 min"],
  [60, "1 h"],
  [360, "6 h"],
  [1440, "1 day"],
  [10_080, "1 week"],
] as const;
const SHOWN = 10;
const GROUP = 5;

interface Timed {
  readonly film: Film;
  readonly draft: number | null;
  readonly good: number | null;
  readonly goodFrom: string | null;
}

function timed(film: Film): Timed {
  const good = film.verdicts.find((one) => one.word === "good");
  return {
    film,
    draft:
      film.brief && film.draft ? minutesBetween(film.brief, film.draft) : null,
    good: film.brief && good ? minutesBetween(film.brief, good.time) : null,
    goodFrom: good?.from ?? null,
  };
}

const at = (minutes: number) => {
  const inside = Math.min(MOST, Math.max(LEAST, minutes));
  return `${(Math.log(inside / LEAST) / Math.log(MOST / LEAST)) * 100}%`;
};

function middle(values: readonly number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const half = Math.floor(sorted.length / 2);
  return sorted.length % 2
    ? sorted[half]!
    : (sorted[half - 1]! + sorted[half]!) / 2;
}

function Trend({
  minutes,
  until,
}: {
  readonly minutes: readonly number[];
  readonly until: string;
}) {
  if (minutes.length < GROUP * 2)
    return <p>Too few films are measured to say how fast {until} comes.</p>;
  const now = middle(minutes.slice(0, GROUP));
  const before = middle(minutes.slice(GROUP, GROUP * 2));
  return (
    <p className="speed-trend">
      <b>{lasting(now)}</b> from brief to {until}, in the middle of the last{" "}
      {GROUP} films that have one. The {GROUP} before took {lasting(before)}:{" "}
      {now < before ? "faster" : now > before ? "slower" : "the same"}.
    </p>
  );
}

const known = (minutes: readonly (number | null)[]) =>
  minutes.filter((one) => one !== null);

function Row({ film, draft, good, goodFrom }: Timed) {
  const first = Math.min(draft ?? Infinity, good ?? Infinity);
  const last = Math.max(draft ?? 0, good ?? 0);
  return (
    <tr title={film.unknown ?? undefined}>
      <th scope="row">
        {film.title}
        <small>{film.brief ? day(film.brief) : "date not known"}</small>
      </th>
      <td className="speed-track">
        {last > 0 && (
          <span
            className="speed-line"
            style={{ "--from": at(first), "--to": at(last) } as CSSProperties}
          />
        )}
        {draft !== null && <i style={{ left: at(draft) }} data-mark="draft" />}
        {good !== null && <i style={{ left: at(good) }} data-mark="good" />}
      </td>
      <td>
        {draft !== null && film.draftFrom ? (
          <a href={proofOf(film.draftFrom)} target="_blank">
            {lasting(draft)}
          </a>
        ) : (
          "not known"
        )}
      </td>
      <td>
        {good !== null && goodFrom ? (
          <a href={proofOf(goodFrom)} target="_blank">
            {lasting(good)}
          </a>
        ) : film.verdicts.some((one) => one.word === "good") ? (
          "not known"
        ) : (
          "not yet"
        )}
      </td>
    </tr>
  );
}

function Rows({ films }: { readonly films: readonly Timed[] }) {
  return (
    <table className="speed">
      <thead>
        <tr>
          <th scope="col">Film, newest first</th>
          <th scope="col" className="speed-track">
            {TICKS.map(([minutes, name]) => (
              <span key={name} style={{ left: at(minutes) }}>
                {name}
              </span>
            ))}
          </th>
          <th scope="col" data-key="draft">
            First draft
          </th>
          <th scope="col" data-key="good">
            Your “good”
          </th>
        </tr>
      </thead>
      <tbody>
        {films.map((one) => (
          <Row key={one.film.title} {...one} />
        ))}
      </tbody>
    </table>
  );
}

export function Speed({ films }: { readonly films: readonly Film[] }) {
  const all = films
    .map(timed)
    .sort(
      (a, b) =>
        Date.parse(b.film.brief ?? "2000-01-01") -
        Date.parse(a.film.brief ?? "2000-01-01"),
    );
  return (
    <section className="board-speed">
      <h2>How fast we are</h2>
      <Trend minutes={known(all.map((one) => one.draft))} until="first draft" />
      <Trend minutes={known(all.map((one) => one.good))} until="your “good”" />
      <p>Time on the clock since the brief, nights and waiting included.</p>
      <Rows films={all.slice(0, SHOWN)} />
      {all.length > SHOWN && (
        <details>
          <summary>The {all.length - SHOWN} films before</summary>
          <Rows films={all.slice(SHOWN)} />
        </details>
      )}
    </section>
  );
}
