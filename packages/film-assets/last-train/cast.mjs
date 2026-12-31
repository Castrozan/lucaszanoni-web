const skinWarm = { fill: "#f6cfb0", shade: "#d99a86", rim: "#fff0dc", ink: "#3a1c2c" };
const skinCool = { fill: "#c98f6d", shade: "#96604f", rim: "#f3c79f", ink: "#2c1420" };
const fringe = (rows) => rows.map(([x, tipX, tipY, width]) => ({ root: [x * 0.45, 1.06, 0.3], bend: [x * 1.1, 0.72, 0.98 - Math.abs(x) * 0.35], tip: [tipX, tipY, 1.02 - Math.abs(tipX) * 0.5], width }));

const mantle = ({ from, to, count, drop, flick, width }) => Array.from({ length: count }, (_, index) => {
  const angle = (from + (to - from) * index / (count - 1)) * Math.PI / 180, x = Math.sin(angle), z = Math.cos(angle), wave = index % 2 ? 0.1 : -0.04;
  return { root: [x * 0.3, 1.12, z * 0.3 - 0.05], bend: [x * 1.2, 0.72, z * 1.16 - 0.06], tip: [x * (1.04 + flick), drop + wave, z * (1.0 + flick) - 0.06], width };
});

export const REN = {
  weapon: "lamp", flap: 0.62, sway: 0.6, lantern: { fill: "#39436b", shade: "#20284a", rim: "#ffcf8a", ink: "#0d1024" }, metal: { fill: "#aeb9c9", shade: "#5e6b85", rim: "#ffffff", ink: "#141a2c" },
  wear: { cloth: { fill: "#e8742c", shade: "#a23f28", rim: "#ffd08a", ink: "#2c1220" }, trouser: { fill: "#2e3650", shade: "#1c2138", rim: "#7d90c0", ink: "#0e1020" }, boot: { fill: "#4a3a3c", shade: "#2a2028", rim: "#a88a7c", ink: "#120c14" }, glove: { fill: "#e9e2d2", shade: "#a99f9c", rim: "#ffffff", ink: "#2c1420" }, trim: "#f4ecd0" },
  skin: skinCool, jaw: 0.68,
  hair: { fill: "#1f8a8c", shade: "#125360", rim: "#8ff0dc", ink: "#0c2030", shine: "#5cc9be" },
  face: { iris: "#ffb43c", irisDark: "#a34a12", ink: "#1c0f1c", lash: 0.85, narrow: 0.76, brow: 0.42, crease: "#7a4638", browInk: "#0f3b45", mouth: -0.6 },
  back: [[0, 1.2, -0.5], [0.5, 1.1, -0.7], [-0.5, 1.1, -0.7], [0, -0.55, -0.95], [0.5, -0.5, -0.7], [-0.5, -0.5, -0.7]],
  locks: [
    ...mantle({ from: 62, to: 298, count: 13, drop: -0.28, flick: 0.16, width: 0.3 }),
    ...[-0.6, -0.2, 0.25, 0.65].map((x) => ({ root: [x * 0.8, 0.9, 0.1], bend: [x * 1.1, 1.34, -0.05], tip: [x * 1.7 + 0.12, 1.36 - Math.abs(x) * 0.35, -0.45], width: 0.26 })),
    ...fringe([[0.72, 0.92, 0.0, 0.2], [-0.72, -0.94, 0.06, 0.2], [0.42, 0.62, 0.2, 0.19], [-0.4, -0.3, 0.24, 0.19], [0.04, 0.22, 0.14, 0.2]]),
  ],
};

export const ISAURA = {
  weapon: "fans", flap: 0.46, sway: 1, epaulette: { fill: "#e4c25c", shade: "#a8752e", rim: "#fff3b8", ink: "#1c0c28" }, band: { fill: "#c2305e", shade: "#7a1c4a", ink: "#5a2038" }, cape: { fill: "#5a2a5e", shade: "#371a42", rim: "#c98ad0", ink: "#190c24" }, fan: { fill: "#f2e6c4", shade: "#c2a77e", rim: "#ffffff", ink: "#5a2038" },
  wear: { cloth: { fill: "#7c3a76", shade: "#502454", rim: "#e0a4dc", ink: "#1c0c28" }, trouser: { fill: "#262238", shade: "#171426", rim: "#7a72a8", ink: "#0c0a16" }, boot: { fill: "#3a2436", shade: "#221422", rim: "#a4748c", ink: "#0e0810" }, glove: { fill: "#f4f0f4", shade: "#b4aac4", rim: "#ffffff", ink: "#2a1c34" }, trim: "#e4c25c" },
  skin: skinWarm, jaw: 0.52,
  hair: { fill: "#c9cfe4", shade: "#8088b4", rim: "#ffffff", ink: "#28264a", shine: "#f7f9ff" },
  face: { iris: "#5fd39a", irisDark: "#176150", ink: "#1e1430", lash: 1.25, narrow: 0.94, brow: 0.12, crease: "#b8766c", browInk: "#6a6f9c", mouth: 0.5 },
  back: [[1.12, -0.9, -0.1], [-1.12, -0.9, -0.1], [0.8, -1.05, -0.7], [-0.8, -1.05, -0.7], [0, -1.05, -0.95]],
  locks: [
    ...mantle({ from: 78, to: 282, count: 12, drop: -0.98, flick: 0.02, width: 0.33 }),
    { root: [0.8, 0.5, 0.3], bend: [1.18, -0.1, 0.42], tip: [0.92, -1.12, 0.36], width: 0.25 },
    { root: [-0.8, 0.5, 0.3], bend: [-1.18, -0.1, 0.42], tip: [-0.92, -1.12, 0.36], width: 0.25 },
    ...fringe([[0.66, 0.84, -0.1, 0.23], [-0.66, -0.84, -0.1, 0.23], [0.36, 0.46, -0.02, 0.21], [-0.38, -0.56, -0.02, 0.21], [-0.02, -0.12, -0.06, 0.22]]),
  ],
};
