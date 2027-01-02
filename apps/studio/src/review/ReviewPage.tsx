import { Badge, Button } from "@platform/design-system";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { FilmPlayer } from "../FilmPlayer";
import { useAddress } from "../router";
import {
  isWaiting,
  newest,
  useDrafts,
  type Draft,
  type Told,
  type Version,
} from "./drafts";
import { Judge } from "./Judge";
import "../library/library.css";
import "./review.css";

const DAY = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "long",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

const addressOf = (draft: Draft, version?: Version) =>
  `${import.meta.env.BASE_URL}dashboard/review?draft=${draft.id}${version ? `&v=${version.n}` : ""}`;

const TIME_AS_THE_PLAYER_SHOWS_IT = /\b(\d{1,2}:[0-5]\d)\b/;

function Note({
  text,
  playFrom,
}: {
  readonly text: string;
  readonly playFrom: (seconds: number) => void;
}) {
  return text.split(TIME_AS_THE_PLAYER_SHOWS_IT).map((part, at) => {
    if (at % 2 === 0) return part;
    const [minutes, seconds] = part.split(":").map(Number);
    return (
      <button
        key={at}
        type="button"
        className="note-time"
        aria-label={`Play from ${part}`}
        onClick={() => playFrom(minutes! * 60 + seconds!)}
      >
        {part}
      </button>
    );
  });
}

function Strangers({ told }: { readonly told: Told }) {
  return (
    <p>
      <b>
        {told.strangers} AI strangers saw it without sound: story{" "}
        {told.understood} of 8 clear
      </b>{" "}
      “{told.words}”
    </p>
  );
}

const SAID = { good: "good", bad: "bad", mixed: "so-so" } as const;

const said = (version: Version) =>
  version.verdict ? SAID[version.verdict.verdict] : "";

function Versions({
  draft,
  current,
}: {
  readonly draft: Draft;
  readonly current: Version;
}) {
  if (draft.versions.length < 2) return null;
  return (
    <nav className="versions" aria-label="Versions">
      {draft.versions.map((one) => (
        <Button
          key={one.n}
          asChild
          size="lg"
          variant={one.n === current.n ? "brand" : "terminal"}
        >
          <a
            href={addressOf(draft, one)}
            aria-current={one.n === current.n ? "true" : undefined}
          >
            Version {one.n}
            {one.verdict && (
              <Badge variant="outline" className="said" data-word={said(one)}>
                {said(one)}
              </Badge>
            )}
            {one === newest(draft) && !one.verdict && (
              <Badge variant="outline" className="said">
                new
              </Badge>
            )}
          </a>
        </Button>
      ))}
    </nav>
  );
}

function Shelf({
  title,
  drafts,
  current,
}: {
  readonly title: string;
  readonly drafts: readonly Draft[];
  readonly current: Draft;
}) {
  if (drafts.length === 0) return null;
  return (
    <section>
      <h2>{title}</h2>
      <div className="rows">
        {drafts.map((draft) => {
          const last = newest(draft)!;
          return (
            <a
              key={draft.id}
              className="tile"
              href={addressOf(draft)}
              aria-current={draft === current ? "true" : undefined}
              style={{ "--r": 16 / 9 } as CSSProperties}
            >
              <span className="tile-picture">
                <video
                  src={`${last.url}#t=1`}
                  preload="metadata"
                  muted
                  playsInline
                  tabIndex={-1}
                />
              </span>
              <span className="tile-name">{draft.title}</span>
              <span className="tile-line">
                Version {last.n}
                {last.verdict && `, you said ${said(last)}`}
                {draft === current && ", on screen"}
              </span>
            </a>
          );
        })}
      </div>
    </section>
  );
}

