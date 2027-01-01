import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import type { Stage } from "./assets";

const STEP = 5;
const BUTTON =
  "min-h-11 cursor-pointer border px-4 font-mono text-[13px] transition-colors focus-visible:outline-2 focus-visible:outline-primary";
const LABEL =
  "pointer-events-none absolute top-2 z-[3] bg-black/65 px-2 py-1 font-mono text-[12px] text-white";
const KEY_MOVES: Record<string, (split: number) => number> = {
  ArrowLeft: (split) => split - STEP,
  ArrowDown: (split) => split - STEP,
  ArrowRight: (split) => split + STEP,
  ArrowUp: (split) => split + STEP,
  Home: () => 0,
  End: () => 100,
};

function clamp(value: number): number {
  return Math.min(100, Math.max(0, value));
}

function layerOrder(at: number, index: number): number {
  if (at === index - 1) return 2;
  return at === index ? 1 : 0;
}

function Layer({
  stage,
  at,
  index,
  split,
}: {
  readonly stage: Stage;
  readonly at: number;
  readonly index: number;
  readonly split: number;
}) {
  const shown = at === index || at === index - 1;
  return (
    <img
      src={stage.src}
      alt={at === index ? `${stage.name}, the same moment` : ""}
      draggable={false}
      className={`absolute inset-0 h-full w-full object-contain ${shown ? "" : "invisible"}`}
      style={{
        zIndex: layerOrder(at, index),
        clipPath: at === index - 1 ? `inset(0 ${100 - split}% 0 0)` : undefined,
      }}
    />
  );
}

function Divider({
  before,
  stage,
  split,
  onKeyDown,
}: {
  readonly before: Stage;
  readonly stage: Stage;
  readonly split: number;
  readonly onKeyDown: (event: KeyboardEvent<HTMLDivElement>) => void;
}) {
  const percent = Math.round(split);
  return (
    <>
      {split > 35 && <span className={`${LABEL} left-2`}>{before.name}</span>}
      {split < 65 && <span className={`${LABEL} right-2`}>{stage.name}</span>}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 z-[3] w-[2px] -translate-x-1/2 bg-white shadow-[0_0_0_1px_rgb(0_0_0/0.45)]"
        style={{ left: `${split}%` }}
      />
      <div
        role="slider"
        tabIndex={0}
        aria-label={`Divider between ${before.name} and ${stage.name}`}
        aria-orientation="horizontal"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        aria-valuetext={`${before.name} on the left ${percent} percent, ${stage.name} on the right`}
        onKeyDown={onKeyDown}
        className="absolute top-1/2 z-[4] flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white bg-black/70 text-[16px] text-white outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        style={{ left: `clamp(22px, ${split}%, calc(100% - 22px))` }}
      >
        <span aria-hidden="true">⟷</span>
      </div>
    </>
  );
}

function StageButtons({
  stages,
  index,
  onPick,
}: {
  readonly stages: readonly Stage[];
  readonly index: number;
  readonly onPick: (at: number) => void;
}) {
  return (
    <div
      className="mx-auto mt-3 flex max-w-[1100px] flex-wrap gap-2"
      role="group"
      aria-label="Stages"
    >
      {stages.map((one, at) => (
        <button
          key={one.picture}
          type="button"
          aria-pressed={at === index}
          onClick={() => onPick(at)}
          className={`${BUTTON} ${at === index ? "border-primary bg-primary text-background" : "border-border bg-transparent text-foreground hover:border-primary"}`}
        >
          {at + 1}. {one.name}
        </button>
      ))}
    </div>
  );
}

export function TakeItApart({ stages }: { readonly stages: readonly Stage[] }) {
  const [index, setIndex] = useState(stages.length - 1);
  const [split, setSplit] = useState(50);
  const frame = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);
  const stage = stages[index]!;
  const before = index > 0 ? stages[index - 1] : undefined;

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

  function drag(event: PointerEvent<HTMLDivElement>) {
    if (dragging.current) moveTo(event.clientX);
  }

  function release() {
    dragging.current = false;
  }

  function key(event: KeyboardEvent<HTMLDivElement>) {
    const move = KEY_MOVES[event.key];
    if (!move) return;
    event.preventDefault();
    setSplit(clamp(move(split)));
  }

  return (
    <section
      aria-labelledby="take-it-apart"
      className="mx-auto max-w-[1400px] px-4 pt-8 md:px-8"
    >
      <h2
        id="take-it-apart"
        className="m-0 font-grotesk text-[22px] font-bold tracking-[-0.3px]"
      >
        Take it apart
      </h2>
      <p className="m-0 mt-1 mb-4 max-w-[60ch] text-[14px] leading-[1.6] text-muted-foreground">
        The same moment of the film, one stage at a time.
      </p>
      <div
        ref={frame}
        onPointerDown={press}
        onPointerMove={drag}
        onPointerUp={release}
        onPointerCancel={release}
        className={`relative mx-auto aspect-video w-full max-w-[1100px] select-none overflow-hidden bg-surface ${before ? "cursor-ew-resize" : ""}`}
        style={{ touchAction: before ? "pan-y" : "auto" }}
      >
        {stages.map((one, at) => (
          <Layer
            key={one.picture}
            stage={one}
            at={at}
            index={index}
            split={split}
          />
        ))}
        {before && (
          <Divider
            before={before}
            stage={stage}
            split={split}
            onKeyDown={key}
          />
        )}
      </div>
      <StageButtons stages={stages} index={index} onPick={setIndex} />
      <p
        aria-live="polite"
        className="mx-auto m-0 mt-3 max-w-[1100px] text-[14px] leading-[1.6] text-muted-foreground"
      >
        {before
          ? `Drag the divider: ${before.name} on the left, ${stage.name} on the right.`
          : `${stage.name} is the first stage. Pick the next one to compare.`}
      </p>
    </section>
  );
}
