import { Button } from "@platform/design-system";
import {
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import type { Stage } from "./assets";
import "./apart.css";

const STEP = 5;
const KEY_MOVES: Record<string, (split: number) => number> = {
  ArrowLeft: (split) => split - STEP,
  ArrowDown: (split) => split - STEP,
  ArrowRight: (split) => split + STEP,
  ArrowUp: (split) => split + STEP,
  Home: () => 0,
  End: () => 100,
};

const clamp = (value: number) => Math.min(100, Math.max(0, value));

export function TakeItApart({
  stages,
  ratio,
}: {
  readonly stages: readonly Stage[];
  readonly ratio: number;
}) {
  const [index, setIndex] = useState(stages.length - 1);
  const [split, setSplit] = useState(50);
  const frame = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);
  const stage = stages[index]!;
  const before = stages[index - 1];

  function moveTo(clientX: number) {
    const box = frame.current?.getBoundingClientRect();
    if (box) setSplit(clamp(((clientX - box.left) / box.width) * 100));
  }

  function press(event: PointerEvent<HTMLDivElement>) {
    if (!before) return;
    dragging.current = true;
    event.currentTarget.setPointerCapture(event.pointerId);
    moveTo(event.clientX);
  }

  function key(event: KeyboardEvent<HTMLDivElement>) {
    const move = KEY_MOVES[event.key];
    if (!move) return;
    event.preventDefault();
    event.stopPropagation();
    setSplit(clamp(move(split)));
  }

  return (
    <section className="apart" aria-labelledby="take-it-apart">
      <div className="apart-head">
        <div>
          <h2 id="take-it-apart">Take it apart</h2>
          <p>One moment of the film, as it was built. Drag across it.</p>
        </div>
        <div className="apart-stages" role="group" aria-label="Stages">
          {stages.map((one, at) => (
            <Button
              key={one.picture}
              type="button"
              variant={at === index ? "brand" : "terminal"}
              size="lg"
              aria-pressed={at === index}
              onClick={() => setIndex(at)}
            >
              {at + 1}. {one.name}
            </Button>
          ))}
        </div>
      </div>
      <div
        ref={frame}
        className="apart-frame"
        data-drag={before ? "" : undefined}
        style={{ "--r": ratio, "--split": `${split}%` } as CSSProperties}
        onPointerDown={press}
        onPointerMove={(event) => {
          if (dragging.current) moveTo(event.clientX);
        }}
        onPointerUp={() => (dragging.current = false)}
        onPointerCancel={() => (dragging.current = false)}
      >
        <img
          src={stage.src}
          alt={`${stage.name}, the same moment`}
          draggable={false}
        />
        {before && (
          <>
            <img
              className="apart-before"
              src={before.src}
              alt={`${before.name}, the same moment`}
              draggable={false}
            />
            {split > 30 && (
              <span className="apart-label" data-side="left">
                {before.name}
              </span>
            )}
            {split < 70 && (
              <span className="apart-label" data-side="right">
                {stage.name}
              </span>
            )}
            <div
              role="slider"
              tabIndex={0}
              className="apart-divider"
              aria-label={`Divider between ${before.name} and ${stage.name}`}
              aria-orientation="horizontal"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(split)}
              aria-valuetext={`${before.name} on the left ${Math.round(split)} percent, ${stage.name} on the right`}
              onKeyDown={key}
            />
          </>
        )}
      </div>
    </section>
  );
}
