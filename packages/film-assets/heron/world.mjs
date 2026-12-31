import { clamp, radians, seeded } from "./math.mjs";
import { STAGE } from "./camera.mjs";
import { cel, corner, limb, stroke, taper, trace } from "./ink.mjs";

const SKIES = {
  dusk: {
    sky: [[0, "#171c66"], [0.3, "#4035a4"], [0.55, "#b04aa8"], [0.76, "#f8757c"], [1, "#ffcf85"]],
    sun: "#fff3c4", halo: "255,214,130", cloud: ["#a552ab", "#d8659d", "#ff9379", "#ffc793"], far: ["#8a58b4", "#5b3f9c", "#3a2c7c"],
    water: [[0, "#d070b4"], [0.1, "#b45cb4"], [0.4, "#6f44ac"], [1, "#242470"]], glint: "#fff0c8", dark: "#4a3796",
    wood: { fill: "#d8385a", shade: "#7a1f55", rim: "#ffc47e", ink: "#1c1036" },
    stone: { fill: "#7a68b0", shade: "#463a80", rim: "#ffb98a", ink: "#1c1036" }, reed: "#3a2468",
  },
  night: {
    sky: [[0, "#070a2a"], [0.4, "#14206a"], [0.72, "#3a4ab0"], [0.9, "#8a7ad0"], [1, "#d8a8d0"]],
    sun: "#fffbe8", halo: "190,200,255", cloud: ["#1b2468", "#2c3a8e", "#4a58b0", "#8488d8"], far: ["#3a4296", "#262e78", "#181d58"],
    water: [[0, "#b0a0e0"], [0.12, "#5a62bc"], [0.4, "#222e80"], [1, "#0a0e38"]], glint: "#f0f0ff", dark: "#10164e",
    wood: { fill: "#7a2c68", shade: "#381848", rim: "#c8c8ff", ink: "#080720" },
    stone: { fill: "#404a90", shade: "#222a62", rim: "#c8c8ff", ink: "#080720" }, reed: "#0c0f38",
  },
};
export const SUN = { yaw: 0.05, elevation: 0.17, radius: 0.15 };

const clouds = (() => {
  const random = seeded(41);
  return Array.from({ length: 15 }, (_, index) => {
    const yaw = (index * 0.618 % 1) * 5.6 - 2.8, wide = random(0.24, 0.5), tall = random(0.09, 0.27);
    const peaks = Array.from({ length: 3 }, () => [random(-0.7, 0.7), random(0.25, 0.5), random(0.5, 1)]);
    const height = (u) => Math.max(...peaks.map(([at, spread, high]) => high * Math.max(0, 1 - ((u - at) / spread) ** 2))) * (1 - u ** 4) + 0.12 * (1 - u * u);
    const puffs = Array.from({ length: 64 }, (_, puff) => {
      const u = puff < 22 ? puff / 21 * 2 - 1 : random(-0.95, 0.95), crest = height(u), base = puff < 22;
      return { x: u * wide, y: base ? 0 : crest * tall * random(0.2, 1), r: base ? 0.055 + crest * tall * 0.3 : tall * random(0.09, 0.24) * (0.5 + crest), lit: random(), squash: random(0.8, 1) };
    }).sort((a, b) => b.y - a.y);
    return { yaw, elevation: random(0.025, 0.055), puffs, drift: random(0.6, 1.4) };
  });
})();
const cirrus = (() => {
  const random = seeded(23);
  return Array.from({ length: 34 }, () => ({ yaw: random(-2.8, 2.8), elevation: random(0.3, 1.05), reach: random(0.08, 0.3), thick: random(0.005, 0.02), rise: random(-0.01, 0.05), warm: random() }));
})();

