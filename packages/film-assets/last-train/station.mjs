import { seeded } from "./math.mjs";
import { STAGE } from "./camera.mjs";

const INK = "#0d1024", TRAIN = -3.25, NEAR = 0.2;

function clipped(camera, points) {
  const depth = (point) => camera.forward.reduce((sum, value, axis) => sum + value * (point[axis] - camera.eye[axis]), 0), kept = [];
  points.forEach((point, index) => {
    const next = points[(index + 1) % points.length], here = depth(point), there = depth(next);
    if (here >= NEAR) kept.push(point);
    if ((here >= NEAR) !== (there >= NEAR)) { const u = (NEAR - here) / (there - here); kept.push(point.map((value, axis) => value + (next[axis] - value) * u)); }
  });
  return kept.map((point) => camera.project(point));
}

function painter(context, camera) {
  const face = (points, fill, line = 0) => {
    const shape = clipped(camera, points);
    if (shape.length < 3) return;
    context.beginPath(); shape.forEach(([x, y], index) => index ? context.lineTo(x, y) : context.moveTo(x, y)); context.closePath();
    context.fillStyle = fill; context.fill();
    if (line) { context.strokeStyle = INK; context.lineWidth = line; context.lineJoin = "round"; context.stroke(); }
  };
  const box = (x0, x1, y0, y1, z, fill, line = 3) => face([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], fill, line);
  return { face, box };
}

const FLOOR = [[-30, 0, -2.6], [30, 0, -2.6], [30, 0, 9], [-30, 0, 9]];

export function floorPath(context, camera) {
  const shape = clipped(camera, FLOOR);
  context.beginPath(); shape.forEach(([x, y], index) => index ? context.lineTo(x, y) : context.moveTo(x, y)); context.closePath();
}

function drawTrain(context, camera, { face, box }, { offset, broken }) {
  for (let car = -4; car < 5; car++) {
    const x = car * 9.4 + offset, end = x + 9.1, z = TRAIN;
    box(x, end, -0.5, 2.75, z, "#d9dcea");
    face([[x, 2.75, z], [end, 2.75, z], [end, 2.95, z - 0.5], [x, 2.95, z - 0.5]], "#a9afca", 3);
    box(x, end, 0.35, 0.72, z + 0.005, "#d83a56", 0);
    box(x, end, 0.27, 0.31, z + 0.005, "#8d2348", 0);
    box(x, end, -0.5, -0.08, z + 0.005, "#4a4f78");
    for (let pane = 0; pane < 5; pane++) {
      const left = x + 0.35 + pane * 1.75, door = pane === 1 || pane === 3, from = left + (door ? 0.12 : 0), to = left + (door ? 1.23 : 1.5), bottom = 1.0, top = 2.05;
      if (door) { box(left, left + 1.35, -0.1, 2.3, z + 0.01, "#b4bad4"); box(left + 0.665, left + 0.685, -0.1, 2.3, z + 0.012, INK, 0); }
      box(from, to, bottom, top, z + 0.015, "#ffe2a0");
      if (!door) {
        box(from + 0.02, to - 0.02, bottom, bottom + 0.22, z + 0.017, "#c4795c", 0);
        for (const strap of [0.3, 0.75, 1.2]) box(from + strap, from + strap + 0.035, 1.72, 1.96, z + 0.017, "#a4634e", 0);
      }
      face([[from + 0.12, top, z + 0.02], [from + 0.5, top, z + 0.02], [from + 0.22, bottom, z + 0.02], [from - 0.0, bottom, z + 0.02], [from, bottom + 0.4, z + 0.02]], "rgba(255,255,255,0.4)");
      if (broken !== undefined && broken > from && broken < to) {
        const random = seeded(31), middle = (bottom + top) / 2, jag = Array.from({ length: 18 }, (_, step) => { const turn = step / 18 * 6.283, reach = step % 2 ? 1 : 0.62 + random(0, 0.2); return [broken + Math.max(from - broken + 0.02, Math.min(to - broken - 0.02, Math.cos(turn) * 0.72 * reach)), middle + Math.sin(turn) * 0.5 * reach, z + 0.03]; });
        face(jag, "#5a2f4a", 3);
        for (let crack = 0; crack < 9; crack++) {
          const turn = crack / 9 * 6.283 + 0.3, a = camera.project([broken + Math.cos(turn) * 0.45, middle + Math.sin(turn) * 0.33, z + 0.03]), b = camera.project([broken + Math.cos(turn + 0.1) * 0.72, middle + Math.sin(turn + 0.1) * 0.52, z + 0.03]);
          context.beginPath(); context.moveTo(a[0], a[1]); context.lineTo(b[0], b[1]); context.strokeStyle = "#ffffff"; context.lineWidth = 3; context.stroke();
        }
      }
    }
  }
}

