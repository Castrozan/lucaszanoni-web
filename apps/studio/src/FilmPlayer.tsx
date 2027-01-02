import {
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type RefObject,
} from "react";
import {
  MediaPlayer,
  MediaProvider,
  PlayButton,
  Poster,
  type MediaPlayerInstance,
} from "@vidstack/react";
import {
  DefaultVideoLayout,
  defaultLayoutIcons,
} from "@vidstack/react/player/layouts/default";
import "@vidstack/react/player/styles/default/theme.css";
import "@vidstack/react/player/styles/default/layouts/video.css";
import "./film/film.css";
import { Choice, MENU } from "./film/Choice";
import {
  clipTime,
  useFrameSteps,
  useHearing,
  useKeepInStep,
  type Sound,
} from "./film/useClip";

const RATES = [
  { value: "0.25", label: "0.25" },
  { value: "0.5", label: "0.5" },
  { value: "1", label: "Normal" },
  { value: "1.5", label: "1.5" },
  { value: "2", label: "2" },
];
const SOUNDS = [
  { value: "ours", label: "Ours" },
  { value: "clip", label: "The clip" },
];
const LOOPS = [
  { value: "on", label: "On" },
  { value: "off", label: "Off" },
];

const LOOP_KEY = "film-loop";

function finished(ours: MediaPlayerInstance | null): boolean {
  return (
    !!ours && (ours.state.ended || ours.currentTime >= ours.duration - 0.05)
  );
}

type Resume = { readonly time: number; readonly playing: boolean };

interface FilmPlayerProps {
  readonly src: string;
  readonly title: string;
  readonly poster?: string;
  readonly clip?: string | null;
  readonly clipName?: string;
  readonly fps?: number;
  readonly timeRef?: RefObject<number>;
  readonly playFromRef?: RefObject<((seconds: number) => void) | null>;
  readonly autoPlay?: boolean;
}

export function FilmPlayer({
  src,
  title,
  poster,
  clip = null,
  clipName = "The clip",
  fps,
  timeRef,
  playFromRef,
  autoPlay = false,
}: FilmPlayerProps) {
  const player = useRef<MediaPlayerInstance>(null);
  const side = useRef<HTMLVideoElement>(null);
  const resume = useRef<Resume | null>(null);
  const lastSrc = useRef(src);
  const [playing, setPlaying] = useState(false);
  const [loop, setLoop] = useState(
    () => localStorage.getItem(LOOP_KEY) === "on",
  );
  const [sound, setSound] = useState<Sound>("ours");
  const [rate, setRate] = useState(1);
  const [ratio, setRatio] = useState(16 / 9);

  if (lastSrc.current !== src) {
    lastSrc.current = src;
    resume.current = {
      time: timeRef?.current ?? player.current?.currentTime ?? 0,
      playing: !(player.current?.paused ?? true),
    };
  }

  const hear = useHearing(player, side, sound, clip !== null);
  useKeepInStep(player, side, playing, timeRef);
  useFrameSteps(player, fps);

  useEffect(() => {
    if (timeRef) timeRef.current = 0;
  }, [timeRef]);

  const follow = () => {
    const ours = player.current;
    if (!ours) return;
    if (timeRef) timeRef.current = ours.currentTime;
    const other = side.current;
    if (!other) return;
    other.playbackRate = ours.playbackRate;
    if (!finished(ours)) other.currentTime = clipTime(other, ours.currentTime);
  };

  const restart = () => {
    const ours = player.current;
    const other = side.current;
    if (!ours) return;
    if (other) other.currentTime = 0;
    ours.currentTime = 0;
    void ours.play();
  };

  useImperativeHandle(playFromRef, () => (seconds: number) => {
    const ours = player.current;
    if (!ours) return;
    ours.currentTime = seconds;
    void ours.play();
  });

  const settle = () => {
    const ours = player.current;
    const other = side.current;
    if (!finished(ours) || (other && !other.ended)) return;
    if (loop) restart();
    else setPlaying(false);
  };

  const playRequest = (event: Event) => {
    const other = side.current;
    if (!finished(player.current) || !other) return;
    if (other.paused || other.ended) {
      other.currentTime = 0;
      return;
    }
    event.preventDefault();
    other.pause();
    setPlaying(false);
  };

  const loaded = () => {
    const ours = player.current!;
    const { mediaWidth, mediaHeight } = ours.state;
    if (mediaWidth && mediaHeight) setRatio(mediaWidth / mediaHeight);
    follow();
  };

  const ready = () => {
    const before = resume.current;
    resume.current = null;
    if (!before) return;
    const ours = player.current!;
    ours.currentTime = before.time;
    if (before.playing) void ours.play();
  };

  const played = () => {
    setPlaying(true);
    follow();
    void side.current?.play();
  };

  const paused = () => {
    const other = side.current;
    if (finished(player.current) && other && !other.paused && !other.ended)
      return;
    setPlaying(false);
    other?.pause();
    follow();
  };

  return (
    <MediaPlayer
      ref={player}
      className="film-player"
      data-with-clip={clip ? "" : undefined}
      style={{ "--ratio": ratio }}
      src={{ src, type: "video/mp4" }}
      title={title}
      playsInline
      loop={loop && !clip}
      keyTarget="document"
      autoPlay={autoPlay}
      preload="auto"
      onLoadedMetadata={loaded}
      onCanPlay={ready}
      onPlay={played}
      onPause={paused}
      onEnded={settle}
      onMediaPlayRequest={playRequest}
      onSeeked={follow}
      onRateChange={(value) => {
        setRate(value);
        follow();
      }}
      onVolumeChange={hear}
    >
      <div className="film-stage">
        <MediaProvider>
          {poster && <Poster className="vds-poster" src={poster} alt={title} />}
        </MediaProvider>
        {clip && (
          <>
            <video
              ref={side}
              src={clip}
              preload="auto"
              playsInline
              muted
              className="film-clip"
              onLoadedMetadata={follow}
              onEnded={settle}
            />
            <span className="film-tag film-tag-ours">Ours</span>
            <span className="film-tag film-tag-clip">{clipName}</span>
          </>
        )}
      </div>
      <PlayButton className="film-big-play" aria-label="Play">
        <defaultLayoutIcons.PlayButton.Play />
      </PlayButton>
      <DefaultVideoLayout
        icons={defaultLayoutIcons}
        colorScheme="dark"
        noAudioGain
        slots={{
          googleCastButton: null,
          airPlayButton: null,
          captionButton: null,
          downloadButton: null,
          settingsMenuItemsStart: (
            <Choice
              label="Speed"
              Icon={MENU.SpeedUp}
              value={`${rate}`}
              options={RATES}
              onChange={(value) => {
                player.current!.playbackRate = Number(value);
              }}
            />
          ),
          settingsMenuItemsEnd: (
            <>
              {clip && (
                <Choice
                  label="Sound"
                  Icon={MENU.Audio}
                  value={sound}
                  options={SOUNDS}
                  onChange={(value) => setSound(value as Sound)}
                />
              )}
              <Choice
                label="Loop"
                Icon={MENU.Playback}
                value={loop ? "on" : "off"}
                options={LOOPS}
                onChange={(value) => {
                  localStorage.setItem(LOOP_KEY, value);
                  setLoop(value === "on");
                }}
              />
            </>
          ),
        }}
      />
    </MediaPlayer>
  );
}