const reeds = (() => {
  const random = seeded(7);
  return Array.from({ length: 34 }, () => ({ at: [random(-16, 16), 0, random(-14, 6)], seed: random(1, 9999) }))
    .filter(({ at }) => !(at[2] > -3.5 && at[2] < 5));
})();
const gates = [
  { at: [-5.5, 0, -11], size: 2.1, yaw: 25, tilt: 0 }, { at: [7.5, 0, -15], size: 2.6, yaw: -30, tilt: 7 },
  { at: [15, 0, -6], size: 1.9, yaw: 60, tilt: -9 }, { at: [-17, 0, -4], size: 2.2, yaw: 80, tilt: 4 }, { at: [2, 0, 16], size: 2.4, yaw: 10, tilt: -4 },
];
const posts = [[-3.2, -5.5, 1.5], [3.8, -6.8, 1.1], [9.5, -5, 1.7], [-9.5, -6, 1.3], [-12, -9, 1.9], [12, -10, 1.4], [0.8, -8.5, 0.9], [5.5, 9, 1.4], [-6, 10, 1.6]];

export function drawSky(context, camera, mood, time, flash) {
  const look = SKIES[mood];
  const { horizon, focal } = camera;
  const zenith = horizon - Math.tan(Math.min(1.3, 0.95)) * focal;
  const gradient = context.createLinearGradient(0, zenith, 0, horizon);
  look.sky.forEach(([stop, colour]) => gradient.addColorStop(stop, colour));
  context.fillStyle = gradient;
  context.fillRect(0, 0, STAGE.width, Math.max(0, horizon + 2));
  if (horizon < 2) return;
  context.save();
  context.beginPath(); context.rect(0, 0, STAGE.width, horizon + 1); context.clip();
  const sun = camera.sky(SUN.yaw, SUN.elevation);
  if (sun) {
    const radius = SUN.radius * focal;
    const halo = context.createRadialGradient(sun[0], sun[1], radius * 0.7, sun[0], sun[1], radius * 4.5);
    halo.addColorStop(0, `rgba(${look.halo},0.95)`); halo.addColorStop(0.25, `rgba(${look.halo},0.42)`); halo.addColorStop(1, `rgba(${look.halo},0)`);
    context.fillStyle = halo; context.fillRect(0, 0, STAGE.width, STAGE.height);
    context.fillStyle = look.sun; context.beginPath(); context.arc(sun[0], sun[1], radius, 0, 7); context.fill();
  }
  for (const wisp of cirrus) {
    const yaw = wisp.yaw + time * 0.0003;
    const run = [-1, -0.45, 0.1, 0.6, 1].map((u, index) => camera.sky(yaw + u * wisp.reach, wisp.elevation + wisp.rise * u + Math.sin(index * 2.1 + wisp.warm * 9) * 0.012));
    if (run.some((point) => !point)) continue;
    context.globalAlpha = 0.3;
    stroke(context, run, taper(wisp.thick * camera.focal * 1.7), look.cloud[0]);
    context.globalAlpha = 0.5;
    stroke(context, run.map(([x, y]) => [x, y + wisp.thick * camera.focal * 0.3]), taper(wisp.thick * camera.focal * 0.85), look.cloud[wisp.warm > 0.5 ? 2 : 1]);
  }
  context.globalAlpha = 1;
  for (const cloud of clouds) {
    const yaw = cloud.yaw + time * 0.00015 * cloud.drift, centre = camera.sky(yaw, cloud.elevation);
    if (!centre || centre[0] < -1100 || centre[0] > STAGE.width + 1100) continue;
    const toward = clamp((SUN.yaw - yaw) * 1.4, -0.6, 0.6);
    const blob = (puff, dx, dy, grow, colour) => {
      context.fillStyle = colour; context.beginPath();
      context.ellipse(centre[0] + (puff.x + dx * puff.r) * focal, centre[1] - (puff.y + dy * puff.r) * focal, puff.r * grow * focal, puff.r * grow * puff.squash * focal, 0, 0, 7);
      context.fill();
    };
    for (const puff of cloud.puffs) blob(puff, 0, 0, 1.05, look.cloud[1]);
    for (const puff of cloud.puffs) {
      if (puff.lit < 0.35) continue;
      blob(puff, 0, 0.02, 0.98, look.cloud[2]);
      if (puff.lit > 0.62) blob(puff, toward * 0.25, 0.22, 0.72, look.cloud[3]);
      blob(puff, -toward * 0.35, -0.42, 0.86, look.cloud[1]);
    }
    for (const puff of cloud.puffs) if (puff.y < 0.03) blob(puff, 0, -0.5, 0.95, look.cloud[0]);
  }
  const random = seeded(19);
  look.far.forEach((colour, layer) => {
    const ridge = [];
    const phase = random(0, 9);
    for (let step = 0; step <= 160; step++) {
      const yaw = camera.yaw - 1.3 + step / 160 * 2.6;
      const rough = Math.sin(yaw * (5 + layer * 3) + phase) * 0.5 + Math.sin(yaw * (13 + layer * 5) + phase * 2) * 0.28 + Math.sin(yaw * 41 + phase * 3) * 0.1 + Math.abs(Math.sin(yaw * 23 + phase)) * 0.2;
      const at = camera.sky(yaw, Math.max(0.002, (0.06 - layer * 0.017) * (0.8 + rough)));
      if (at) ridge.push(at);
    }
    if (ridge.length < 3) return;
    context.fillStyle = colour;
    context.fill(trace([corner([ridge[0][0], horizon + 2]), ...ridge.map(corner), corner([ridge.at(-1)[0], horizon + 2])], { smooth: false }));
  });
  context.restore();
  if (flash) { context.fillStyle = flash; context.fillRect(0, 0, STAGE.width, horizon); }
}

