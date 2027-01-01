import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { Asset } from "../assets";
import { FilmPlayer } from "../FilmPlayer";
import { movedByClick } from "../router";
import "./theatre.css";

const CLOSING = 420;

const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

function Teaser({
  asset,
  onPlay,
}: {
  readonly asset: Asset;
  readonly onPlay: () => void;
}) {
  return (
    <button type="button" className="teaser" onClick={onPlay}>
      <video
        src={asset.film}
        poster={asset.cover}
        autoPlay={!calm()}
        muted
        loop
        playsInline
        aria-hidden="true"
        tabIndex={-1}
      />
      <span className="teaser-play">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M6 3.5v17l15-8.5z" />
        </svg>
        Play with sound
      </span>
    </button>
  );
}

function OnScreen({
  asset,
  teasing,
  autoPlay,
  onPlay,
}: {
  readonly asset: Asset;
  readonly teasing: boolean;
  readonly autoPlay: boolean;
  readonly onPlay: () => void;
}) {
  if (asset.live)
    return (
      <iframe
        title={asset.title}
        src={`${import.meta.env.BASE_URL}stage.html?asset=${asset.id}`}
        allow="fullscreen; autoplay"
      />
    );
  if (teasing) return <Teaser asset={asset} onPlay={onPlay} />;
  return (
    <FilmPlayer
      src={asset.film!}
      title={asset.title}
      poster={asset.cover}
      autoPlay={autoPlay}
    />
  );
}

export function Theatre({
  asset,
  home,
}: {
  readonly asset: Asset;
  readonly home: boolean;
}) {
  const [shown, setShown] = useState(asset);
  const [open, setOpen] = useState(!home || calm());
  const [played, setPlayed] = useState<string | null>(null);
  const [running, setRunning] = useState(false);
  const theatre = useRef<HTMLElement>(null);

  useEffect(() => {
    if (asset.id === shown.id) {
      const opening = setTimeout(() => setOpen(true), 120);
      return () => clearTimeout(opening);
    }
    theatre.current?.querySelectorAll("video").forEach((one) => one.pause());
    setOpen(calm());
    const change = setTimeout(
      () => {
        setRunning(false);
        setPlayed(!home && movedByClick() ? asset.id : null);
        setShown(asset);
      },
      calm() ? 0 : CLOSING,
    );
    return () => clearTimeout(change);
  }, [asset, shown, home]);

  const teasing = home && played !== shown.id;
  return (
    <section
      ref={theatre}
      className="theatre"
      aria-label="Stage"
      data-open={open || undefined}
      data-live={(shown.live && !shown.plays) || undefined}
      data-running={running || undefined}
      style={
        {
          "--ratio-on-stage": shown.live ? 16 / 9 : shown.look.ratio,
          "--curtain": `url("${shown.curtain}")`,
        } as CSSProperties
      }
      onPlayCapture={() => setRunning(!teasing)}
      onPauseCapture={() => setRunning(false)}
    >
      <div className="screen">
        <OnScreen
          key={shown.id}
          asset={shown}
          teasing={teasing}
          autoPlay={played === shown.id}
          onPlay={() => setPlayed(shown.id)}
        />
      </div>
      <div className="curtain" data-side="left" aria-hidden="true" />
      <div className="curtain" data-side="right" aria-hidden="true" />
    </section>
  );
}
