import { Button } from "@platform/design-system";
import { useMemo, useState, type CSSProperties } from "react";
import { matches } from "../library/find";
import { mediaOf, pageOf, useClips, type Clip } from "./clips";

const STEP = 24;

const wordsIn = ({ name, text, seen, said, key }: Clip) =>
  [name, text, seen, said, key].join(" ");

function Group({
  title,
  clips,
}: {
  readonly title: string;
  readonly clips: readonly Clip[];
}) {
  const [count, setCount] = useState(STEP);
  if (clips.length === 0) return null;
  return (
    <section>
      <h2>
        {title} <span className="found-count">{clips.length}</span>
      </h2>
      <div className="rows">
        {clips.slice(0, count).map((clip) => (
          <a
            key={clip.key}
            className="tile"
            href={pageOf(clip.key)}
            style={{ "--r": clip.ratio } as CSSProperties}
          >
            <span className="tile-picture">
              <img src={mediaOf("poster", clip.key)} alt="" loading="lazy" />
            </span>
            <span className="tile-name">{clip.name}</span>
            <span className="tile-line found-text">
              {clip.said || clip.text}
            </span>
          </a>
        ))}
      </div>
      {count < clips.length && (
        <Button
          type="button"
          variant="terminal"
          size="lg"
          onClick={() => setCount(count + STEP)}
        >
          Show {Math.min(STEP, clips.length - count)} more
        </Button>
      )}
    </section>
  );
}

export default function FoundClips({
  words,
}: {
  readonly words: readonly string[];
}) {
  const { clips, failure } = useClips();
  const found = useMemo(
    () => clips?.filter((clip) => matches(wordsIn(clip), words)) ?? [],
    [clips, words],
  );
  if (failure)
    return <p role="alert">The private library does not answer: {failure}</p>;
  if (!clips) return <p role="status">Looking in your private library</p>;
  const ours = found.filter((clip) => clip.group !== "references");
  const saved = found.filter((clip) => clip.group === "references");
  return (
    <>
      <Group title="Your trials, only on this Mac" clips={ours} />
      <Group title="Clips you saved, only on this Mac" clips={saved} />
      {found.length === 0 && (
        <p className="lead">No trial or saved clip has these words.</p>
      )}
    </>
  );
}
