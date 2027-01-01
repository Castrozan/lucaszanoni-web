import type { Film, Level } from "./board";
import { day } from "./time";
import { proofOf } from "./useBoard";

const NAME = ["Not tried", "Tried", "Done once", "Done again", "Reliable"];
const FRAMES = [1, 2, 3, 4];
const WORD = { good: "Good", bad: "Bad", mixed: "So-so" } as const;

function Judged({ film }: { readonly film: Film }) {
  const last = film.verdicts.at(-1);
  return (
    <li>
      <b>{film.title}</b>{" "}
      {last ? (
        <a href={proofOf(last.from)} target="_blank" data-word={last.word}>
          {WORD[last.word]}, {day(last.time)}
          {last.words && `: “${last.words}”`}
        </a>
      ) : (
        <span>No verdict yet</span>
      )}
    </li>
  );
}

export function Levels({ levels }: { readonly levels: readonly Level[] }) {
  return (
    <section className="board-levels">
      <h2>Our level, by type of film</h2>
      <p>
        Only your last word on each film counts: 1 tried, 2 one good film, 3 two
        or more, 4 when your last three were all good.
      </p>
      <ul>
        {levels.map(({ id, name, level, films }) => (
          <li key={id}>
            <details name="level">
              <summary>
                <span className="level-name">{name}</span>
                <span className="level-word">{NAME[level]}</span>
                <span
                  className="level-frames"
                  role="img"
                  aria-label={`Level ${level} of 4`}
                >
                  {FRAMES.map((frame) => (
                    <i key={frame} data-lit={frame <= level || undefined} />
                  ))}
                </span>
                <b>{level}</b>
              </summary>
              <ul>
                {films.map((film) => (
                  <Judged key={film.title} film={film} />
                ))}
              </ul>
            </details>
          </li>
        ))}
      </ul>
    </section>
  );
}