export function drawStation(context, camera, time, { offset = 0, broken } = {}) {
  const { width, height } = STAGE, p = (x, y, z) => camera.project([x, y, z]), tools = painter(context, camera), { face, box } = tools;
  const level = p(0, 0.5, -26)[1], sky = context.createLinearGradient(0, level - height * 0.9, 0, level + 40);
  sky.addColorStop(0, "#0b1030"); sky.addColorStop(0.55, "#2a2f78"); sky.addColorStop(0.85, "#7a4a9e"); sky.addColorStop(1, "#d8688e");
  context.fillStyle = sky; context.fillRect(0, 0, width, height);
  for (const [row, z, shade] of [[0, -40, "#3a2f78"], [1, -26, "#1b2150"]]) {
    const random = seeded(12 + row * 7);
    for (let index = 0; index < 46; index++) {
      const x = -62 + index * 2.7, tall = random(3, row ? 9 : 17), wide = random(1.6, 2.6);
      box(x, x + wide, -6, tall, z, shade, 0);
      for (let floor = 0; floor < tall - 1; floor += 0.8) for (let cell = 0.25; cell < wide - 0.3; cell += 0.5) if (random() > (row ? 0.6 : 0.78)) box(x + cell, x + cell + 0.22, floor, floor + 0.34, z + 0.1, random() > 0.35 ? "#ffcf7a" : "#7fd6e8", 0);
    }
  }
  box(-40, 40, -3, -0.55, -3.4, "#14173a", 0);
  drawTrain(context, camera, tools, { offset, broken });
  const edge = p(0, 0, -2.6)[1], ground = context.createLinearGradient(0, edge, 0, Math.max(edge + 300, p(0, 0, 1.6)[1]));
  ground.addColorStop(0, "#6a66a8"); ground.addColorStop(0.35, "#4a4a86"); ground.addColorStop(1, "#262a58");
  face([[-30, -0.5, -2.6], [30, -0.5, -2.6], [30, 0, -2.6], [-30, 0, -2.6]], "#20244c", 2);
  face(FLOOR, ground);
  face([[-30, 0.002, -2.42], [30, 0.002, -2.42], [30, 0.002, -2.08], [-30, 0.002, -2.08]], "#f2c23e", 2);
  for (let x = -29; x <= 29; x += 1.25) face([[x, 0.003, -2.05], [x + 0.03, 0.003, -2.05], [x + 0.03, 0.003, 9], [x, 0.003, 9]], "rgba(16,18,48,0.45)");
  for (const z of [-0.9, 0.6, 2.4]) face([[-30, 0.003, z], [30, 0.003, z], [30, 0.003, z + 0.03], [-30, 0.003, z + 0.03]], "rgba(16,18,48,0.35)");
  const random = seeded(9);
  for (let index = 0; index < 44; index++) {
    const x = random(-14, 14), z = random(-1.9, 2.6), long = random(0.3, 1.1), deep = random(0.06, 0.16), warm = index % 3, drift = warm ? 0 : offset * 0;
    const puddle = Array.from({ length: 14 }, (_, step) => [x + drift + Math.cos(step / 14 * 6.283) * long, 0.004, z + Math.sin(step / 14 * 6.283) * deep]);
    face(puddle, warm ? "rgba(255,222,150,0.26)" : "rgba(255,120,150,0.24)");
  }
  face([[-30, 3.4, -2.3], [30, 3.4, -2.3], [30, 3.75, 0.2], [-30, 3.75, 0.2]], "#1d2350", 3);
  for (let x = -27.5; x < 29; x += 2.5) face([[x, 3.38, -2.3], [x + 0.12, 3.38, -2.3], [x + 0.12, 3.72, 0.2], [x, 3.72, 0.2]], "#2e3670", 2);
  for (const x of [-15, -10, -5, 0, 5, 10, 15]) {
    box(x - 0.9, x + 0.9, 3.12, 3.26, -1.7, "#fff4cc");
    const [cx, cy, size] = p(x, 3.2, -1.7);
    if (camera.depth([x, 3.2, -1.7]) < 0.5) continue;
    const glow = context.createRadialGradient(cx, cy, 0, cx, cy, size * 1.7);
    glow.addColorStop(0, "rgba(255,224,150,0.34)"); glow.addColorStop(1, "rgba(255,190,110,0)");
    context.fillStyle = glow; context.fillRect(cx - size * 1.7, cy - size * 1.7, size * 3.4, size * 3.4);
  }
}

export function drawLights(context, camera, { offset = 0, broken } = {}) {
  const { box } = painter(context, camera);
  context.save(); context.globalCompositeOperation = "screen";
  for (let car = -4; car < 5; car++) for (let pane = 0; pane < 5; pane++) {
    const left = car * 9.4 + offset + 0.35 + pane * 1.75, door = pane === 1 || pane === 3, from = left + (door ? 0.12 : 0), to = left + (door ? 1.23 : 1.5);
    if (broken > from && broken < to) continue;
    box(from, to, door ? 1.0 : 1.22, 2.05, TRAIN + 0.02, "rgba(255,172,58,0.6)", 0);
  }
  for (const x of [-15, -10, -5, 0, 5, 10, 15]) box(x - 0.9, x + 0.9, 3.12, 3.26, -1.7, "rgba(255,240,200,0.8)", 0);
  context.restore();
}

