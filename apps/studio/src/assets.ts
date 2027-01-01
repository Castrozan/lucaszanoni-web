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
  readonly stages?: readonly StageAbout[];
}

export interface Asset extends Omit<About, "stages"> {
  readonly id: string;
  readonly live: boolean;
  readonly poster: string;
  readonly film?: string;
  readonly href: string;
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
const posters = import.meta.glob<string>(
  "../../../packages/film-assets/*/poster.jpg",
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
const stages = import.meta.glob("../../../packages/film-assets/*/stage.ts");

function stagesOf(id: string, listed: readonly StageAbout[]): Stage[] {
  return listed.map((stage) => {
    const src = stagePictures[`${HOME}${id}/stages/${stage.picture}`];
    if (!src)
      throw new Error(
        `packages/film-assets/${id}/stages has no ${stage.picture}`,
      );
    return { ...stage, src };
  });
}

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
      film: films[`${HOME}${id}/film.mp4`],
      live: `${HOME}${id}/stage.ts` in stages,
      href: `${import.meta.env.BASE_URL}${id}`,
      stages: stagesOf(id, about.stages ?? []),
    };
  })
  .sort((a, b) => Number(a.live) - Number(b.live) || a.order - b.order);
