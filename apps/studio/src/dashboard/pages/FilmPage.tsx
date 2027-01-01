import { ASSETS } from "../../assets";
import { FilmPlayer } from "../../FilmPlayer";
import { Judge } from "../../review/Judge";
import { cameFrom } from "../../router";
import type { Board, Film } from "../board";
import { Icon } from "../Icon";
import { madeIn, nextToJudge } from "../measure";
import { filmKey, to, toDraft, toFilm, toWords } from "../places";
import { lasting } from "../time";
import { filmAt } from "../useBoard";
import { Missing } from "./Missing";
import { Page } from "./Page";
import { Verdict } from "./Verdict";

function wordsOn(board: Board, film: Film) {
  const said = film.verdicts.at(-1);
  if (said && !board.waiting.some((one) => one.title === film.title))
    return { verdict: said.word, note: said.words };
  const wrote = board.choices.findLast(
    (one) =>
      one.kind === "words" &&
      one.name === film.title &&
      one.about.startsWith("film/") &&
      (!said || one.time > said.time),
  );
  return wrote ? { verdict: null, note: wrote.words } : null;
}

export function FilmPage({
  board,
  id,
}: {
  readonly board: Board;
  readonly id: string;
}) {
  const film = board.films.find((one) => filmKey(one) === id);
  if (!film) return <Missing />;
  const said = film.verdicts.at(-1);
  const level = board.levels.find((one) => one.id === film.type);
  const made = madeIn([film])[0];
  const newer = board.films.find((one) => one.title === film.newer);
  const older = board.films.filter((one) => one.newer === film.title);
  const next = nextToJudge(board.films, film);
  const from = cameFrom()?.name;
  return (
    <Page
      title={film.title}
      {...(level && { up: { name: level.name, href: to("type", level.id) } })}
      act={
        <>
          {newer ? (
            <>
              <h2>Older version</h2>
              <a className="sheet-go" href={toFilm(newer)}>
                See the newest <Icon name="next" />
              </a>
            </>
          ) : (
            <Judge
              key={film.title}
              title={film.title}
              version={null}
              given={wordsOn(board, film)}
            />
          )}
          {next && (
            <a className="sheet-go" href={toFilm(next)} data-step>
              Next film <Icon name="next" />
            </a>
          )}
          {older.length > 0 && (
            <section>
              <h2>Older versions</h2>
              <ul className="sheet-rows">
                {older.map((one) => (
                  <li key={one.title}>
                    <a className="sheet-row" href={toFilm(one)}>
                      <b>{one.title}</b>
                      <Verdict said={one.verdicts.at(-1)} />
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      }
    >
      {film.file ? (
        <FilmPlayer
          key={film.file}
          src={filmAt(film.file)}
          title={film.title}
          poster={ASSETS.find((one) => one.id === film.id)?.cover}
        />
      ) : (
        <p>The film was not kept.</p>
      )}
      {newer && said?.words && <blockquote>{said.words}</blockquote>}
      <p className="sheet-links">
        {made && <span>Draft in {lasting(made.minutes)}</span>}
        {level && from && from !== level.name && (
          <a href={to("type", level.id)}>{level.name}</a>
        )}
        {film.review && <a href={toDraft(film.review)}>Beside its clip</a>}
        {said && (
          <a href={toWords(said.from)}>
            Where you said it <Icon name="next" />
          </a>
        )}
      </p>
    </Page>
  );
}