function Looking({
  drafts,
  draft,
  version,
}: {
  readonly drafts: readonly Draft[];
  readonly draft: Draft;
  readonly version: Version;
}) {
  const timeRef = useRef(0);
  const playFromRef = useRef<((seconds: number) => void) | null>(null);
  const at = draft.versions.indexOf(version);
  const previous = draft.versions[at - 1];
  const next = drafts.find((one) => one !== draft && isWaiting(one));

  useEffect(() => {
    const press = (event: KeyboardEvent) => {
      if ((event.target as Element).matches?.("input, textarea")) return;
      const step = { "[": -1, "]": 1 }[event.key];
      if (step)
        document
          .querySelectorAll<HTMLElement>(".versions a")
          [at + step]?.click();
    };
    addEventListener("keydown", press);
    return () => removeEventListener("keydown", press);
  }, [at]);

  return (
    <>
      <div className="review-head">
        <div>
          <h1>{draft.title}</h1>
          <p>
            {DAY.format(
              new Date(version.made.replace(/(\d\d)(\d\d)$/, "$1:$2")),
            )}
          </p>
        </div>
        <Versions draft={draft} current={version} />
      </div>
      <div className="review-meaning">
        <p>
          <b>What it is</b> {version.what}
        </p>
        <p>
          <b>What it is for</b> {version.why}
        </p>
      </div>
      <FilmPlayer
        key={draft.id}
        src={version.url}
        title={draft.title}
        clip={draft.clip}
        clipName={draft.beside ?? undefined}
        fps={version.fps}
        timeRef={timeRef}
        playFromRef={playFromRef}
      />
      <div className="review-below">
        <p className="review-question">
          <b>What to judge</b>{" "}
          <Note
            text={version.judge}
            playFrom={(seconds) => playFromRef.current?.(seconds)}
          />
        </p>
        <div className="review-answer">
          <Judge
            key={`${draft.id}/${version.n}`}
            title={draft.title}
            version={version.n}
            given={version.verdict}
            seconds={timeRef}
          />
          {version.verdict && next && (
            <Button asChild variant="brand" size="lg" className="review-next">
              <a href={addressOf(next)}>Next one waiting: {next.title}</a>
            </Button>
          )}
        </div>
        <div className="review-look">
          {version.told && <Strangers told={version.told} />}
          {previous?.verdict && (
            <p>
              <b>You said of version {previous.n}</b> {said(previous)}
              {previous.verdict.note && `, “${previous.verdict.note}”`}
            </p>
          )}
        </div>
      </div>
    </>
  );
}

function usePinned(
  draft: Draft | undefined,
  asked: number,
): Version | undefined {
  const [pinned, setPinned] = useState<{ id: string; n: number } | null>(null);
  const last = draft && newest(draft);
  useEffect(() => {
    if (draft && last && pinned?.id !== draft.id)
      setPinned({ id: draft.id, n: last.n });
  }, [draft, last, pinned]);
  const n = asked || (pinned?.id === draft?.id ? pinned?.n : undefined);
  return draft?.versions.find((one) => one.n === n) ?? last;
}

export function ReviewPage() {
  const address = useAddress();
  const { drafts, failure } = useDrafts();
  const [first, setFirst] = useState<string | null>(null);
  const asked = new URL(address, location.origin).searchParams;
  const id = asked.get("draft") ?? first;
  const named = drafts?.find((one) => one.id === id);
  const draft = named ?? drafts?.find(isWaiting) ?? drafts?.[0];
  const version = usePinned(draft, named ? Number(asked.get("v")) : 0);
  const gone = asked.has("draft") && drafts !== null && !named;

  useEffect(() => {
    if (!asked.has("draft") && draft && first === null) setFirst(draft.id);
  });

  return (
    <main className="review">
      {failure && (
        <p className="review-notice" role="alert">
          Review does not answer: {failure}
        </p>
      )}
      {gone && (
        <p className="review-notice" role="status">
          That draft is gone. {draft && "Here is the next one."}
        </p>
      )}
      {drafts && !draft && (
        <div className="review-empty">
          <h1>Nothing to judge</h1>
          <p>New drafts appear here by themselves.</p>
        </div>
      )}
      {drafts && draft && version && (
        <>
          <Looking drafts={drafts} draft={draft} version={version} />
          <div className="review-shelves">
            <Shelf
              title="Waiting for you"
              drafts={drafts.filter(isWaiting)}
              current={draft}
            />
            <Shelf
              title="Already judged"
              drafts={drafts.filter((one) => !isWaiting(one))}
              current={draft}
            />
          </div>
        </>
      )}
    </main>
  );
}
