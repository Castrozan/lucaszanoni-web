import type { Board, Planned } from "./board";
import { Icon } from "./Icon";
import { to } from "./places";
import { nextOf } from "./queue";
import { filmAt } from "./useBoard";

const SHOWN = 3;

export function Still({ file }: { readonly file: string | undefined }) {
  if (!file) return null;
  return file.endsWith(".mp4") ? (
    <video
      src={`${filmAt(file)}#t=1`}
      preload="metadata"
      muted
      playsInline
      tabIndex={-1}
    />
  ) : (
    <img src={filmAt(file)} alt="" />
  );
}

const One = ({ row }: { readonly row: Planned }) => (
  <a className="next-one" href={to("next", row.id)}>
    <Still file={row.picture} />
    <b>{row.name}</b>
  </a>
);

export function Next({ board }: { readonly board: Board }) {
  const coming = [...nextOf(board.queue.films), ...nextOf(board.queue.system)];
  return (
    <section className="board-next" aria-label="What comes next">
      <a className="next-all" href={to("next")}>
        <h2>Next</h2>
        <Icon name="next" />
      </a>
      {coming.slice(0, SHOWN).map((row) => (
        <One key={row.id} row={row} />
      ))}
    </section>
  );
}
