import { FilmPlayer } from "../../FilmPlayer";
import type { Board, Choice, RankedWay, Ranking } from "../board";
import { Icon } from "../Icon";
import { slug, to, toWay } from "../places";
import { filmAt } from "../useBoard";
import { Missing } from "./Missing";
import { Card, Page } from "./Page";
import { Choose, Say } from "./Say";
import { Films } from "./Verdict";

const wayOf = (row: Ranking, way: RankedWay) =>
  ({
    kind: "way",
    about: row.id,
    name: row.name,
    choice: way.name,
  }) as const;

const tagOf = (way: RankedWay, index: number) =>
  way.tried ? (index === 0 ? "First today" : null) : "Not tried";

function Ways({
  row,
  choices,
}: {
  readonly row: Ranking;
  readonly choices: readonly Choice[];
}) {
  return (
    <section>
      <h2>Ways to make it</h2>
      <div className="sheet-cards">
        {row.ways.map((way, index) => (
          <Card
            key={way.name}
            href={toWay(row, way.name)}
            film={way.clip && filmAt(way.clip)}
            name={way.name}
            mark={
              tagOf(way, index) && (
                <span className="sheet-tag">{tagOf(way, index)}</span>
              )
            }
          >
            <Choose
              label="Use this way"
              given={wayOf(row, way)}
              choices={choices}
            />
          </Card>
        ))}
      </div>
    </section>
  );
}

export function TypePage({
  board,
  id,
}: {
  readonly board: Board;
  readonly id: string;
}) {
  const level = board.levels.find((one) => one.id === id);
  const row = board.ranking.find((one) => one.id === id);
  const next = board.ways.find((one) => one.id === id);
  const name = level?.name ?? row?.name;
  if (!name) return <Missing />;
  return (
    <Page
      title={name}
      act={
        <>
          {next && (
            <>
              <h2>Make next</h2>
              <p>{next.next}</p>
              <Choose
                label="Make this next"
                given={{ kind: "next", about: id, name, choice: next.next }}
                choices={board.choices}
              />
            </>
          )}
          <Say
            label="Say what you want"
            given={{ kind: "words", about: id, name }}
            choices={board.choices}
          />
        </>
      }
    >
      {level && (
        <section>
          <p className="sheet-steps" data-level={level.level}>
            {["Tried", "One good", "Two good", "Last three good"].map(
              (step, index) => (
                <span key={step} data-lit={index < level.level || undefined}>
                  {step}
                </span>
              ),
            )}
          </p>
          <h2>Films</h2>
          {level.films.length > 0 ? (
            <Films films={level.films} />
          ) : (
            <p>None yet</p>
          )}
        </section>
      )}
      {row && <Ways row={row} choices={board.choices} />}
    </Page>
  );
}

export function WayPage({
  board,
  id,
  way: key,
}: {
  readonly board: Board;
  readonly id: string;
  readonly way: string;
}) {
  const row = board.ranking.find((one) => one.id === id);
  const way = row?.ways.find((one) => slug(one.name) === key);
  if (!row || !way) return <Missing />;
  const facts = [
    ["Who", way.who],
    ["Cost", way.cost],
    ["Time", way.time],
  ] as const;
  return (
    <Page
      title={way.name}
      up={{ name: row.name, href: to("type", id) }}
      act={
        <>
          <Choose
            label="Use this way"
            given={wayOf(row, way)}
            choices={board.choices}
          />
          <Say
            label="Say something about it"
            given={{ kind: "words", about: `${id}/${key}`, name: way.name }}
            choices={board.choices}
          />
        </>
      }
    >
      {way.clip && (
        <FilmPlayer key={way.clip} src={filmAt(way.clip)} title={way.name} />
      )}
      <dl>
        {facts.map(
          ([label, value]) =>
            value && (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ),
        )}
      </dl>
      {way.steps.length > 0 && (
        <ol>
          {way.steps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
      )}
      <p className="sheet-links">
        {way.url && (
          <a href={way.url}>
            See it on the web <Icon name="next" />
          </a>
        )}
      </p>
    </Page>
  );
}
