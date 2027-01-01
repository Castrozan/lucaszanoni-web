import { useState } from "react";
import type { Board, Credits, Film, Said } from "./board";
import { clock, day } from "./time";
import { proofOf, sourceAt } from "./useBoard";

const MARK = { good: "✓", bad: "✕", mixed: "~" } as const;
const NAME = { good: "good", bad: "bad", mixed: "so-so" } as const;
const COUNT = new Intl.NumberFormat("en-GB");

interface Heard extends Said {
  readonly title: string;
}

function daysOf(films: readonly Film[]): [string, Heard[]][] {
  const days = new Map<string, Heard[]>();
  films
    .flatMap((film) =>
      film.verdicts.map((one) => ({ ...one, title: film.title })),
    )
    .sort((a, b) => Date.parse(a.time) - Date.parse(b.time))
    .forEach((one) => {
      const name = day(one.time);
      days.set(name, [...(days.get(name) ?? []), one]);
    });
  return [...days];
}

const sentence = ({ title, time, word, words }: Heard) =>
  `${title}, ${clock(time)}: ${words ? `“${words}”` : `you pressed ${NAME[word]}`}`;

function Verdicts({ films }: { readonly films: readonly Film[] }) {
  const days = daysOf(films);
  const latest = days.at(-1)?.[1].at(-1);
  const [looked, setLooked] = useState<Heard | null>(null);
  const shown = looked ?? latest;
  return (
    <section>
      <h2>Your verdicts</h2>
      <p className="verdict-said">{shown ? sentence(shown) : "None yet."}</p>
      <ul className="verdict-days">
        {days.map(([name, heard]) => (
          <li key={name}>
            <span>{name}</span>
            <span>
              {heard.map((one) => (
                <a
                  key={`${one.title} ${one.time}`}
                  href={proofOf(one.from)}
                  target="_blank"
                  data-word={one.word}
                  aria-label={sentence(one)}
                  onPointerEnter={() => setLooked(one)}
                  onPointerLeave={() => setLooked(null)}
                  onFocus={() => setLooked(one)}
                  onBlur={() => setLooked(null)}
                >
                  {MARK[one.word]}
                </a>
              ))}
            </span>
            <span>
              {heard.filter((one) => one.word === "good").length} good of{" "}
              {heard.length}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Lessons({ board }: { readonly board: Board }) {
  return (
    <section>
      <h2>What failed lately</h2>
      {board.lessons.length === 0 && <p>Nothing.</p>}
      <ul className="lessons-lately">
        {board.lessons.map(({ title, said, taught }) => (
          <li key={title}>
            <h3>{title}</h3>
            <p>
              <a href={proofOf(said.from)} target="_blank">
                {said.words
                  ? `“${said.words}”`
                  : `You pressed ${NAME[said.word]}`}
                , {day(said.time)}
              </a>
            </p>
            <p>
              {taught ? (
                <>
                  <b>Taught:</b> {taught.replace(/`/g, "")}
                </>
              ) : (
                "No lesson is written yet."
              )}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Money({ credits }: { readonly credits: Credits | null }) {
  if (!credits) return null;
  return (
    <section>
      <h2>Credits left</h2>
      <p className="credits-left">{COUNT.format(credits.left)}</p>
      <meter
        min={0}
        max={credits.limit}
        value={credits.left}
        aria-label="ElevenLabs credits left"
      />
      <p>
        ElevenLabs, of {COUNT.format(credits.limit)} a month.{" "}
        {COUNT.format(credits.limit)} more come on {day(credits.renews)}.{" "}
        {credits.rollover}{" "}
        <a href={credits.source} target="_blank" rel="noreferrer">
          ElevenLabs says so
        </a>
      </p>
      <p>
        <a href={sourceAt("sessions/dashboard/credits.json")} target="_blank">
          Read from the account on {day(credits.measured)},{" "}
          {clock(credits.measured)}
        </a>
      </p>
    </section>
  );
}

export function Doing({ board }: { readonly board: Board }) {
  return (
    <div className="board-doing">
      <Verdicts films={board.films} />
      <Lessons board={board} />
      <Money credits={board.credits} />
    </div>
  );
}
