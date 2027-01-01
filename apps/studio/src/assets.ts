export interface Credit {
  readonly what: string;
  readonly who: string;
  readonly link?: string;
  readonly licence?: string;
  readonly licenceLink?: string;
}

interface StageAbout {
  readonly name: string;
  readonly picture: string;
}

export interface Stage extends StageAbout {
  readonly src: string;
}

interface About {
  readonly order: number;
  readonly title: string;
  readonly kind: string;
  readonly line: string;
  readonly hint: string;
  readonly made: string;
  readonly credits: readonly Credit[];
  readonly learned?: string;
  readonly plays?: boolean;
  readonly stages?: readonly StageAbout[];
}

type Colour = readonly [hue: number, chroma: number];

export interface Look {
  readonly ratio: number;
  readonly columns?: number;
  readonly rows?: number;
  readonly main: Colour;
  readonly second: Colour;
}

export interface Asset extends Omit<About, "stages"> {
  readonly id: string;
  readonly live: boolean;
  readonly cover: string;
  readonly curtain: string;
  readonly frames?: string;
  readonly film?: string;
  readonly href: string;
  readonly look: Look;
  readonly stages: readonly Stage[];
}

const HOME = "../../../packages/film-assets/";
const abouts = import.meta.glob<About>(
  [
    "../../../packages/film-assets/*/about.json",
    "!../../../packages/film-assets/draft-*/about.json",
  ],
  { eager: true, import: "default" },
);
const looks = import.meta.glob<Look>(
  "../../../packages/film-assets/*/look.json",
  { eager: true, import: "default" },
);
const pictures = import.meta.glob<string>(
  "../../../packages/film-assets/*/{poster,cover,frames}.jpg",
  { eager: true, query: "?url", import: "default" },
);
const curtains = import.meta.glob<string>(
  "../../../packages/film-assets/*/curtain.png",
  { eager: true, query: "?url", import: "default" },
);
const films = import.meta.glob<string>(
  [
    "../../../packages/film-assets/*/film.mp4",
    "!../../../packages/film-assets/draft-*/film.mp4",
  ],
  { eager: true, query: "?url", import: "default" },
);
const stagePictures = import.meta.glob<string>(
  "../../../packages/film-assets/*/stages/*.jpg",
  { eager: true, query: "?url", import: "default" },
);
const live = import.meta.glob("../../../packages/film-assets/*/stage.ts");

function need<T>(found: T | undefined, id: string, file: string): T {
  if (found) return found;
  throw new Error(
    `packages/film-assets/${id} has no ${file}: run look.py on it`,
  );
}

function stagesOf(id: string, listed: readonly StageAbout[]): Stage[] {
  return listed.map((stage) => {
    const file = `stages/${stage.picture}`;
    return {
      ...stage,
      src: need(stagePictures[`${HOME}${id}/${file}`], id, file),
    };
  });
}

export const ASSETS: readonly Asset[] = Object.entries(abouts)
  .map(([path, about]) => {
    const id = path.slice(HOME.length, -"/about.json".length);
    const at = `${HOME}${id}/`;
    const isLive = `${at}stage.ts` in live;
    return {
      ...about,
      id,
      live: isLive,
      look: need(looks[`${at}look.json`], id, "look.json"),
      curtain: need(curtains[`${at}curtain.png`], id, "curtain.png"),
      cover: need(
        pictures[`${at}cover.jpg`] ?? pictures[`${at}poster.jpg`],
        id,
        "cover.jpg",
      ),
      frames: pictures[`${at}frames.jpg`],
      film: films[`${at}film.mp4`],
      href: `${import.meta.env.BASE_URL}${id}`,
      stages: stagesOf(id, about.stages ?? []),
    };
  })
  .sort((a, b) => a.order - b.order);

const isFilm = (asset: Asset) => !asset.live || asset.plays === true;

export const FILMS = ASSETS.filter(isFilm);
export const LIVE = ASSETS.filter((asset) => !isFilm(asset));
export const LEAD = FILMS[0]!;
