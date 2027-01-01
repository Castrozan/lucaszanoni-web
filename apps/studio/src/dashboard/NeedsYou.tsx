import { isWaiting, newest, useDrafts } from "../review/drafts";
import type { Board } from "./board";
import { Icon } from "./Icon";
import type { Open } from "./opened";

const REVIEW = `${import.meta.env.BASE_URL}review`;
const SHOWN = 6;

export const asksOf = ({ focus, sessions }: Board) => [
  ...(focus?.needs_lucas ?? []),
  ...sessions
    .filter(
      ({ state, words }) =>
        (state === "you" && words) ||
        (state === "stopped" && words.endsWith("?")),
    )
    .map(({ words }) => words),
];

export function NeedsYou({
  board,
  open,
}: {
  readonly board: Board;
  readonly open: Open;
}) {
  const { drafts } = useDrafts();
  const asks = asksOf(board);
  const waiting = (drafts ?? []).filter(isWaiting);
  const count = asks.length + board.waiting.length;
  return (
    <section className="board-needs" data-none={count === 0 || undefined}>
      <h2>Needs you</h2>
      {count === 0 && <Icon name="check" label="Nothing needs you" />}
      {asks.length > 0 && (
        <button
          type="button"
          className="needs-line"
          onClick={() => open({ kind: "asked" })}
        >
          <b>{asks.length}</b> {asks.length > 1 ? "answers" : "answer"}
        </button>
      )}
      {board.waiting.length > 0 && (
        <a className="needs-line" href={REVIEW}>
          <b>{board.waiting.length}</b>{" "}
          {board.waiting.length > 1 ? "verdicts" : "verdict"}
        </a>
      )}
      <div className="needs-films">
        {waiting.slice(0, SHOWN).map((draft) => (
          <a
            key={draft.id}
            href={`${REVIEW}?draft=${draft.id}`}
            title={draft.title}
            aria-label={`Judge ${draft.title}`}
          >
            <video
              src={`${newest(draft)!.url}#t=1`}
              preload="metadata"
              muted
              playsInline
              tabIndex={-1}
            />
          </a>
        ))}
      </div>
    </section>
  );
}
