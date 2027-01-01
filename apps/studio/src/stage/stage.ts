import { paletteToCssVariables, THEME_PALETTES } from "@platform/design-system";
import "@fontsource/ibm-plex-mono/400.css";
import "./stage.css";
import { openRoom, type Stage } from "@platform/film-assets/kit/room";

Object.entries(paletteToCssVariables(THEME_PALETTES.dark)).forEach(
  ([name, value]) => document.documentElement.style.setProperty(name, value),
);

const stages = import.meta.glob<{ default: Stage }>(
  "../../../../packages/film-assets/*/stage.ts",
);
const films = import.meta.glob<string>(
  "../../../../packages/film-assets/*/film.mp4",
  { query: "?url", import: "default" },
);

const box = document.getElementById("box")!,
  bar = document.getElementById("bar")!,
  wait = document.getElementById("wait")!;
const name = new URLSearchParams(location.search).get("asset") ?? "";
const find = <T>(all: Record<string, T>, file: string): T | undefined =>
  all[`../../../../packages/film-assets/${name}/${file}`];

async function playFilm(): Promise<boolean> {
  const film = find(films, "film.mp4");
  if (!film) return false;
  const video = document.createElement("video");
  Object.assign(video, {
    src: await film(),
    controls: true,
    playsInline: true,
    loop: true,
  });
  box.replaceChildren(video);
  bar.replaceChildren();
  return true;
}

async function open(): Promise<void> {
  const stage = find(stages, "stage.ts");
  if (stage) await (await stage()).default(openRoom(box, bar));
  else if (!(await playFilm()))
    throw new Error(`nothing here is called "${name}"`);
}

setTimeout(() => {
  open().then(
    () => {
      wait.hidden = true;
      document.body.dataset.ready = "live";
    },
    async (error: Error) => {
      console.error(error);
      if (await playFilm()) wait.hidden = true;
      else
        wait.textContent =
          "This browser could not draw it live. A newer browser or a computer should.";
      document.body.dataset.ready = "failed";
    },
  );
}, 50);
