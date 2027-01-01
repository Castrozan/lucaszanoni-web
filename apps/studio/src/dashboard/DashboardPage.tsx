import { BestOnes } from "./BestOnes";
import type { Focus } from "./board";
import { Doing } from "./Doing";
import { Levels } from "./Levels";
import { Needs } from "./Needs";
import { Now } from "./Now";
import { Options } from "./Options";
import { Speed } from "./Speed";
import { clock, day } from "./time";
import { sourceAt, useBoard, useNow } from "./useBoard";
import "./dashboard.css";

function MainFocus({ focus }: { readonly focus: Focus }) {
  return (
    <section className="board-focus">
      <p>
        <a href={sourceAt("sessions/dashboard/focus.json")} target="_blank">
          Main focus, {day(focus.updated)}, {clock(focus.updated)}
        </a>
      </p>
      <h1>{focus.focus}</h1>
      <p>
        <b>Why:</b> {focus.why}
      </p>
      <p>
        <b>Next:</b> {focus.next}
      </p>
    </section>
  );
}

export function DashboardPage() {
  const { board, live } = useBoard();
  const now = useNow();
  if (!board)
    return (
      <main className="board">
        <p className="board-notice" role="status">
          {live
            ? "Reading the library"
            : "The local website does not answer. This page tries again by itself."}
        </p>
      </main>
    );
  return (
    <main className="board">
      {!live && (
        <p className="board-notice" role="status">
          Not live: the local website does not answer. These are the last facts
          it gave.
        </p>
      )}
      {board.broken.map((one) => (
        <p key={one} className="board-notice" role="alert">
          Not readable now. {one}
        </p>
      ))}
      {board.focus && <MainFocus focus={board.focus} />}
      <div className="board-top">
        <Now sessions={board.sessions} now={now} />
        <Needs board={board} />
        {board.levels.length > 0 && <Levels levels={board.levels} />}
      </div>
      <Options board={board} />
      {board.films.length > 0 && <Speed films={board.films} />}
      <BestOnes best={board.best} />
      <Doing board={board} />
    </main>
  );
}
