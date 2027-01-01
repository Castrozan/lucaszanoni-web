import { Badge } from "@platform/design-system";
import list from "../../../../packages/film-assets/standing/standing.json";
import { ASSETS } from "../assets";
import { References } from "../references/People";
import "../library/library.css";
import "./learning.css";

interface Standing {
  readonly updated: string;
  readonly intro: string;
  readonly works: readonly {
    readonly kind: string;
    readonly how: string;
    readonly cost: string;
    readonly film?: string;
  }[];
  readonly fails: readonly {
    readonly what: string;
    readonly why: string;
    readonly film?: string;
  }[];
  readonly lessons: readonly string[];
  readonly next: string;
}

const STANDING: Standing = list;

function Row({
  title,
  line,
  cost,
  film: id,
}: {
  readonly title: string;
  readonly line: string;
  readonly cost?: string;
  readonly film?: string;
}) {
  const film = ASSETS.find((asset) => asset.id === id);
  return (
    <li className="standing-row" data-film={film ? "" : undefined}>
      {film && (
        <a href={film.href} aria-label={`Watch ${film.title}`}>
          <img src={film.cover} alt="" loading="lazy" />
        </a>
      )}
      <div>
        <h3>{title}</h3>
        <p>{line}</p>
        {film && (
          <p>
            <a href={film.href}>{film.title}</a>
          </p>
        )}
      </div>
      {cost && <Badge variant="outline">{cost}</Badge>}
    </li>
  );
}

export function LearningPage() {
  return (
    <main className="learning">
      <div className="learning-intro">
        <h1>Where video making stands</h1>
        <p>
          {STANDING.intro} {STANDING.next}
        </p>
        <p className="learning-date">Written {STANDING.updated}.</p>
      </div>
      <div className="learning-halves">
        <section>
          <h2>What works</h2>
          <ul>
            {STANDING.works.map(({ kind, how, cost, film }) => (
              <Row key={kind} title={kind} line={how} cost={cost} film={film} />
            ))}
          </ul>
        </section>
        <div>
          <section>
            <h2>What does not work yet</h2>
            <ul>
              {STANDING.fails.map(({ what, why, film }) => (
                <Row key={what} title={what} line={why} film={film} />
              ))}
            </ul>
          </section>
          <section>
            <h2>What I learned</h2>
            <ul className="lessons">
              {STANDING.lessons.map((lesson) => (
                <li key={lesson}>{lesson}</li>
              ))}
            </ul>
          </section>
        </div>
      </div>
      <References />
    </main>
  );
}
