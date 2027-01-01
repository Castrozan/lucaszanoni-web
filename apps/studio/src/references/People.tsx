import { Button } from "@platform/design-system";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { SECTIONS, STYLES, styleCover } from "./references";
import "./references.css";

interface Widgets {
  readonly createTweet: (
    id: string,
    target: HTMLElement,
    options: Record<string, string | boolean>,
  ) => Promise<HTMLElement | undefined>;
}

declare global {
  interface Window {
    twttr?: { readonly widgets: Widgets };
  }
}

const STEP = 12;
const ON_X = "styles-gallery";

let player: Promise<Widgets> | undefined;

function loadPlayer(): Promise<Widgets> {
  player ??= new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://platform.twitter.com/widgets.js";
    script.async = true;
    script.onload = () =>
      window.twttr
        ? resolve(window.twttr.widgets)
        : reject(new Error("X's player did not start"));
    script.onerror = () => reject(new Error("X's player did not load"));
    document.head.append(script);
  });
  return player;
}

function Post({ id }: { readonly id: string }) {
  const place = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"waiting" | "shown" | "gone">("waiting");

  useEffect(() => {
    const target = place.current!;
    let left = false;
    const watcher = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        watcher.disconnect();
        loadPlayer()
          .then((widgets) =>
            left
              ? undefined
              : widgets.createTweet(id, target, {
                  theme: "dark",
                  dnt: true,
                  conversation: "none",
                }),
          )
          .then((shown) => {
            if (!left) setState(shown ? "shown" : "gone");
          })
          .catch(() => {
            if (!left) setState("gone");
          });
      },
      { rootMargin: "400px" },
    );
    watcher.observe(target);
    return () => {
      left = true;
      watcher.disconnect();
      target.replaceChildren();
    };
  }, [id]);

  return (
    <div className="post" data-state={state}>
      <div ref={place} />
      {state !== "shown" && (
        <a href={`https://x.com/i/status/${id}`}>
          {state === "gone" ? "Watch this one on X" : "Loading from X"}
        </a>
      )}
    </div>
  );
}

function Styles() {
  return (
    <>
      <p className="lead">
        Small films made only with code, by{" "}
        <a href="https://github.com/lemomo-ai/lemo-opuscar">Lemo Opuscar</a>{" "}
        (lemomo-ai, MIT).
      </p>
      <div className="rows">
        {STYLES.map((style) => (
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
    </>
  );
}

export function References() {
  const [open, setOpen] = useState(() => {
    const asked = location.hash.slice(1);
    return asked === ON_X || SECTIONS.some((one) => one.id === asked)
      ? asked
      : ON_X;
  });
  const [count, setCount] = useState(STEP);
  const section = SECTIONS.find((one) => one.id === open);
  const choose = (id: string) => {
    setOpen(id);
    setCount(STEP);
    history.replaceState(null, "", `#${id}`);
  };
  const kinds = [
    { id: ON_X, name: "Styles in code", size: STYLES.length },
    ...SECTIONS.map(({ id, name, posts }) => ({
      id,
      name,
      size: posts.length,
    })),
  ];
  return (
    <section id="references" className="references">
      <h2>Who I learn from</h2>
      <p className="lead">
        Other people made these. Posts play from X, under their authors’ names.
      </p>
      <div className="kinds" role="group" aria-label="Kinds">
        {kinds.map((kind) => (
          <Button
            key={kind.id}
            type="button"
            variant={kind.id === open ? "brand" : "terminal"}
            size="lg"
            aria-pressed={kind.id === open}
            onClick={() => choose(kind.id)}
          >
            {kind.name} {kind.size}
          </Button>
        ))}
      </div>
      {section ? (
        <>
          <div className="posts">
            {section.posts.slice(0, count).map((id) => (
              <Post key={id} id={id} />
            ))}
          </div>
          {count < section.posts.length && (
            <Button
              type="button"
              variant="terminal"
              size="lg"
              onClick={() => setCount(count + STEP)}
            >
              Show {Math.min(STEP, section.posts.length - count)} more
            </Button>
          )}
        </>
      ) : (
        <Styles />
      )}
    </section>
  );
}
