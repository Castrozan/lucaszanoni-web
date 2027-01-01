import type { ReactNode } from "react";
import { ASSETS } from "../assets";
import type { Board } from "./board";
import { Icon } from "./Icon";
import { judged, liking, madeIn, speed, type Trend } from "./measure";
import { bestModels } from "./models";
import type { Open, Opened } from "./opened";

const SHOWN = 20;

function Tile({
  name,
  what,
  open,
  children,
}: {
  readonly name: string;
  readonly what: Opened;
  readonly open: Open;
  readonly children: ReactNode;
}) {
  return (
    <button
      type="button"
      className="tile"
      data-tile={what.kind}
      onClick={() => open(what)}
    >
      <span className="tile-name">{name}</span>
      {children}
    </button>
  );
}

function Moved({
  trend: { now, before },
  unit,
  better,
}: {
  readonly trend: Trend;
  readonly unit: string;
  readonly better: "up" | "down";
}) {
  const way = before === null || before === now ? null : now > before;
  const arrow = way ? "up" : "down";
  return (
    <span className="tile-number">
      {way !== null && (
        <span data-better={arrow === better}>
          <Icon name={arrow} label={arrow === better ? "Better" : "Worse"} />
        </span>
      )}
      {now}
      <small>{unit}</small>
    </span>
  );
}

export function Tiles({
  board,
  open,
}: {
  readonly board: Board;
  readonly open: Open;
}) {
  const heard = judged(board.films);
  const made = madeIn(board.films);
  const liked = liking(heard);
  const fast = speed(made);
  const models = bestModels(board.models);
  const recent = made.slice(-SHOWN);
  const longest = Math.max(...recent.map((one) => one.minutes), 1);
  const { credits } = board;
  return (
    <div className="board-tiles">
      {liked && (
        <Tile name="Liked" what={{ kind: "liked" }} open={open}>
          <Moved trend={liked} unit="%" better="up" />
          <span className="tile-squares">
            {heard.slice(-SHOWN).map((said) => (
              <i key={`${said.title} ${said.time}`} data-word={said.word} />
            ))}
          </span>
        </Tile>
      )}
      {fast && (
        <Tile name="Draft time" what={{ kind: "speed" }} open={open}>
          <Moved trend={fast} unit="min" better="down" />
          <span className="tile-bars">
            {recent.map((one) => (
              <i
                key={one.title}
                style={{ height: `${(100 * one.minutes) / longest}%` }}
              />
            ))}
          </span>
        </Tile>
      )}
      <section className="tile" data-tile="best">
        <span className="tile-name">Best</span>
        <span className="tile-films">
          {board.best.map(({ id }) => {
            const asset = ASSETS.find((one) => one.id === id);
            return (
              <button
                key={id}
                type="button"
                title={asset?.title ?? id}
                aria-label={`Play ${asset?.title ?? id}`}
                onClick={() => open({ kind: "film", id })}
              >
                {asset && <img src={asset.cover} alt="" />}
              </button>
            );
          })}
        </span>
      </section>
      {models.length > 0 && (
        <Tile name="Best models" what={{ kind: "models" }} open={open}>
          <span className="tile-number">
            {models.filter((one) => one.have).length}
            <small>/{models.length}</small>
          </span>
          <span className="tile-dots">
            {models.map((one) => (
              <i key={one.job} data-have={one.have || undefined} />
            ))}
          </span>
        </Tile>
      )}
      {credits && (
        <Tile name="Credits" what={{ kind: "credits" }} open={open}>
          <span className="tile-number">
            {Math.round(credits.left / 1000)}
            <small>k</small>
          </span>
          <span className="tile-meter">
            <i style={{ width: `${(100 * credits.left) / credits.limit}%` }} />
          </span>
        </Tile>
      )}
    </div>
  );
}
