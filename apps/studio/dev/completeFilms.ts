import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import type { Plugin } from "vite";

const HOME = fileURLToPath(
  new URL("../../../packages/film-assets/", import.meta.url),
);

function missingFrom(id: string): string[] {
  const has = (file: string) => existsSync(join(HOME, id, file));
  const about = JSON.parse(
    readFileSync(join(HOME, id, "about.json"), "utf8"),
  ) as { stages?: { picture: string }[] };
  const missing = [
    "look.json",
    "curtain.png",
    ...(about.stages ?? []).map(({ picture }) => `stages/${picture}`),
  ].filter((file) => !has(file));
  if (!has("cover.jpg") && !has("poster.jpg")) missing.push("cover.jpg");
  if (!has("film.mp4") && !has("stage.ts")) missing.push("film.mp4");
  return missing;
}

export function completeFilms(): Plugin {
  return {
    name: "complete-films",
    apply: "build",
    buildStart() {
      const incomplete = readdirSync(HOME)
        .filter(
          (id) =>
            !id.startsWith("draft-") &&
            existsSync(join(HOME, id, "about.json")),
        )
        .map((id) => ({ id, missing: missingFrom(id) }))
        .filter(({ missing }) => missing.length > 0)
        .map(({ id, missing }) => `${id} has no ${missing.join(", ")}`);
      if (incomplete.length > 0) {
        this.error(
          `One incomplete film empties the whole studio. In packages/film-assets, ${incomplete.join("; ")}. look.py draws the look, curtain and cover.`,
        );
      }
    },
  };
}
