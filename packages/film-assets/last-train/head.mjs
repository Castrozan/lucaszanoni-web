import { hull, mix, radians } from "./math.mjs";
import { cel, stroke, taper, trace } from "./ink.mjs";

export const headView = ({ at, size, yaw = 0, pitch = 0, roll = 0 }) => {
  const [y, p, r] = [yaw, pitch, roll].map(radians);
  return ([px, py, pz]) => {
    const x = px * Math.cos(y) + pz * Math.sin(y), z = pz * Math.cos(y) - px * Math.sin(y);
    const up = py * Math.cos(p) + z * Math.sin(p), depth = z * Math.cos(p) - py * Math.sin(p);
    return [at[0] + (x * Math.cos(r) + up * Math.sin(r)) * size, at[1] - (up * Math.cos(r) - x * Math.sin(r)) * size, depth];
  };
};

const flat = (points) => points.map(([x, y]) => [x, y]);
const ball = (radius, centre, squash = [1, 1, 1]) => Array.from({ length: 700 }, (_, index) => {
  const v = 1 - 2 * (index + 0.5) / 700, ring = Math.sqrt(1 - v * v), turn = index * 2.39996;
  return [centre[0] + Math.cos(turn) * ring * radius * squash[0], centre[1] + v * radius * squash[1], centre[2] + Math.sin(turn) * ring * radius * squash[2]];
});

const jaw = (width) => [[width * 0.24, -1.14, 0.74], [-width * 0.24, -1.14, 0.74], [0, -0.66, 0.99], [0, -0.92, 0.88], [width, -0.72, 0.42], [-width, -0.72, 0.42], [width + 0.06, -0.4, 0.2], [-width - 0.06, -0.4, 0.2]];

function eye(context, view, side, look, size) {
  const { iris, irisDark, ink, lash, open = 1, brow = 0, narrow = 1 } = look;
  const surface = (u, v) => view([side * (0.4 + u * 0.23), -0.3 + v * 0.26 * narrow, 0.8 - Math.abs(0.17 + u * 0.23) * 0.34]);
  if (surface(0, 0)[2] < 0.22) return;
  const upper = [[-1, -0.18], [-0.62, 0.52], [0, 0.82], [0.62, 0.68], [1.02, 0.12]].map(([u, v]) => surface(u, v * open));
  const lower = [[0.74, -0.52], [0.1, -0.74], [-0.6, -0.56]].map(([u, v]) => surface(u, v * Math.max(open, 0.2)));
  const white = trace(flat([...upper, ...lower]));
  context.fillStyle = "#fbf7f4"; context.fill(white);
  context.save(); context.clip(white);
  const disc = (u, v, w, h) => flat(Array.from({ length: 18 }, (_, step) => surface(u + Math.cos(step / 18 * 6.283) * w, v + Math.sin(step / 18 * 6.283) * h)));
  context.fillStyle = irisDark; context.fill(trace(disc(-0.04, 0.05, 0.5, 0.82)));
  context.fillStyle = iris; context.fill(trace(disc(-0.04, -0.16, 0.41, 0.52)));
  context.fillStyle = ink; context.fill(trace(disc(-0.04, 0.08, 0.17, 0.33)));
  context.fillStyle = "rgba(40,25,70,0.28)"; context.fill(trace(flat([surface(-1.1, 1), surface(1.1, 1), surface(1.1, 0.4), surface(0, 0.52), surface(-1.1, 0.2)])));
  context.fillStyle = "#ffffff"; context.fill(trace(disc(-0.24, 0.34, 0.13, 0.19))); context.fill(trace(disc(0.17, -0.38, 0.07, 0.1)));
  context.restore();
  stroke(context, flat(upper), (u) => size * (0.022 + 0.034 * u) * lash, ink);
  stroke(context, flat([surface(0.86, 0.36), surface(1.12, 0.52), surface(1.34, 0.78)]), taper(size * 0.03 * lash), ink);
  stroke(context, flat(lower.slice(0, 2)), taper(size * 0.012), ink);
  stroke(context, flat([surface(-0.72, 1.05), surface(0, 1.28), surface(0.8, 1.02)]), taper(size * 0.009), look.crease);
  stroke(context, flat([surface(-0.95, 1.5 - brow), surface(0, 1.86 - brow * 0.2), surface(1.15, 1.6 + brow * 0.7)]), taper(size * 0.034), look.browInk);
}

function lock(context, view, { root, bend, tip, width }, colours, size) {
  const around = Math.atan2(bend[0], bend[2]);
  const sides = [-1, 1].map((sign) => Array.from({ length: 7 }, (_, step) => {
    const u = step / 6, a = mix(root, bend, u), b = mix(bend, tip, u), point = mix(a, b, u);
    const spread = sign * width * Math.min(1, 0.12 + u * 2.6) * (1 - u ** 2.2);
    return view([point[0] + spread * Math.cos(around), point[1], point[2] - spread * Math.sin(around)]);
  }));
  if (view(bend)[2] < -0.3) return;
  cel(context, flat([...sides[0], ...sides[1].reverse().slice(1)]), colours, { size: size * 0.03, line: size * 0.016, rim: size * 0.012 });
}

