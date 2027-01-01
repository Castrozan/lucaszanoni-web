export interface Credit {
  readonly what: string;
  readonly who: string;
  readonly link?: string;
  readonly licence?: string;
  readonly licenceLink?: string;
}

interface About {
  readonly order: number;
  readonly title: string;
  readonly kind: string;
  readonly line: string;
  readonly hint: string;
  readonly made: string;
  readonly credits: readonly Credit[];
}

export interface Asset extends About {
  readonly id: string;
  readonly live: boolean;
  readonly poster: string;
  readonly href: string;
}

const HOME = "../../../packages/film-assets/";
const abouts = import.meta.glob<About>(
  [
    "../../../packages/film-assets/*/about.json",
    "!../../../packages/film-assets/draft-*/about.json",
  ],
  { eager: true, import: "default" },
);
const posters = import.meta.glob<string>(
  "../../../packages/film-assets/*/poster.jpg",
  { eager: true, query: "?url", import: "default" },
);
const stages = import.meta.glob("../../../packages/film-assets/*/stage.ts");

export const ASSETS: readonly Asset[] = Object.entries(abouts)
  .map(([path, about]) => {
    const id = path.slice(HOME.length, -"/about.json".length);
    const poster = posters[`${HOME}${id}/poster.jpg`];
    if (!poster)
      throw new Error(`packages/film-assets/${id} has no poster.jpg`);
    return {
      ...about,
      id,
      poster,
      live: `${HOME}${id}/stage.ts` in stages,
      href: `${import.meta.env.BASE_URL}${id}`,
    };
  })
  .sort((a, b) => Number(a.live) - Number(b.live) || a.order - b.order);
