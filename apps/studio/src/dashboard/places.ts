import type { Film, Ranking } from "./board";

const BASE = import.meta.env.BASE_URL;

export const BOARD = `${BASE}dashboard`;
export const REVIEW = `${BASE}review`;

export const slug = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

export type Place =
  | "type"
  | "session"
  | "film"
  | "model"
  | "next"
  | "answer"
  | "liked"
  | "speed"
  | "models"
  | "credits";

export const to = (place: Place, ...ids: readonly string[]) =>
  [BOARD, place, ...ids].join("/");

export const filmKey = (film: Film) => film.id ?? slug(film.title);

export const toFilm = (film: Film) => to("film", filmKey(film));

export const toWay = (row: Ranking, way: string) =>
  to("type", row.id, slug(way));

export const toDraft = (id: string) => `${REVIEW}?draft=${id}`;

export const toSource = (file: string) =>
  `${BOARD}/source?file=${encodeURIComponent(file)}`;

export const toWords = (from: string) =>
  /^[0-9a-f]{8}/.test(from)
    ? `${BOARD}/source?from=${encodeURIComponent(from)}`
    : toSource(
        from.startsWith("sessions/")
          ? from.split(" ")[0]!
          : "sessions/dashboard/films-made.json",
      );
