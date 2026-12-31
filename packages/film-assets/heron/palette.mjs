const heron = {
  robe: { fill: "#34409a", shade: "#1f2362", rim: "#ff9d6b", ink: "#150c26" },
  hakama: { fill: "#f6ead7", shade: "#a98fc0", rim: "#ffd9a0", ink: "#150c26" },
  hat: { fill: "#e9b04f", shade: "#a2553c", rim: "#fff0b8", ink: "#150c26" },
  hatUnder: { fill: "#5a2b3d", shade: "#3a1a33", ink: "#150c26" },
  feather: { fill: "#fff8ee", shade: "#b6a4d0", rim: "#ffdcae", ink: "#150c26" },
  crest: { fill: "#241c46", shade: "#120d28", ink: "#150c26" },
  beak: { fill: "#ffb83d", shade: "#c4552b", rim: "#fff0b0", ink: "#150c26" },
  leg: { fill: "#3f3157", shade: "#251b3c", rim: "#ff9d6b", ink: "#150c26" },
  scarf: { fill: "#f5204f", shade: "#99093f", rim: "#ff8a6a", ink: "#150c26" },
  sash: { fill: "#f5204f", shade: "#99093f", ink: "#150c26" },
  blade: { fill: "#f7fbff", shade: "#8fb0e6", ink: "#150c26" },
  scabbard: { fill: "#251b3c", shade: "#120d28", rim: "#ff9d6b", ink: "#150c26" },
  eye: "#ffd23d",
  pupil: "#150c26",
};
const bell = {
  bronze: { fill: "#2e8c85", shade: "#154a62", rim: "#ffc47e", ink: "#0f0b22" },
  bronzeDark: { fill: "#226a72", shade: "#10384e", rim: "#ffc47e", ink: "#0f0b22" },
  iron: { fill: "#5b4d82", shade: "#33285a", rim: "#ff9f70", ink: "#0f0b22" },
  gold: { fill: "#e2933a", shade: "#8a3a30", rim: "#fff0b0", ink: "#0f0b22" },
  rope: { fill: "#fbeccb", shade: "#c08f96", ink: "#0f0b22" },
  paper: { fill: "#ffffff", shade: "#c4b4dc", ink: "#0f0b22" },
  hollow: { fill: "#140b26", shade: "#0a0616", ink: "#0f0b22" },
  detail: "#0f3f50",
  glint: "#a7ecc4",
  eye: "#ffe45c",
  eyeGlow: "255,120,30",
};
const effects = {
  water: { fill: "#fff7ee", shade: "#b49ad8", ink: "#2b1a4a" },
  mist: { fill: "#ffd9c0", shade: "#c78fb8", ink: "#54306a" },
  spark: { core: "#fffbe0", edge: "#ff8a1f" },
  slash: { core: "#ffffff", edge: "#7fd4ff", trail: "#2f6bff" },
  shard: { fill: "#37a08e", shade: "#175a6c", rim: "#ffc47e", ink: "#0f0b22" },
  burst: { core: "#fffdf0", edge: "#ffc02e", far: "#ff4a3d" },
};

const flat = (group, choose) => Object.fromEntries(Object.entries(group).map(([name, value]) =>
  [name, typeof value === "string" ? choose(name, value) : Object.fromEntries(Object.keys(value).map((tone) => [tone, choose(name, tone)]))]));

const inked = (paper, black, accent) => ({
  heron: { ...flat(heron, (name, tone) => (["scarf", "sash"].includes(name) ? (tone === "ink" ? black : accent) : ["ink", "shade"].includes(tone) || ["robe", "crest", "scabbard", "leg", "hatUnder"].includes(name) && tone === "fill" ? black : paper)), eye: accent, pupil: black },
  bell: { ...flat(bell, (name, tone) => (["ink", "shade"].includes(tone) || name === "hollow" ? black : paper)), detail: black, glint: paper, eye: accent, eyeGlow: "245,32,79" },
  effects: {
    water: { fill: paper, shade: paper, ink: black }, mist: { fill: paper, shade: black, ink: black },
    spark: { core: black, edge: accent }, slash: { core: accent, edge: accent, trail: black },
    shard: { fill: paper, shade: black, rim: paper, ink: black }, burst: { core: paper, edge: accent, far: black }, flat: true,
  },
  paper, black, accent, flat: true,
});

export const PALETTES = {
  dusk: { heron, bell, effects },
  night: { heron, bell, effects: { ...effects, mist: { fill: "#cfdcff", shade: "#7f8fd6", ink: "#26306e" } } },
  ink: inked("#fffdf6", "#0b0713", "#f5204f"),
  negative: inked("#0b0713", "#fffdf6", "#f5204f"),
};
