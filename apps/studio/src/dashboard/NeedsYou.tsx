import { isWaiting, newest, useDrafts } from "../review/drafts";
import type { Board } from "./board";
import { Icon } from "./Icon";
import { asksOf } from "./asks";
import { unjudgedOf } from "./measure";
import { REVIEW, to, toDraft } from "./places";

const SHOWN = 6;

const Line = ({
  href,
  verb,
  count,
}: {
  readonly href: string;
  readonly verb: string;
  readonly count?: number;
}) => (
  <a className="needs-line" href={href}>
    {verb}
    {count && <b>{count}</b>}
    <Icon name="next" />
  </a>
);

export function NeedsYou({ board }: { readonly board: Board }) {
  const { drafts } = useDrafts();
  const asks = asksOf(board);
  const waiting = (drafts ?? []).filter(isWaiting);
  const unjudged = unjudgedOf(board.films);
  const count = asks.length + board.waiting.length;
  return (
    <section className="board-needs" data-none={count === 0 || undefined}>
      <h2>Needs you</h2>
      {count === 0 && <Icon name="check" label="Nothing needs you" />}
      {asks.length > 0 && (
        <Line href={to("answer")} verb="Answer" count={asks.length} />
      )}
      {board.waiting.length > 0 && (
        <Line href={REVIEW} verb="Judge" count={board.waiting.length} />
      )}
      {unjudged.length > 0 && (
        <Line href={to("liked")} verb="Watch" count={unjudged.length} />
      )}
      <Line href={to("next")} verb="Pick next" />
      <div className="needs-films">
        {waiting.slice(0, SHOWN).map((draft) => (
          <a
            key={draft.id}
            href={toDraft(draft.id)}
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
