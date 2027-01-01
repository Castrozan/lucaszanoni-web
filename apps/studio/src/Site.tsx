import {
  lazy,
  Suspense,
  useEffect,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { ASSETS, LEAD, type Asset, type Look } from "./assets";
import { Films } from "./Films";
import { LearningPage } from "./learning/LearningPage";
import { useAddress } from "./router";

const Local = import.meta.env.DEV ? lazy(() => import("./review/Local")) : null;
const Waiting = import.meta.env.DEV
  ? lazy(() => import("./review/Waiting"))
  : null;

const BASE = import.meta.env.BASE_URL;
const PLACES: Record<string, string> = {
  standing: "how",
  references: "references",
  pictures: "pictures",
  play: "play",
};
const MOST_COLOUR = 0.085;

function wear(look: Look): CSSProperties {
  const [hue, chroma] = look.main;
  const [secondHue, secondChroma] = look.second;
  return {
    "--hue": hue,
    "--chroma": Math.min(chroma, MOST_COLOUR),
    "--second-hue": secondChroma > 0.01 ? secondHue : hue,
  } as CSSProperties;
}

function Header({ here }: { readonly here: string }) {
  const place = (to: string, name: string, at: string) => (
    <a href={`${BASE}${to}`} aria-current={here === at ? "page" : undefined}>
      {name}
    </a>
  );
  return (
    <header className="header">
      <p className="header-who">
        <a href="/">Lucas Zanoni</a> makes short films, mostly by writing code.
      </p>
      <nav aria-label="Places">
        {place("", "Films", "films")}
        {place("standing", "How it’s going", "learning")}
        {Waiting && (
          <Suspense>
            <Waiting here={here === "review"} />
          </Suspense>
        )}
      </nav>
    </header>
  );
}

function useScrollTo(id: string): void {
  const [place] = useState(() => PLACES[id] ?? location.hash.slice(1));
  useEffect(() => {
    if (!place || place === "how") return;
    document.getElementById(place)?.scrollIntoView();
  }, [place]);
}

function Body({
  look,
  title,
  here,
  children,
}: {
  readonly look: Look | null;
  readonly title: string;
  readonly here: string;
  readonly children: ReactNode;
}) {
  useEffect(() => {
    document.title = title
      ? `${title} | Lucas Zanoni, films`
      : "Lucas Zanoni, films";
  }, [title]);
  return (
    <div
      className="site"
      data-neutral={!look || undefined}
      style={look ? wear(look) : undefined}
    >
      <Header here={here} />
      {children}
      <footer className="footer">
        <a href="/">lucaszanoni.com</a>
        <a href="https://github.com/Castrozan/lucaszanoni-web">The code</a>
      </footer>
    </div>
  );
}

function filmsAt(id: string): {
  asset: Asset;
  home: boolean;
  missing: boolean;
} {
  const asset = ASSETS.find((one) => one.id === id);
  const known = id === "" || id === "index.html" || id in PLACES;
  return { asset: asset ?? LEAD, home: !asset, missing: !asset && !known };
}

export function Site() {
  useAddress();
  const id = location.pathname.slice(BASE.length).replace(/\/$/, "");
  useScrollTo(id);

  if (Local && (id === "review" || id === "clip"))
    return (
      <Body look={null} title={id === "review" ? "Review" : "Clip"} here={id}>
        <Suspense>
          <Local page={id} />
        </Suspense>
      </Body>
    );
  if (id === "standing" || id === "references")
    return (
      <Body look={LEAD.look} title="How it’s going" here="learning">
        <LearningPage />
      </Body>
    );
  const { asset, home, missing } = filmsAt(id);
  return (
    <Body look={asset.look} title={home ? "" : asset.title} here="films">
      <Films asset={asset} home={home} missing={missing} />
    </Body>
  );
}
