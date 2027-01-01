import { ASSETS } from "../../assets";
import { FilmPlayer } from "../../FilmPlayer";
import { Judge } from "../../review/Judge";
import type { Board } from "../board";
import { judge } from "../choose";
import { Icon } from "../Icon";
import { madeIn } from "../measure";
import { filmKey, to, toDraft, toWords } from "../places";
import { lasting } from "../time";
import { filmAt } from "../useBoard";
import { Missing } from "./Missing";
import { Page } from "./Page";
import { Say } from "./Say";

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
  return (
    <Page
      title={film.title}
      {...(level && { up: { name: level.name, href: to("type", level.id) } })}
      act={
        <>
          {film.review ? (
            <a className="sheet-go" href={toDraft(film.review)}>
              Judge it in Review <Icon name="next" />
            </a>
          ) : (
            <>
              <h2>Your verdict</h2>
              <Judge
                given={said ? { verdict: said.word, note: said.words } : null}
                record={(word, words) => judge(film.title, word, words)}
              />
            </>
          )}
          <Say
            label="Say what comes next"
            given={{ kind: "words", about: `film/${id}`, name: film.title }}
            choices={board.choices}
            spoken={film.review !== null}
          />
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
      {said?.words && <blockquote>{said.words}</blockquote>}
      <p className="sheet-links">
        {made && <span>Draft in {lasting(made.minutes)}</span>}
        {said && (
          <a href={toWords(said.from)}>
            Where you said it <Icon name="next" />
          </a>
        )}
      </p>
    </Page>
  );
}