export function drawHead(context, placement, design) {
  const view = placement.view ?? headView(placement), { size } = placement, { skin, hair, face } = design;
  const line = size * 0.018;
  const back = hull(flat([...ball(1.07, [0, 0.08, -0.08], [1, 1.02, 1.04]), ...design.back].map(view)));
  cel(context, back, { ...hair, fill: hair.shade }, { size: size * 0.04, line });
  cel(context, flat(hull(flat([-0.6, -1.75].flatMap((y) => Array.from({ length: 16 }, (_, step) => view([Math.cos(step * 0.3927) * 0.32, y, Math.sin(step * 0.3927) * 0.32 - 0.12 + (y + 0.6) * 0.12]))))).map((point) => [...point, 0])), { ...skin, fill: skin.shade }, { size: 0, line, smooth: false });
  const shape = hull(flat([...ball(0.92, [0, 0, 0.02], [0.94, 1, 1]), ...jaw(design.jaw)].map(view)));
  cel(context, shape, skin, { size: size * 0.05, line });
  for (const side of [-1, 1]) {
    const ear = [[0.88, -0.18, 0.02], [1.0, -0.2, -0.1], [0.98, -0.44, -0.08], [0.84, -0.6, 0.04]].map(([x, y, z]) => view([x * side, y, z]));
    if (view([side, -0.3, 0])[2] > -0.35) cel(context, flat(ear), skin, { size: size * 0.03, line: line * 0.8 });
  }
  for (const side of [-1, 1]) eye(context, view, side, face, size);
  stroke(context, flat([[0.03, -0.58, 0.95], [0.04, -0.67, 0.97], [-0.03, -0.71, 0.95]].map(view)), taper(size * 0.016), skin.ink);
  const mouth = face.mouth ?? 0, lips = [[-0.17, -0.93 + mouth * 0.05, 0.8], [0, -0.95, 0.86], [0.17, -0.93 + mouth * 0.05, 0.8]].map(view);
  if (face.shout) {
    const open = [[-0.18, -0.86, 0.8], [0, -0.83, 0.86], [0.18, -0.86, 0.8], [0.12, -1.04, 0.74], [-0.12, -1.04, 0.74]].map(view);
    cel(context, flat(open), { fill: "#7d2434", shade: "#4d1424", ink: skin.ink }, { size: size * 0.03, line: line * 0.7 });
  } else stroke(context, flat(lips), taper(size * 0.018), skin.ink);
  const on = (turn, y) => view([Math.sin(turn) * 0.95 * Math.sqrt(1 - y * y * 0.8), y, 0.02 + Math.cos(turn) * 0.97 * Math.sqrt(1 - y * y * 0.8)]);
  const brim = Array.from({ length: 23 }, (_, index) => ({ turn: radians(-110 + index * 10), low: 0.3 + (index % 2 ? 0.2 : 0) + (index % 3 ? 0 : -0.07) })).filter(({ turn }) => on(turn, 0.3)[2] > -0.05);
  const band = (drop) => flat([...brim.map(({ turn }) => on(turn, 0.75)), ...brim.map(({ turn, low }) => on(turn, low - drop)).reverse()]);
  if (brim.length > 2) {
    context.save(); context.clip(trace(flat(shape), { smooth: true })); context.fillStyle = skin.shade; context.fill(trace(band(0.13), { smooth: false })); context.restore();
    context.fillStyle = hair.shade; context.fill(trace(band(0), { smooth: false }));
    stroke(context, flat(brim.map(({ turn, low }) => on(turn, low))), size * 0.02, hair.ink);
  }
  const crown = hull(flat(ball(1.05, [0, 0.12, -0.06], [1, 1, 1.02]).filter((point) => point[1] > 0.55 + Math.min(0, point[2]) * 0.8 && view(point)[2] > -0.12).map(view)));
  cel(context, crown, hair, { size: 0, line: line * 0.6, smooth: false, shade: 0 });
  context.save(); context.clip(trace(crown));
  const shine = Array.from({ length: 13 }, (_, step) => { const turn = radians(-78 + step * 13); return view([Math.sin(turn) * 0.96, 0.62 + (step % 2) * 0.1, Math.cos(turn) * 0.78]); });
  const under = Array.from({ length: 13 }, (_, step) => { const turn = radians(78 - step * 13); return view([Math.sin(turn) * 1.0, 0.5 - (step % 2) * 0.07, Math.cos(turn) * 0.84]); });
  context.fillStyle = hair.shine; context.fill(trace(flat([...shine, ...under]), { smooth: false }));
  context.restore();
  const depth = ({ bend }) => view(bend)[2];
  for (const strand of [...design.locks].sort((a, b) => depth(a) - depth(b))) lock(context, view, strand, hair, size);
}
