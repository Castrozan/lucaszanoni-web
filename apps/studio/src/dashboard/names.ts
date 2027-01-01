import type { OpenSession } from "./board";

const TYPES: Record<string, string> = {
  "anime-drama": "Anime",
  "anime-action": "Fights",
  text: "Text",
  characters: "3D",
  explainer: "Explainers",
  product: "Adverts",
  places: "Places",
  nature: "Nature",
  people: "People",
  tape: "Camcorder",
  drawn: "Drawn",
  worlds: "Rides",
};

export const typeName = (id: string, name: string) =>
  TYPES[id] ?? name.split(/[ ,]/)[0]!;

export function sessionName({ brief, folder }: OpenSession): string {
  const from = brief?.split("/").at(-2) ?? folder;
  const words = from.replaceAll("-", " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
}

export const isFocus = (session: OpenSession, focus: string | undefined) =>
  !!focus?.toLowerCase().includes(sessionName(session).toLowerCase());
