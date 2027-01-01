import { lazy, Suspense, useEffect, useState, type ReactNode } from "react";
import { BottomStatusBar } from "@platform/design-system/status-bar";
import { ASSETS, LEAD, type Asset } from "./assets";
import { Films } from "./Films";
import { LearningPage } from "./learning/LearningPage";
import { PicturePage } from "./library/PicturePage";
import { PICTURES } from "./library/Pictures";
import { useAddress } from "./router";

const Local = import.meta.env.DEV ? lazy(() => import("./review/Local")) : null;
const Waiting = import.meta.env.DEV
  ? lazy(() => import("./review/Waiting"))
  : null;

const LOCAL_TITLES: Record<string, string> = import.meta.env.DEV
  ? { dashboard: "Dashboard", review: "Review", clip: "Clip" }
  : {};
const BASE = import.meta.env.BASE_URL;
const PLACES: Record<string, string> = {
  standing: "how",
  references: "references",
  pictures: "pictures",
  play: "play",
};
function Header({ here }: { readonly here: string }) {
  const place = (to: string, name: string, at: string) => (
    <a href={`${BASE}${to}`} aria-current={here === at ? "page" : undefined}>
      {name}
    </a>
  );
  return (
    <header className="header">
      <p>
        <a href="/">Lucaszanoni</a>
        <span aria-hidden="true">/</span>
        <a href={BASE}>Studio</a>
      </p>
      <nav aria-label="Places">
        {place("", "Films", "films")}
        {place("standing", "How it’s going", "learning")}
        {Waiting && (
          <Suspense>
            <Waiting here={here} />
          </Suspense>
        )}
      </nav>
    </header>
  );
}

function Bar({ here }: { readonly here: string }) {
  const place = (id: string, to: string, label: string) => ({
    kind: "link" as const,
    id,
    label,
    href: `${BASE}${to}`,
    isActive: here === id,
  });
  return (
    <BottomStatusBar
      registerSessionKeybind={false}
      model={{
        sessionLabel: "Studio",
        windows: [
          place("films", "", "Films"),
          place("learning", "standing", "How it’s going"),
          ...(Local
            ? [
                place("dashboard", "dashboard", "Dashboard"),
                place("review", "review", "Review"),
              ]
            : []),
        ],
      }}
    />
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
  title,
  here,
  children,
}: {
  readonly title: string | null;
  readonly here: string;
  readonly children: ReactNode;
}) {
  useEffect(() => {
    if (title === null) return;
    document.title = title
      ? `${title} | Lucas Zanoni, films`
      : "Lucas Zanoni, films";
  }, [title]);
  return (
    <div className="site">
      <Header here={here} />
      {children}
      <footer className="footer">
        <a href="/">lucaszanoni.com</a>
        <a href="https://github.com/Castrozan/lucaszanoni-web">The code</a>
      </footer>
      <Bar here={here} />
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

  const [local = "", ...rest] = id.split("/");
  if (Local && LOCAL_TITLES[local])
    return (
      <Body
        title={local === "dashboard" ? null : LOCAL_TITLES[local]!}
        here={local}
      >
        <Suspense>
          <Local page={local} rest={rest} />
        </Suspense>
      </Body>
    );
  if (id === "standing" || id === "references")
    return (
      <Body title="How it’s going" here="learning">
        <LearningPage />
      </Body>
    );
  const picture = PICTURES.find((one) => id === `pictures/${one.id}`);
  if (picture)
    return (
      <Body title={picture.name} here="films">
        <PicturePage picture={picture} />
      </Body>
    );
  const { asset, home, missing } = filmsAt(id);
  return (
    <Body title={home ? "" : asset.title} here="films">
      <Films asset={asset} home={home} missing={missing} />
    </Body>
  );
}
