import { FilmPlayer } from "../FilmPlayer";
import { useAddress } from "../router";
import { mediaOf, useClips } from "./clips";

export function ClipPage() {
  const address = useAddress();
  const { clips, failure } = useClips();
  const key = new URL(address, location.origin).searchParams.get("key");
  const clip = clips?.find((one) => one.key === key);
  if (!clip)
    return (
      <main className="clip">
        <p role="status">
          {failure
            ? `The private library does not answer: ${failure}`
            : clips
              ? "That clip is not in the library."
              : "Opening the clip"}
        </p>
      </main>
    );
  return (
    <main className="clip">
      <FilmPlayer
        key={clip.key}
        src={mediaOf("film", clip.key)}
        title={clip.name}
        poster={mediaOf("poster", clip.key)}
      />
      <div className="caption">
        <h1>{clip.name}</h1>
        <div className="clip-words">
          {clip.said && <p>You said: {clip.said}</p>}
          <p>{clip.text}</p>
          <p className="clip-from">
            {clip.date}{" "}
            {clip.source?.startsWith("http") && (
              <a href={clip.source}>See it where it was posted</a>
            )}
          </p>
        </div>
      </div>
    </main>
  );
}