export function drawFurniture(context, camera) {
  const { face, box } = painter(context, camera), p = camera.project;
  for (const x of [-12.5, -7.5, -2.5, 2.5, 7.5, 12.5]) {
    box(x - 0.11, x + 0.11, 0, 3.4, -1.9, "#38406e"); box(x - 0.11, x - 0.03, 0, 3.4, -1.89, "#8e9ccc", 0);
    box(x - 0.17, x + 0.17, 0, 0.16, -1.88, "#2a3058");
  }
  for (const [x, tint] of [[-5.4, "#c2305e"], [9.6, "#2f7f9c"]]) {
    face([[x + 1, 0, -1.95], [x + 1.1, 0, -2.3], [x + 1.1, 1.9, -2.3], [x + 1, 1.9, -1.95]], "#241a3c", 3);
    box(x, x + 1, 0, 1.9, -1.94, tint); box(x + 0.1, x + 0.72, 0.75, 1.75, -1.93, "#eaf6ff");
    for (let row = 0; row < 3; row++) for (let can = 0; can < 4; can++) box(x + 0.15 + can * 0.14, x + 0.24 + can * 0.14, 0.82 + row * 0.31, 1.02 + row * 0.31, -1.925, ["#ff8a3c", "#3fae8c", "#d83a56", "#3a63c4"][(row + can) % 4], 2);
    box(x + 0.15, x + 0.7, 0.25, 0.48, -1.925, "#1a1430");
  }
  box(4.0, 4.04, 2.85, 3.4, -1.8, INK, 0); box(5.0, 5.04, 2.85, 3.4, -1.8, INK, 0);
  box(3.6, 5.4, 2.25, 2.85, -1.8, "#1f6f86");
  if (camera.depth([4.5, 2.5, -1.79]) > 0.5) {
    write(context, camera, "9", [3.74, 2.36], 0.38, "#f6f8ff");
    write(context, camera, "LAST TRAIN", [4.14, 2.6], 0.14, "#ffb43c");
    write(context, camera, "00:00", [4.14, 2.36], 0.14, "#f6f8ff");
  }
}

const GLYPHS = {
  L: [[[0, 1], [0, 0], [0.6, 0]]], A: [[[0, 0], [0.35, 1], [0.7, 0]], [[0.13, 0.36], [0.57, 0.36]]], T: [[[0, 1], [0.7, 1]], [[0.35, 1], [0.35, 0]]], I: [[[0.3, 1], [0.3, 0]]],
  S: [[[0.62, 0.86], [0.45, 1], [0.15, 1], [0, 0.84], [0, 0.64], [0.14, 0.52], [0.5, 0.48], [0.64, 0.34], [0.64, 0.15], [0.48, 0], [0.14, 0], [0, 0.14]]],
  R: [[[0, 0], [0, 1], [0.45, 1], [0.62, 0.86], [0.62, 0.62], [0.45, 0.48], [0, 0.48]], [[0.36, 0.48], [0.66, 0]]], N: [[[0, 0], [0, 1], [0.64, 0], [0.64, 1]]],
  0: [[[0.18, 0], [0, 0.2], [0, 0.8], [0.18, 1], [0.44, 1], [0.62, 0.8], [0.62, 0.2], [0.44, 0], [0.18, 0]]], ":": [[[0.3, 0.66], [0.3, 0.72]], [[0.3, 0.26], [0.3, 0.32]]],
  9: [[[0.6, 0.62], [0.44, 0.46], [0.18, 0.46], [0, 0.62], [0, 0.84], [0.18, 1], [0.42, 1], [0.6, 0.84], [0.6, 0.62], [0.56, 0.3], [0.4, 0.06], [0.2, 0]]], " ": [],
};

function write(context, camera, text, [left, bottom], tall, colour) {
  context.save(); context.strokeStyle = colour; context.lineJoin = "round"; context.lineCap = "round";
  [...text].forEach((letter, index) => GLYPHS[letter].forEach((line) => {
    context.beginPath();
    line.forEach(([x, y], step) => {
      const at = camera.project([left + (index * 0.88 + x) * tall, bottom + y * tall, -1.79]);
      if (!step) { context.lineWidth = at[2] * tall * 0.17; context.moveTo(at[0], at[1]); } else context.lineTo(at[0], at[1]);
    });
    context.stroke();
  }));
  context.restore();
}

export function drawRain(context, time, density = 170, slant = 0.2) {
  const { width, height } = STAGE;
  context.save(); context.strokeStyle = "#cfdcff"; context.lineCap = "round";
  for (let index = 0; index < density; index++) {
    const random = seeded(index * 7 + 3), near = random(0.3, 1), speed = 90 * near + 50, x = random(-200, width + 300), y = (random(0, height) + time * speed) % (height + 200) - 100, long = 90 * near;
    context.globalAlpha = 0.16 + near * 0.26; context.lineWidth = 1 + near * 2.2;
    context.beginPath(); context.moveTo(x, y); context.lineTo(x - long * slant, y + long); context.stroke();
  }
  context.restore();
}
