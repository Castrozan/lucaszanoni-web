import { useState, type CSSProperties, type PointerEvent } from "react";
import type { Asset } from "../assets";

function frameStyle(asset: Asset, at: number): CSSProperties {
  const { columns = 1, rows = 1 } = asset.look;
  const frame = Math.min(columns * rows - 1, Math.floor(at * columns * rows));
  const place = (index: number, count: number) =>
    `${(index / Math.max(1, count - 1)) * 100}%`;
  return {
    backgroundImage: `url("${asset.frames}")`,
    backgroundSize: `${columns * 100}% ${rows * 100}%`,
    backgroundPosition: `${place(frame % columns, columns)} ${place(Math.floor(frame / columns), rows)}`,
  };
}

export function Tile({
  asset,
  withLine,
}: {
  readonly asset: Asset;
  readonly withLine: boolean;
}) {
  const [at, setAt] = useState<number | null>(null);
  const scrub = (event: PointerEvent<HTMLElement>) => {
    if (event.pointerType === "touch" || !asset.frames) return;
    const box = event.currentTarget.getBoundingClientRect();
    setAt(Math.min(0.999, Math.max(0, (event.clientX - box.left) / box.width)));
  };
  return (
    <a
      className="tile"
      href={asset.href}
      style={{ "--r": asset.look.ratio } as CSSProperties}
    >
      <span
        className="tile-picture"
        onPointerMove={scrub}
        onPointerLeave={() => setAt(null)}
      >
        <img src={asset.cover} alt="" loading="lazy" />
        {at !== null && (
          <>
            <span className="tile-frames" style={frameStyle(asset, at)} />
            <span className="tile-moment" style={{ width: `${at * 100}%` }} />
          </>
        )}
      </span>
      <span className="tile-name">{asset.title}</span>
      {withLine && <span className="tile-line">{asset.line}</span>}
    </a>
  );
}