export function drawWater(context, camera, mood, time, stageCanvas) {
  const look = SKIES[mood];
  const { horizon } = camera;
  if (horizon > STAGE.height) return;
  const top = Math.max(0, horizon);
  const gradient = context.createLinearGradient(0, horizon, 0, Math.max(horizon + 500, STAGE.height));
  look.water.forEach(([stop, colour]) => gradient.addColorStop(stop, colour));
  context.fillStyle = gradient;
  context.fillRect(0, top, STAGE.width, STAGE.height - top);
  if (horizon > 40) {
    const available = Math.min(horizon, STAGE.height - horizon);
    context.save();
    context.globalAlpha = 0.5;
    context.translate(0, horizon * 2); context.scale(1, -1);
    context.drawImage(stageCanvas, 0, horizon - available, STAGE.width, available, 0, horizon - available, STAGE.width, available);
    context.restore();
  }
}

export function drawRipples(context, camera, mood, time) {
  const look = SKIES[mood];
  const centre = [camera.eye[0] + camera.forward[0] * 9, camera.eye[2] + camera.forward[2] * 9];
  const cell = 0.85;
  const sun = camera.sky(SUN.yaw, SUN.elevation);
  const baseX = Math.floor(centre[0] / cell), baseZ = Math.floor(centre[1] / cell);
  const swell = Math.floor(time / 3);
  for (let gx = -17; gx <= 17; gx++) for (let gz = -14; gz <= 14; gz++) {
    const x = baseX + gx, z = baseZ + gz;
    const random = seeded(x * 131 + z * 977 + 5);
    const point = [(x + random()) * cell, 0, (z + random()) * cell];
    if (camera.depth(point) < 0.7) continue;
    const at = camera.project(point);
    if (at[0] < -200 || at[0] > STAGE.width + 200 || at[1] > STAGE.height + 60) continue;
    const life = Math.sin(random(0, 6.28) + swell * 0.55);
    const reach = random(0.12, 0.6) * at[2] * (0.75 + 0.35 * life);
    const thick = Math.max(0.8, reach * 0.045 * clamp((at[1] - camera.horizon) / 260, 0.25, 1.3));
    const lit = sun && Math.abs(at[0] - sun[0]) < SUN.radius * camera.focal * random(0.5, 1.5);
    context.globalAlpha = lit ? 0.95 : random(0.3, 0.75);
    stroke(context, [[at[0] - reach, at[1]], [at[0] - reach * 0.3, at[1] - thick * 0.7], [at[0] + reach * 0.35, at[1] + thick * 0.5], [at[0] + reach, at[1]]], taper(thick * (lit ? 2.6 : 1.7)), lit ? look.glint : random() > 0.45 ? look.dark : look.glint);
  }
  context.globalAlpha = 1;
}

