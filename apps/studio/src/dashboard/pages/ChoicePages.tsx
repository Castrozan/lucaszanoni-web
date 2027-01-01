import type { Board } from "../board";
import { asksOf } from "../asks";
import { Icon } from "../Icon";
import { REVIEW, to } from "../places";
import { Page } from "./Page";
import { Say } from "./Say";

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
