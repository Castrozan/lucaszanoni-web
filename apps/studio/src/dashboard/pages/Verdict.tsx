import type { Film, Said } from "../board";
import { Icon } from "../Icon";
import { filmAt } from "../useBoard";
import { toFilm } from "../places";
import { Card } from "./Page";

const MARK = { good: "check", bad: "cross", mixed: "question" } as const;
const SAID = { good: "Good", bad: "Bad", mixed: "So-so" } as const;

export const Verdict = ({ said }: { readonly said: Said | undefined }) =>
  said ? (
    <span className="said" data-word={said.word}>
      <Icon name={MARK[said.word]} />
      {SAID[said.word]}
    </span>
  ) : (
    <span className="said">Judge it</span>
  );

export const Films = ({ films }: { readonly films: readonly Film[] }) => (
  <div className="sheet-cards">
    {films.map((film) => (
      <Card
        key={film.title}
        href={toFilm(film)}
        film={film.file && filmAt(film.file)}
        name={film.title}
        mark={<Verdict said={film.verdicts.at(-1)} />}
      />
    ))}
  </div>
);
