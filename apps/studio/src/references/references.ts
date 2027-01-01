import list from "../../../../packages/film-assets/references/list.json";

const covers = import.meta.glob<string>(
  "../../../../packages/film-assets/references/styles/*.jpg",
  { eager: true, query: "?url", import: "default" },
);

export const SECTIONS = list.sections;
export const STYLES = list.styles;

export function styleCover(id: string): string {
  return covers[
    `../../../../packages/film-assets/references/styles/${id}.jpg`
  ]!;
}
