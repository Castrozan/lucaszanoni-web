import {
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from "react";

const SPEEDS = [1, 0.5, 0.25];
const DRIFT = 0.08;
const BUTTON =
  "min-h-11 min-w-11 cursor-pointer border border-border bg-transparent px-3 font-mono text-[13px] text-foreground transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-primary";

type Sound = "film" | "clip";

interface PlayerProps {
  readonly src: string;
  readonly clip: string | null;
  readonly fps: number;
  readonly timeRef: RefObject<number>;
}

function Choice({
  on,
  onClick,
  children,
}: {
  readonly on: boolean;
  readonly onClick: () => void;
  readonly children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={`${BUTTON} ${on ? "border-primary text-primary" : ""}`}
    >
      {children}
    </button>
  );
}

function isTyping(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLTextAreaElement ||
    (target instanceof HTMLInputElement && target.type === "text")
  );
}

export function Player({ src, clip, fps, timeRef }: PlayerProps) {
  const film = useRef<HTMLVideoElement>(null);
  const side = useRef<HTMLVideoElement>(null);
  const resume = useRef<{ time: number; playing: boolean } | null>(null);
  const playingRef = useRef(false);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [speed, setSpeed] = useState(1);
  const [loop, setLoop] = useState(true);
  const [sound, setSound] = useState<Sound>("film");

  const clipTime = (at: number) => {
    const c = side.current;
    return c && c.duration ? Math.min(at, c.duration) : at;
  };

  const seek = (at: number) => {
    const f = film.current!;
    const to = Math.min(Math.max(at, 0), f.duration || 0);
    f.currentTime = to;
    if (side.current) side.current.currentTime = clipTime(to);
    timeRef.current = to;
    setTime(to);
  };

  const play = async () => {
    const f = film.current!;
    if (f.ended || f.currentTime >= f.duration - 0.01) seek(0);
    if (side.current) side.current.currentTime = clipTime(f.currentTime);
    playingRef.current = true;
    setPlaying(true);
    await Promise.all([f.play(), side.current?.play()]);
  };

  const pause = () => {
    film.current!.pause();
    side.current?.pause();
    playingRef.current = false;
    setPlaying(false);
  };

  const step = (frames: number) => {
    pause();
    const whole = Math.floor(film.current!.currentTime * fps + 1e-3);
    seek((whole + frames + 0.5) / fps);
  };

  const cycleSpeed = () =>
    setSpeed(SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length]!);

  const toggleSound = () => {
    if (clip) setSound(sound === "film" ? "clip" : "film");
  };

  const act = {
    toggle: () => (playingRef.current ? pause() : void play()),
    frame: step,
    jump: (seconds: number) => seek(film.current!.currentTime + seconds),
    cycleSpeed,
    toggleLoop: () => setLoop(!loop),
    toggleSound,
  };
  const latest = useRef(act);
  latest.current = act;

  useEffect(() => {
    timeRef.current = 0;
  }, [timeRef]);

  useEffect(() => {
    resume.current = { time: timeRef.current, playing: playingRef.current };
    side.current?.pause();
    playingRef.current = false;
    setPlaying(false);
  }, [src, timeRef]);

  useEffect(() => {
    for (const video of [film.current, side.current]) {
      if (!video) continue;
      video.defaultPlaybackRate = speed;
      video.playbackRate = speed;
    }
  }, [speed, src, clip]);

  useEffect(() => {
    film.current!.muted = sound !== "film";
    if (side.current) side.current.muted = sound !== "clip";
  }, [sound, src, clip]);

  useEffect(() => {
    if (!playing) return;
    let frame = 0;
    const tick = () => {
      const f = film.current!;
      const c = side.current;
      timeRef.current = f.currentTime;
      setTime(f.currentTime);
      if (c && !c.seeking) {
        const want = clipTime(f.currentTime);
        if (Math.abs(c.currentTime - want) > DRIFT) c.currentTime = want;
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, timeRef]);

  useEffect(() => {
    const keys: Record<string, () => void> = {
      " ": () => latest.current.toggle(),
      ArrowLeft: () => latest.current.frame(-1),
      ArrowRight: () => latest.current.frame(1),
      ",": () => latest.current.frame(-1),
      ".": () => latest.current.frame(1),
      j: () => latest.current.jump(-1),
      l: () => latest.current.jump(1),
      s: () => latest.current.cycleSpeed(),
      r: () => latest.current.toggleLoop(),
      m: () => latest.current.toggleSound(),
    };
    const press = (event: KeyboardEvent) => {
      if (isTyping(event.target) || event.metaKey || event.ctrlKey) return;
      if (event.shiftKey && event.key.startsWith("Arrow")) {
        event.preventDefault();
        latest.current.jump(event.key === "ArrowLeft" ? -1 : 1);
        return;
      }
      const action = keys[event.key];
      if (!action) return;
      event.preventDefault();
      action();
    };
    const release = (event: KeyboardEvent) => {
      if (event.key === " " && !isTyping(event.target)) event.preventDefault();
    };
    window.addEventListener("keydown", press);
    window.addEventListener("keyup", release);
    return () => {
      window.removeEventListener("keydown", press);
      window.removeEventListener("keyup", release);
    };
  }, []);

  const loaded = () => {
    const f = film.current!;
    setDuration(f.duration);
    const before = resume.current;
    resume.current = null;
    if (!before) return;
    seek(before.time);
    if (before.playing) void play();
  };

  const ended = () => {
    if (!loop) {
      pause();
      return;
    }
    seek(0);
    void play();
  };

  const video = "block w-full bg-black";
  return (
    <section>
      <div
        className={`grid gap-1 ${clip ? "md:grid-cols-2" : ""}`}
        data-testid="videos"
      >
        <figure className="m-0">
          <video
            ref={film}
            src={src}
            preload="auto"
            playsInline
            data-role="film"
            className={video}
            onLoadedMetadata={loaded}
            onEnded={ended}
          />
          <figcaption className="py-1 font-mono text-[12px] text-muted-foreground">
            Ours
          </figcaption>
        </figure>
        {clip && (
          <figure className="m-0">
            <video
              ref={side}
              src={clip}
              preload="auto"
              playsInline
              muted
              data-role="clip"
              className={video}
              onLoadedMetadata={() => {
                side.current!.currentTime = clipTime(film.current!.currentTime);
              }}
            />
            <figcaption className="py-1 font-mono text-[12px] text-muted-foreground">
              The clip
            </figcaption>
          </figure>
        )}
      </div>
      <div className="mt-2 flex items-center gap-2">
        <button type="button" onClick={act.toggle} className={`${BUTTON} w-24`}>
          {playing ? "Pause" : "Play"}
        </button>
        <button
          type="button"
          aria-label="Back one frame"
          onClick={() => step(-1)}
          className={BUTTON}
        >
          -1
        </button>
        <button
          type="button"
          aria-label="Forward one frame"
          onClick={() => step(1)}
          className={BUTTON}
        >
          +1
        </button>
        <input
          type="range"
          aria-label="Time in the film"
          min={0}
          max={duration || 1}
          step="any"
          value={time}
          onChange={(event) => seek(Number(event.target.value))}
          onPointerUp={(event) => event.currentTarget.blur()}
          className="h-11 min-w-0 flex-1 accent-primary"
        />
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <span className="mr-2 font-mono text-[13px] text-muted-foreground">
          {time.toFixed(2)} / {duration.toFixed(2)} s
        </span>
        {SPEEDS.map((one) => (
          <Choice key={one} on={speed === one} onClick={() => setSpeed(one)}>
            {one}x
          </Choice>
        ))}
        <Choice on={loop} onClick={() => setLoop(!loop)}>
          Loop
        </Choice>
        {clip && (
          <Choice on={sound === "clip"} onClick={toggleSound}>
            {sound === "clip" ? "Hearing the clip" : "Hear the clip"}
          </Choice>
        )}
      </div>
      <p className="m-0 mt-3 font-mono text-[12px] leading-[1.7] text-text-faint max-sm:hidden">
        Space play, left and right one frame, shift and arrows one second, s
        speed, r loop, m sound, [ and ] version.
      </p>
    </section>
  );
}
