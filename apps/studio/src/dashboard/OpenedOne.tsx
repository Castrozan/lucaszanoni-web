import { useEffect, useRef, type ReactNode } from "react";
import { ASSETS } from "../assets";
import { FilmPlayer } from "../FilmPlayer";
import type { BestWay, Board, Film, Said } from "./board";
import { Icon, STATE } from "./Icon";
import { judged, LATEST, madeIn } from "./measure";
import { bestModels } from "./models";
import { asksOf } from "./NeedsYou";
import { sessionName } from "./names";
import type { Opened } from "./opened";
import { clock, day, lasting } from "./time";
import { filmAt, proofOf, sourceAt } from "./useBoard";
import { Newest } from "./Work";

const COUNT = new Intl.NumberFormat("en-GB");
const OTHER_WAYS = 3;
const MARK = { good: "check", bad: "cross", mixed: "question" } as const;
const SAID = { good: "Good", bad: "Bad", mixed: "So-so" } as const;

interface Shown {
  readonly title: string;
  readonly body: ReactNode;
}

function Verdict({ said }: { readonly said: Said | undefined }) {
  if (!said) return <span>Not judged</span>;
  return (
    <a
      className="said"
      data-word={said.word}
      href={proofOf(said.from)}
      target="_blank"
    >
      <Icon name={MARK[said.word]} />
      {SAID[said.word]}
    </a>
  );
}

function session(board: Board, id: string): Shown | null {
  const one = board.sessions.find((some) => some.id === id);
  if (!one) return null;
  return {
    title: sessionName(one),
    body: (
      <>
        {one.picture && (
          <div className="opened-picture">
            <Newest session={one} />
          </div>
        )}
        <p>{one.making}</p>
        <p>
          {STATE[one.state]} since {clock(one.since)}, open since{" "}
          {clock(one.started)}
          {one.brief && (
            <>
              {". "}
              <a href={sourceAt(one.brief)} target="_blank">
                Brief
              </a>
            </>
          )}
        </p>
      </>
    ),
  };
}

const firstSentence = (text: string | null | undefined) =>
  text?.replaceAll("`", "").match(/^.*?[.!?](?=\s|$)/)?.[0] ?? text;

const WayLink = ({ way }: { readonly way: BestWay }) => (
  <a href={way.proof ?? sourceAt(way.file)} target="_blank" rel="noreferrer">
    {way.way}
  </a>
);

function FilmRow({ film }: { readonly film: Film }) {
  return (
    <tr>
      <td>
        {film.file ? (
          <a href={filmAt(film.file)} target="_blank">
            {film.title}
          </a>
        ) : (
          film.title
        )}
      </td>
      <td>
        <Verdict said={film.verdicts.at(-1)} />
      </td>
    </tr>
  );
}

function type(board: Board, id: string): Shown | null {
  const level = board.levels.find((one) => one.id === id);
  if (!level) return null;
  const way = board.ways.find((one) => one.id === id);
  const best = board.ranking.find((one) => one.id === id);
  return {
    title: level.name,
    body: (
      <>
        <table>
          <tbody>
            {level.films.map((film) => (
              <FilmRow key={film.title} film={film} />
            ))}
          </tbody>
        </table>
        {best && (
          <p>
            <b>Best way today:</b> <WayLink way={best} />
          </p>
        )}
        {best && best.waiting.length > 0 && (
          <>
            <p>
              <b>Other ways:</b>
            </p>
            <ul>
              {best.waiting.slice(0, OTHER_WAYS).map((one) => (
                <li key={one}>{one}</li>
              ))}
            </ul>
          </>
        )}
        {way && (
          <p>
            <b>Next:</b> {way.next}
          </p>
        )}
        <p>
          Bars: 1 tried, 2 one good film, 3 two or more, 4 the last three all
          good.
        </p>
      </>
    ),
  };
}

function film(board: Board, id: string): Shown | null {
  const best = board.best.find((one) => one.id === id);
  if (!best) return null;
  const asset = ASSETS.find((one) => one.id === id);
  const title = asset?.title ?? id;
  return {
    title,
    body: (
      <>
        <FilmPlayer
          src={filmAt(best.file)}
          title={title}
          poster={asset?.cover}
          autoPlay
        />
        {best.said?.words && (
          <p>
            <a href={proofOf(best.said.from)} target="_blank">
              “{best.said.words}”
            </a>
          </p>
        )}
      </>
    ),
  };
}

function focus({ focus: main }: Board): Shown | null {
  return (
    main && {
      title: "Focus",
      body: (
        <>
          <p>{main.focus}</p>
          <p>
            <b>Next:</b> {main.next}
          </p>
        </>
      ),
    }
  );
}

