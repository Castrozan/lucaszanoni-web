import { useEffect, useRef, useState } from "react";
import { Page } from "../Page";
import { SECTIONS, STYLES } from "./references";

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
const BUTTON =
  "min-h-11 cursor-pointer border px-4 font-mono text-[13px] transition-colors focus-visible:outline-2 focus-visible:outline-primary";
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
    <div className="mb-4 break-inside-avoid">
      <div
        ref={place}
        className={`[color-scheme:light] [&_.twitter-tweet]:!my-0 ${state === "waiting" ? "min-h-[320px] bg-surface" : ""}`}
      />
      {state !== "shown" && (
        <a
          href={`https://x.com/i/status/${id}`}
          className="block bg-surface p-4 text-[13px] text-muted-foreground hover:text-primary"
        >
          {state === "gone" ? "Watch this one on X" : "Loading from X"}
        </a>
      )}
    </div>
  );
}

export function ReferencesPage() {
  const styles = "styles-gallery";
  const [open, setOpen] = useState(() => {
    const asked = location.hash.slice(1);
    return asked === styles || SECTIONS.some((one) => one.id === asked)
      ? asked
      : SECTIONS[0]!.id;
  });
  const [count, setCount] = useState(STEP);
  const section = SECTIONS.find((one) => one.id === open);
  const choose = (id: string) => {
    setOpen(id);
    setCount(STEP);
    history.replaceState(null, "", `#${id}`);
  };
  const tabs = [
    ...SECTIONS.map((one) => ({
      id: one.id,
      name: one.name,
      size: one.posts.length,
    })),
    { id: styles, name: "Code-only styles", size: STYLES.length },
  ];

  return (
    <Page
      here="References"
      title="What I learn from"
      intro="Other people made these. The posts play from X, under their authors' names. The style demos open on their own site."
    >
      <div
        className="mb-6 flex flex-wrap gap-2"
        role="group"
        aria-label="Kinds of reference"
      >
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            aria-pressed={tab.id === open}
            onClick={() => choose(tab.id)}
            className={`${BUTTON} ${tab.id === open ? "border-primary bg-primary text-background" : "border-border bg-transparent text-foreground hover:border-primary"}`}
          >
            {tab.name} {tab.size}
          </button>
        ))}
      </div>
      {section ? (
        <>
          <div className="columns-1 gap-4 md:columns-2 xl:columns-3">
            {section.posts.slice(0, count).map((id) => (
              <Post key={id} id={id} />
            ))}
          </div>
          {count < section.posts.length && (
            <button
              type="button"
              onClick={() => setCount(count + STEP)}
              className={`${BUTTON} mt-4 border-primary bg-transparent text-primary`}
            >
              Show {Math.min(STEP, section.posts.length - count)} more
            </button>
          )}
        </>
      ) : (
        <Styles />
      )}
    </Page>
  );
}

const pictures = import.meta.glob<string>(
  "../../../../packages/film-assets/references/styles/*.jpg",
  { eager: true, query: "?url", import: "default" },
);

function Styles() {
  return (
    <>
      <p className="m-0 mb-6 text-[14px] text-muted-foreground">
        From{" "}
        <a
          className="text-foreground underline decoration-primary underline-offset-4"
          href="https://github.com/lemomo-ai/lemo-opuscar"
        >
          Lemo Opuscar
        </a>{" "}
        by lemomo-ai, MIT.
      </p>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
        {STYLES.map((style) => (
          <a
            key={style.id}
            href={style.link}
            className="block text-[13px] text-muted-foreground no-underline hover:text-primary"
          >
            <img
              src={
                pictures[
                  `../../../../packages/film-assets/references/styles/${style.id}.jpg`
                ]
              }
              alt=""
              loading="lazy"
              className="block aspect-video w-full object-cover"
            />
            <span className="block py-2">{style.name}</span>
          </a>
        ))}
      </div>
    </>
  );
}
