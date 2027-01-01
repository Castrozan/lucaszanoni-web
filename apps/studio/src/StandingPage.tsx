import list from "../../../packages/film-assets/standing/standing.json";
import { ASSETS } from "./assets";
import { Page } from "./Page";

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

interface Row {
  readonly title: string;
  readonly line: string;
  readonly note?: string;
  readonly film?: string;
}

const STANDING: Standing = list;
const HEADING = "m-0 mb-6 font-grotesk text-[28px] font-bold tracking-[-0.5px]";

function Rows({
  title,
  rows,
}: {
  readonly title: string;
  readonly rows: readonly Row[];
}) {
  return (
    <section className="mb-16">
      <h2 className={HEADING}>{title}</h2>
      <ul className="m-0 list-none border-t border-border p-0">
        {rows.map((row) => {
          const film = ASSETS.find((asset) => asset.id === row.film);
          return (
            <li
              key={row.title}
              className="grid items-center gap-x-6 gap-y-3 border-b border-border py-4 sm:grid-cols-[160px_1fr_auto]"
            >
              {film ? (
                <a
                  href={film.href}
                  aria-label={`Watch ${film.title}`}
                  className="block w-[160px] focus-visible:outline-2 focus-visible:outline-primary"
                >
                  <img
                    src={film.poster}
                    alt=""
                    loading="lazy"
                    className="block aspect-[8/5] w-full object-cover"
                  />
                </a>
              ) : (
                <span className="max-sm:hidden" />
              )}
              <div>
                <h3 className="m-0 font-grotesk text-[18px] font-bold">
                  {row.title}
                </h3>
                <p className="m-0 mt-1 text-[14px] leading-[1.6] text-muted-foreground">
                  {row.line}
                </p>
                {film && (
                  <a
                    href={film.href}
                    className="mt-1 inline-block text-[14px] text-foreground hover:text-primary"
                  >
                    {film.title}
                  </a>
                )}
              </div>
              {row.note && (
                <span className="font-mono text-[13px] text-muted-foreground">
                  {row.note}
                </span>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function StandingPage() {
  return (
    <Page
      here="Where it stands"
      title="Where video creation stands"
      intro={`${STANDING.intro} Updated ${STANDING.updated}.`}
    >
      <Rows
        title="What works"
        rows={STANDING.works.map(({ kind, how, cost, film }) => ({
          title: kind,
          line: how,
          note: cost,
          film,
        }))}
      />
      <Rows
        title="What does not work yet"
        rows={STANDING.fails.map(({ what, why, film }) => ({
          title: what,
          line: why,
          film,
        }))}
      />
      <section className="max-w-[760px]">
        <h2 className={HEADING}>What I learned</h2>
        <ol className="m-0 pl-5 text-[15px] leading-[1.9]">
          {STANDING.lessons.map((lesson) => (
            <li key={lesson}>{lesson}</li>
          ))}
        </ol>
        <p className="m-0 mt-6 text-[15px] leading-[1.7] text-muted-foreground">
          {STANDING.next}
        </p>
      </section>
    </Page>
  );
}
