import type { Board } from "../board";
import { asksOf } from "../asks";
import { Icon } from "../Icon";
import { isFocus, typeName } from "../names";
import { REVIEW, to } from "../places";
import { Page } from "./Page";
import { Choose, Say } from "./Say";

export function NextPage({ board }: { readonly board: Board }) {
  const now = board.sessions.find((one) => isFocus(one, board.focus?.focus));
  return (
    <Page
      title="What we make next"
      act={
        <Say
          label="Or say your own idea"
          given={{ kind: "words", about: "next", name: "What we make next" }}
          choices={board.choices}
        />
      }
    >
      {board.focus && (
        <section>
          <h2>Now</h2>
          {now ? (
            <a className="sheet-row" href={to("session", now.id)}>
              <b>{board.focus.focus}</b>
              <Icon name="next" />
            </a>
          ) : (
            <p>{board.focus.focus}</p>
          )}
        </section>
      )}
      <section>
        <h2>Next</h2>
        <p>We get your pick at once. Pick another to change it.</p>
        <ul className="sheet-rows">
          {board.ways.map((way) => (
            <li key={way.id}>
              <a className="sheet-row" href={to("type", way.id)}>
                <b>{typeName(way.id, way.name)}</b>
                <span>{way.next}</span>
              </a>
              <Choose
                label="Make this next"
                given={{
                  kind: "next",
                  about: way.id,
                  name: way.name,
                  choice: way.next,
                }}
                choices={board.choices}
              />
            </li>
          ))}
        </ul>
      </section>
    </Page>
  );
}

export function AnswerPage({ board }: { readonly board: Board }) {
  const asks = asksOf(board);
  return (
    <Page
      title="Needs your answer"
      act={
        <>
          <a className="sheet-go" href={to("next")}>
            Pick what is next <Icon name="next" />
          </a>
          <a className="sheet-go" href={REVIEW}>
            Judge in Review <Icon name="next" />
          </a>
        </>
      }
    >
      {asks.length === 0 && <p>Nothing. All answered.</p>}
      {asks.map(({ words, session }, index) => (
        <Say
          key={words}
          label={words}
          given={{
            kind: "answer",
            about: session ? `session/${session}` : "focus",
            name: words,
            session,
          }}
          choices={board.choices}
          spoken={index === 0}
        />
      ))}
    </Page>
  );
}
