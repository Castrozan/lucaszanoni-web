import { ISAURA, REN } from "./cast.mjs";

const INK = "#0d1024";
const effects = {
  water: { fill: "#b4c6f6", shade: "#6d80cc", ink: "#1b2152" },
  mist: { fill: "#b9c4ec", shade: "#6f7cc0", ink: "#262c66" },
  spark: { core: "#fffbe0", edge: "#ff9a2f" },
  slash: { core: "#fff6d8", edge: "#ffb43c", trail: "#ff6a2a" },
  fanSlash: { core: "#ffffff", edge: "#ff9ad2", trail: "#a23aa0" },
  shard: { fill: "#d6ecff", shade: "#7fa6dc", rim: "#ffffff", ink: INK },
  burst: { core: "#fffdf0", edge: "#ffc02e", far: "#ff4a3d" },
};
const DARK = ["cloth", "trouser", "boot", "cape", "hair", "metal", "lantern"];
const flatten = (value, name, paper, black) => {
  if (Array.isArray(value) || typeof value === "number") return value;
  if (value?.fill) return DARK.includes(name) ? { ...value, fill: black, shade: black, rim: paper, ink: paper, shine: paper } : { ...value, fill: paper, shade: paper, rim: paper, ink: black };
  if (typeof value === "string") return value.startsWith("#") ? (name === "trim" ? paper : black) : value;
  return Object.fromEntries(Object.entries(value).map(([key, inner]) => [key, flatten(inner, key, paper, black)]));
};
const inked = (paper, black, accent) => ({
  cast: { ren: flatten(REN, "ren", paper, black), isaura: flatten(ISAURA, "isaura", paper, black) },
  effects: {
    water: { fill: paper, shade: paper, ink: black }, mist: { fill: paper, shade: black, ink: black }, spark: { core: black, edge: accent },
    slash: { core: accent, edge: accent, trail: black }, fanSlash: { core: accent, edge: accent, trail: black },
    shard: { fill: paper, shade: black, rim: paper, ink: black }, burst: { core: paper, edge: accent, far: black }, flat: true,
  },
  paper, black, accent, flat: true,
});

export const PALETTES = {
  night: { cast: { ren: REN, isaura: ISAURA }, effects },
  ink: inked("#fffdf6", "#0b0713", "#ff7a1f"),
  negative: inked("#0b0713", "#fffdf6", "#ff7a1f"),
};