export function sceneryDrawables(camera, mood, time) {
  const look = SKIES[mood];
  const p = camera.project;
  const items = [];
  for (const { at, size, yaw, tilt } of gates) {
    if (camera.depth(at) < size * 2) continue;
    items.push({ depth: camera.depth(at), draw: (context) => {
      const angle = radians(yaw), lean = radians(tilt);
      const place = (x, y) => { const sx = x * Math.cos(lean) + y * Math.sin(lean), sy = y * Math.cos(lean) - x * Math.sin(lean); return p([at[0] + Math.cos(angle) * sx * size, Math.max(-0.05, sy * size), at[2] - Math.sin(angle) * sx * size]); };
      const scaleHere = p(at)[2];
      const cut = { line: clamp(scaleHere * 0.012, 0.8, 3), size: scaleHere * 0.06 * size, rim: scaleHere * 0.012 * size };
      for (const side of [-0.8, 0.8]) cel(context, limb(place(side * 1.06, -0.3), place(side, 1.95), 0.1 * size, 0.085 * size), look.wood, cut);
      cel(context, limb(place(-1.0, 1.55), place(1.0, 1.55), 0.055 * size, 0.055 * size), look.wood, cut);
      const beam = [place(-1.35, 2.12), place(-0.6, 2.0), place(0.6, 2.0), place(1.35, 2.12), place(1.3, 1.9), place(0.6, 1.83), place(-0.6, 1.83), place(-1.3, 1.9)];
      cel(context, beam.map((point, index) => [0, 3, 4, 7].includes(index) ? corner(point) : point), look.wood, cut);
    } });
  }
  posts.forEach(([x, z, tall], index) => {
    if (camera.depth([x, 0, z]) < 0.8) return;
    items.push({ depth: camera.depth([x, 0, z]), draw: (context) => {
      const lean = Math.sin(index * 7.3) * 0.22, scaleHere = p([x, 0, z])[2];
      const cut = { line: clamp(scaleHere * 0.012, 0.8, 4), size: scaleHere * 0.07, rim: scaleHere * 0.014 };
      cel(context, limb(p([x, -0.2, z]), p([x + lean, tall, z]), 0.09, 0.075), look.stone, cut);
      cel(context, limb(p([x + lean * 0.9, tall, z]), p([x + lean, tall + 0.05, z]), 0.17, 0.14), look.stone, cut);
    } });
  });
  for (const { at, seed } of reeds) {
    if (camera.depth(at) < 0.6) continue;
    items.push({ depth: camera.depth(at), draw: (context) => {
      const random = seeded(seed), here = p(at)[2];
      for (let blade = 0; blade < 9; blade++) {
        const x = at[0] + random(-0.35, 0.35), tall = random(0.4, 1.15);
        const sway = 0.16 + Math.sin(Math.floor(time / 3) * 0.5 + x * 2) * 0.07 + random(-0.1, 0.12);
        const root = p([x, 0, at[2]]), middle = p([x + sway * 0.3, tall * 0.55, at[2]]), tip = p([x + sway * tall, tall, at[2]]);
        stroke(context, [root, middle, tip], (u) => here * 0.022 * (1 - u) + 0.8, look.reed);
      }
    } });
  }
  return items;
}

export const moodInk = (mood) => SKIES[mood];