const asked = (board: Board): Shown => ({
  title: "Needs your answer",
  body: (
    <ul>
      {asksOf(board).map((one) => (
        <li key={one}>{one}</li>
      ))}
    </ul>
  ),
});

const liked = (board: Board): Shown => ({
  title: "Your verdicts",
  body: (
    <>
      <p>
        Your last word on each film: the {LATEST} newest, against the {LATEST}{" "}
        before.
      </p>
      <table>
        <tbody>
          {judged(board.films)
            .slice(-LATEST)
            .reverse()
            .map((said) => {
              const lesson = board.lessons.find(
                (one) => one.title === said.title,
              );
              return (
                <tr key={`${said.title} ${said.time}`}>
                  <td>{said.title}</td>
                  <td>
                    <Verdict said={said} />
                  </td>
                  <td>{firstSentence(lesson?.taught)}</td>
                </tr>
              );
            })}
        </tbody>
      </table>
    </>
  ),
});

const speed = (board: Board): Shown => ({
  title: "From brief to first draft",
  body: (
    <>
      <p>
        The middle of the last {LATEST} films, against the {LATEST} before.
      </p>
      <table>
        <thead>
          <tr>
            <th>Film</th>
            <th>Draft</th>
            <th>Your good</th>
          </tr>
        </thead>
        <tbody>
          {madeIn(board.films)
            .reverse()
            .map((one) => (
              <tr key={one.title}>
                <td>{one.title}</td>
                <td>{lasting(one.minutes)}</td>
                <td>{one.good === null ? "Not yet" : lasting(one.good)}</td>
              </tr>
            ))}
        </tbody>
      </table>
    </>
  ),
});

const models = (board: Board): Shown => ({
  title: "Best model for each job",
  body: (
    <table>
      <tbody>
        {bestModels(board.models).map((one) => (
          <tr key={one.job}>
            <td>{one.job}</td>
            <td>
              <a
                href={one.proof?.[0]?.url ?? sourceAt(one.file)}
                target="_blank"
                rel="noreferrer"
              >
                {one.name}
              </a>
            </td>
            <td>{one.have ? <b>Have it</b> : "No"}</td>
          </tr>
        ))}
        {board.ranking
          .filter((one) => one.kind !== "film")
          .map((one) => (
            <tr key={one.id}>
              <td>{one.name}</td>
              <td>
                <WayLink way={one} />
              </td>
              <td />
            </tr>
          ))}
      </tbody>
    </table>
  ),
});

function credits({ credits: money, subscriptions }: Board): Shown | null {
  return (
    money && {
      title: "ElevenLabs credits",
      body: (
        <>
          <p>
            <a
              href={sourceAt("sessions/dashboard/credits.json")}
              target="_blank"
            >
              {COUNT.format(money.left)} left
            </a>
            . {COUNT.format(money.limit)} more on {day(money.renews)}.
          </p>
          <table>
            <tbody>
              {subscriptions
                .filter((one) => one.advice !== "Skip")
                .map((one) => (
                  <tr key={one.name}>
                    <td>{one.name}</td>
                    <td>{one.have ? <b>You pay it</b> : one.advice}</td>
                    <td>{one.month_usd !== null && `$${one.month_usd}`}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </>
      ),
    }
  );
}

function shownFor(board: Board, what: Opened): Shown | null {
  switch (what.kind) {
    case "session":
      return session(board, what.id);
    case "type":
      return type(board, what.id);
    case "film":
      return film(board, what.id);
    case "focus":
      return focus(board);
    case "asked":
      return asked(board);
    case "liked":
      return liked(board);
    case "speed":
      return speed(board);
    case "models":
      return models(board);
    case "credits":
      return credits(board);
  }
}

export function OpenedOne({
  board,
  what,
  close,
}: {
  readonly board: Board;
  readonly what: Opened;
  readonly close: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const shown = shownFor(board, what);
  useEffect(() => {
    if (shown) dialog.current?.showModal();
    else close();
  }, [!shown]);
  if (!shown) return null;
  return (
    <dialog
      ref={dialog}
      className="opened"
      aria-label={shown.title}
      onClose={close}
      onClick={(event) => {
        if (event.target === dialog.current) close();
      }}
    >
      <div>
        <header>
          <h2>{shown.title}</h2>
          <button type="button" aria-label="Close" onClick={close}>
            <Icon name="cross" />
          </button>
        </header>
        {shown.body}
      </div>
    </dialog>
  );
}
