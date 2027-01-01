import { useState } from "react";
import { ASSETS } from "../assets";
import { FilmPlayer } from "../FilmPlayer";
import type { Best } from "./board";
import { filmAt, proofOf, sourceAt } from "./useBoard";

const assetOf = (id: string) => ASSETS.find((asset) => asset.id === id);

export function BestOnes({ best }: { readonly best: readonly Best[] }) {
  const [playing, setPlaying] = useState<string | null>(null);
  return (
    <section className="board-best">
      <h2>The best ones</h2>
      <p>
        In the order of{" "}
        <a href={sourceAt("sessions/showcase/films.json")} target="_blank">
          the website’s list
        </a>
        , which follows your verdicts.
      </p>
      <ol>
        {best.map(({ id, file, said }) => {
          const asset = assetOf(id);
          const title = asset?.title ?? id;
          return (
            <li key={id} data-playing={playing === id || undefined}>
              {playing === id ? (
                <FilmPlayer
                  src={filmAt(file)}
                  title={title}
                  poster={asset?.cover}
                  autoPlay
                />
              ) : (
                <button
                  type="button"
                  aria-label={`Play ${title}`}
                  onClick={() => setPlaying(id)}
                >
                  {asset && <img src={asset.cover} alt="" loading="lazy" />}
                </button>
              )}
              <h3>
                <a href={`${import.meta.env.BASE_URL}${id}`}>{title}</a>
              </h3>
              {said?.words && (
                <p>
                  <a href={proofOf(said.from)} target="_blank">
                    “{said.words}”
                  </a>
                </p>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
