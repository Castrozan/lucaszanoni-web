import list from "../../../../packages/film-assets/references/list.json";

export const SECTIONS = list.sections;
export const STYLES = list.styles;
export const STYLE_COUNT = STYLES.length;
export const POST_COUNT = SECTIONS.reduce(
  (sum, section) => sum + section.posts.length,
  0,
);
