import {
  lazy,
  Suspense,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { FILMS, LIVE, type Asset } from "../assets";
import { STYLES, styleCover } from "../references/references";
import { matches, wordsOf } from "./find";
import { PICTURES, Pictures } from "./Pictures";
import { Tile } from "./Tile";
import "./library.css";

const FoundClips = import.meta.env.DEV
  ? lazy(() => import("../clips/FoundClips"))
  : null;
const BEST = 5;

const say = (asset: Asset) =>
  [
    asset.title,
    asset.kind,
    asset.line,
    asset.made,
    asset.learned,
    ...asset.credits.flatMap(({ what, who }) => [what, who]),
  ].join(" ");

function Find({
  value,
  onChange,
}: {
  readonly value: string;
  readonly onChange: (value: string) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const press = (event: KeyboardEvent) => {
      const typing = (event.target as Element).matches?.("input, textarea");
      if (event.key !== "/" || typing) return;
      event.preventDefault();
      input.current?.focus();
    };
    addEventListener("keydown", press);
    return () => removeEventListener("keydown", press);
  }, []);
  return (
    <input
      ref={input}
      className="find"
      type="search"
      aria-label="Find"
      placeholder={
        FoundClips
          ? "Find any film, clip or character"
          : "Find a film or character"
      }
      value={value}
      onChange={(event) => onChange(event.target.value)}
    />
  );
}

function Rows({
  assets,
  size,
}: {
  readonly assets: readonly Asset[];
  readonly size?: "large";
}) {
  return (
    <div className="rows" data-size={size}>
      {assets.map((asset) => (
        <Tile key={asset.id} asset={asset} withLine={size === "large"} />
      ))}
    </div>
  );
}

function Everything({ films }: { readonly films: readonly Asset[] }) {
  return (
    <>
      <Rows assets={films.slice(0, BEST)} size="large" />
      <Rows assets={films.slice(BEST)} />
      <section id="play">
        <h2>Play with these</h2>
        <p className="lead">
          Not films: your browser draws them while you watch. Touch them.
        </p>
        <Rows assets={LIVE} size="large" />
      </section>
      <section id="pictures">
        <h2>Pictures</h2>
        <p className="lead">
          Drawn by FLUX.3 Image Klein on my own machines. The handwriting on the
          signs was added by code.
        </p>
        <Pictures pictures={PICTURES} />
      </section>
    </>
  );
}

function Found({
  query,
  onClear,
}: {
  readonly query: string;
  readonly onClear: () => void;
}) {
  const words = wordsOf(query);
  const assets = [...FILMS, ...LIVE].filter((one) => matches(say(one), words));
  const pictures = PICTURES.filter((one) => matches(one.name, words));
  const styles = STYLES.filter((one) => matches(one.name, words));
  const nothing = !assets.length && !pictures.length && !styles.length;
  return (
    <div aria-live="polite">
      {nothing && (
        <p className="lead">
          Nothing on the site says “{query.trim()}”.{" "}
          <button type="button" className="button" onClick={onClear}>
            Show everything
          </button>
        </p>
      )}
      {assets.length > 0 && <Rows assets={assets} size="large" />}
      {pictures.length > 0 && (
        <section>
          <h2>Pictures</h2>
          <Pictures pictures={pictures} />
        </section>
      )}
      {styles.length > 0 && (
        <section>
          <h2>Styles by other people</h2>
          <div className="rows">
            {styles.map((style) => (
              <a
                key={style.id}
                className="tile"
                href={style.link}
                style={{ "--r": 16 / 9 } as CSSProperties}
              >
                <span className="tile-picture">
                  <img src={styleCover(style.id)} alt="" loading="lazy" />
                </span>
                <span className="tile-name">{style.name}</span>
              </a>
            ))}
          </div>
        </section>
      )}
      {FoundClips && (
        <Suspense>
          <FoundClips words={words} />
        </Suspense>
      )}
    </div>
  );
}

export function Library({ onStage }: { readonly onStage: string | null }) {
  const [query, setQuery] = useState("");
  const top = useRef<HTMLDivElement>(null);
  const change = (value: string) => {
    if (!query.trim() && value.trim()) top.current?.scrollIntoView();
    setQuery(value);
  };
  return (
    <div className="library" ref={top}>
      <div className="library-head">
        <h2>
          {query.trim()
            ? "Found"
            : onStage
              ? "More films, best first"
              : "All films, best first"}
        </h2>
        <Find value={query} onChange={change} />
      </div>
      {query.trim() ? (
        <Found query={query} onClear={() => setQuery("")} />
      ) : (
        <Everything films={FILMS.filter((one) => one.id !== onStage)} />
      )}
    </div>
  );
}
