import type { Board } from "../board";
import { Icon, STATE } from "../Icon";
import { sessionName } from "../names";
import { toDraft, toFilm, toSource } from "../places";
import { clock } from "../time";
import { Missing } from "./Missing";
import { Page } from "./Page";
import { Say } from "./Say";

export function SessionPage({
  board,
  id,
}: {
  readonly board: Board;
  readonly id: string;
}) {
  const session = board.sessions.find((one) => one.id === id);
  if (!session) return <Missing />;
  const name = sessionName(session);
  const film = board.films.findLast((one) => one.session === session.folder);
  const { picture } = session;
  return (
    <Page
      title={name}
      act={
        <>
          <Say
            label={`Talk to ${name}`}
            given={{ kind: "words", about: `session/${id}`, name, session: id }}
            choices={board.choices}
          />
          {film && (
            <a
              className="sheet-go"
              href={film.review ? toDraft(film.review) : toFilm(film)}
            >
              {film.verdicts.length > 0 ? "Watch" : "Judge"} {film.title}
              <Icon name="next" />
            </a>
          )}
        </>
      }
    >
      {picture &&
        (picture.film ? (
          <video key={picture.url} src={picture.url} controls playsInline />
        ) : (
          <img src={picture.url} alt="" />
        ))}
      <p className="sheet-links">
        <span data-state={session.state}>
          <Icon name={session.state} /> {STATE[session.state]} since{" "}
          {clock(session.since)}
        </span>
        {session.brief && (
          <a href={toSource(session.brief)}>
            Its orders <Icon name="next" />
          </a>
        )}
      </p>
      <p>{session.making}</p>
      {session.words && <blockquote>{session.words}</blockquote>}
    </Page>
  );
}
