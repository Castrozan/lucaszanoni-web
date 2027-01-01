import type { Board } from "./board";
import { clock } from "./time";

const REVIEW = `${import.meta.env.BASE_URL}review`;
const FIRST = 5;

const madeAt = (made: string) => clock(made.replace(/(\d\d)(\d\d)$/, "$1:$2"));

export function Needs({ board }: { readonly board: Board }) {
  const asked = board.focus?.needs_lucas ?? [];
  const questions = board.sessions.filter(
    (session) => session.state === "you" && session.words.includes("?"),
  );
  const { waiting } = board;
  const nothing = asked.length + questions.length + waiting.length === 0;
  return (
    <section className="board-needs">
      <h2>Needs you</h2>
      {nothing && <p>Nothing. Everything goes on without you.</p>}
      <ul className="needs-asked">
        {asked.map((one) => (
          <li key={one}>{one}</li>
        ))}
        {questions.map((session) => (
          <li key={session.id}>
            {session.words}
            <small>{session.folder} asks</small>
          </li>
        ))}
      </ul>
      {waiting.length > 0 && (
        <>
          <h3>
            {waiting.length === 1
              ? "1 draft waits for your verdict"
              : `${waiting.length} drafts wait for your verdict`}
          </h3>
          <ul className="needs-drafts">
            {waiting.slice(0, FIRST).map((draft) => (
              <li key={draft.id}>
                <a href={`${REVIEW}?draft=${draft.id}`}>{draft.title}</a>
                <span>{madeAt(draft.made)}</span>
              </li>
            ))}
          </ul>
          {waiting.length > FIRST && (
            <a href={REVIEW}>And {waiting.length - FIRST} more</a>
          )}
        </>
      )}
    </section>
  );
}
