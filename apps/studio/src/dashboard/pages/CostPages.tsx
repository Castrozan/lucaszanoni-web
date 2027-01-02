import { to } from "../places";
import { brief, lasting } from "../time";
import { type FilmCost, useMeter, wasted } from "../useMeter";
import { Page } from "./Page";

const SHOWN = 18;
const PARTS = [
  ["thinking", "Thinking"],
  ["commands", "Commands"],
  ["waiting", "Waiting"],
  ["summaries", "Summaries"],
] as const;

function Key() {
  return (
    <ul className="cost-key">
      {PARTS.map(([part, name]) => (
        <li key={part}>
          <i data-part={part} />
          {name}
        </li>
      ))}
    </ul>
  );
}

function FilmBar({
  film,
  longest,
}: {
  readonly film: FilmCost;
  readonly longest: number;
}) {
  return (
    <li data-word={film.verdict ?? undefined}>
      <b>{film.title}</b>
      <span className="cost-bar">
        {PARTS.map(([part]) => (
          <i
            key={part}
            data-part={part}
            style={{ width: `${(100 * (film.minutes[part] ?? 0)) / longest}%` }}
          />
        ))}
      </span>
      <span>{brief(film.work)}</span>
      <span data-lost>
        {Math.round((100 * film.lost) / Math.max(film.work, 1))}%
      </span>
    </li>
  );
}

export function CostPage() {
  const { answer, failed } = useMeter("bill", 120_000);
  const films = answer?.films.slice(-SHOWN).reverse() ?? [];
  const share = answer && wasted(answer.films);
  const longest = Math.max(...films.map((one) => one.work), 1);
  return (
    <Page
      title={share ? `${share.now}% wasted, ${share.before}% before` : "Cost"}
      act={
        <a className="sheet-go" href={to("running")}>
          Running now
        </a>
      }
    >
      {failed && <p role="alert">The meter does not answer</p>}
      <section>
        <Key />
        <ul className="cost-films">
          {films.map((film) => (
            <FilmBar key={film.title} film={film} longest={longest} />
          ))}
        </ul>
      </section>
    </Page>
  );
}

export function RunningPage() {
  const { answer, failed } = useMeter("running", 15_000);
  const rows = (answer ?? []).filter(
    ({ kind }) => !/^(waiting|serving|closing|Monitor)/.test(kind),
  );
  return (
    <Page
      title={answer ? `${rows.length} running` : "Running"}
      up={{ name: "Cost", href: to("cost") }}
      act={
        <a className="sheet-go" href={to("cost")}>
          Cost
        </a>
      }
    >
      {failed && <p role="alert">The meter does not answer</p>}
      <ul className="sheet-rows cost-running">
        {rows.map((one) => (
          <li
            key={`${one.session} ${one.since}`}
            data-warn={one.warn || undefined}
          >
            <a className="sheet-row" href={to("session", one.session)}>
              <b>{/^other/.test(one.kind) ? one.what : one.kind}</b>
              <span>{one.whose.split("/").at(-1)}</span>
              <span>{one.where}</span>
              <span>
                {lasting(one.minutes)}
                {one.warn &&
                  one.usual !== null &&
                  `, at most ${lasting(one.usual)}`}
              </span>
            </a>
          </li>
        ))}
      </ul>
    </Page>
  );
}
