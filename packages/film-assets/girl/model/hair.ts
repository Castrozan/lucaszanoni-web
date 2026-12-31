import { Color, MathUtils, Matrix4, Vector3 } from "three";
import { facing, grid, lock } from "../../pilot/models/form";
import { skull } from "../../pilot/models/head";
import { Stamp } from "../../pilot/models/sculpt";
import { HAIR, tone } from "../../pilot/src/player/toon";
import { LILAC, PLUM, SHADOW } from "./colours";
import { at } from "./shape";
import { Trail } from "./follow";
import { Weave } from "./weave";

const { smoothstep, lerp, degToRad } = MathUtils;
const MID = at(0, 1.565, 0);

export function place(az: number, el: number, lift: number): Vector3 {
  const a = degToRad(az), e = degToRad(el), d = at(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e));
  let near = 0.02, far = 0.32;
  for (let i = 0; i < 26; i++) { const r = (near + far) / 2, p = d.clone().multiplyScalar(r).add(MID); if (skull(p.x, p.y, p.z) < lift) near = r; else far = r; }
  return d.multiplyScalar(near).add(MID);
}

type Strand = { rest: Vector3[]; wide: (t: number) => number; deep: (t: number) => number; steps: number; id: number; inner: number; loose: number };
const strands: Strand[] = [];
let serial = 0;
const random = (k: number): number => { const h = Math.sin(k * 127.1 + 11.7) * 43758.5453; return h - Math.floor(h); };

function strand(rest: Vector3[], width: number, depth: number, options: { root?: number; steps?: number; inner?: number; loose?: number; tip?: number } = {}): void {
  const root = options.root ?? 0.5, tip = options.tip ?? 3.0;
  const shape = (t: number): number => lerp(root, 1, smoothstep(t, 0, 0.35)) * Math.pow(Math.max(0, 1 - Math.pow(t, tip)), 0.85);
  strands.push({ rest, wide: (t) => width * shape(t), deep: (t) => depth * Math.pow(shape(t), 0.7), steps: options.steps ?? 26, id: serial++, inner: options.inner ?? 0, loose: options.loose ?? 1 });
}

function fringe(): void {
  const part = 7;
  const cuts = [[-60, -33, 0.034, 0.012, 1.0], [-47, -20, 0.044, 0.016, 0.9], [-31, -11, 0.046, 0.013, 0.75], [-16, -15, 0.040, 0.018, 0.4], [-2, -23, 0.032, 0.021, -0.5], [14, -11, 0.036, 0.014, 0.5], [29, -9, 0.045, 0.018, 0.8], [46, -21, 0.044, 0.013, 0.95], [60, -35, 0.034, 0.016, 1.0]];
  for (const [az, el, width, lift, curl] of cuts) {
    const root = part + (az - part) * 0.20, s = Math.sign(az - part), hook = s * 9 * curl;
    strand([place(root, 67, 0.009), place(lerp(root, az, 0.30), 50, lift + 0.005), place(lerp(root, az, 0.70), 27, lift + 0.008), place(lerp(root, az, 0.97), lerp(27, el, 0.55), lift + 0.006), place(az + hook * 0.35, lerp(27, el, 0.82), lift + 0.003), place(az + hook, el, lift - 0.001)], width * 1.12, 0.015, { root: 0.50, steps: 34, tip: 1.9, loose: 0.35 });
  }
  for (const [az, el, width] of [[-39, -15, 0.012], [-23, -12, 0.010], [6, -18, 0.012], [21, -11, 0.010], [38, -17, 0.012], [-54, -28, 0.010], [53, -30, 0.010], [-9, -15, 0.009], [-33, -13, 0.008], [31, -13, 0.008], [12, -12, 0.007], [46, -25, 0.008]]) {
    const root = part + (az - part) * 0.35, s = Math.sign(az - part);
    strand([place(root, 58, 0.014), place(lerp(root, az, 0.55), 32, 0.024), place(az, 8, 0.024), place(az + 4 * s, el * 0.6, 0.020), place(az + 10 * s, el, 0.014)], width, 0.007, { steps: 24, tip: 2.0, loose: 0.6 });
  }
}

function sides(s: number): void {
  strand([place(s * 44, 57, 0.012), place(s * 61, 33, 0.021), at(s * 0.0700, 1.548, 0.042), at(s * 0.0715, 1.500, 0.048), at(s * 0.0735, 1.452, 0.056), at(s * (0.084 + 0.002 * s), 1.402, 0.064), at(s * 0.0765, 1.352, 0.082), at(s * 0.086, 1.312 - 0.012 * s, 0.098)], 0.034, 0.013, { steps: 44, tip: 3.0, loose: 0.7 });
  strand([place(s * 42, 58, 0.012), place(s * 60, 34, 0.018), place(s * 69, 4, 0.018), at(s * 0.086, 1.500, 0.040), at(s * 0.074, 1.455, 0.058)], 0.026, 0.012, { steps: 30, tip: 2.4, loose: 0.5 });
  strand([place(s * 56, 54, 0.013), place(s * 74, 22, 0.020), at(s * 0.095, 1.500, 0.026), at(s * 0.100, 1.425, 0.040), at(s * 0.084, 1.365, 0.070), at(s * 0.100, 1.300, 0.100), at(s * 0.088, 1.245, 0.112), at(s * 0.066, 1.222, 0.110)], 0.037, 0.017, { steps: 46, tip: 4.0 });
  strand([place(s * 66, 48, 0.013), place(s * 84, 14, 0.019), at(s * 0.102, 1.480, 0.006), at(s * 0.112, 1.405, 0.022), at(s * 0.104, 1.345, 0.052), at(s * 0.122, 1.285, 0.074), at(s * 0.128, 1.215, 0.082), at(s * 0.108, 1.165, 0.092)], 0.032, 0.015, { steps: 46, tip: 3.6 });
  strand([place(s * 60, 50, 0.011), place(s * 80, 22, 0.017), at(s * 0.0965, 1.530, 0.010), at(s * 0.0985, 1.470, 0.012), at(s * 0.092, 1.420, 0.026), at(s * 0.098, 1.375, 0.036)], 0.036, 0.013, { steps: 36, tip: 3.0, loose: 0.7 });
  strand([place(s * 74, 46, 0.010), place(s * 95, 14, 0.016), at(s * 0.098, 1.500, -0.018), at(s * 0.106, 1.425, -0.010), at(s * 0.114, 1.350, 0.010), at(s * 0.106, 1.290, 0.030)], 0.040, 0.014, { steps: 38, tip: 3.4, loose: 0.8 });
  strand([place(s * 62, 44, 0.020), at(s * 0.094, 1.520, 0.034), at(s * 0.096, 1.452, 0.050), at(s * 0.112, 1.405, 0.062), at(s * 0.102, 1.372, 0.080)], 0.009, 0.006, { steps: 28, tip: 2.0 });
}

function back(): void {
  const rows = [{ n: 13, from: 78, out: 1.0, long: 0.0, inner: 0, width: 0.066 }, { n: 11, from: 104, out: 0.80, long: 0.05, inner: 1, width: 0.074 }];
  for (const row of rows) for (let i = 0; i < row.n; i++) {
    const f = i / (row.n - 1), az = lerp(row.from, 360 - row.from, f), a = degToRad(az), x = Math.sin(a), z = Math.cos(a), k = random(serial), m = random(serial + 40);
    const edge = Math.abs(x), end = 0.955 + 0.10 * edge * k - row.long + 0.07 * (m - 0.5), turn = (k - 0.5) * 0.045, o = row.out;
    const behind = (y: number, r: number, w: number): Vector3 => at(x * r * o + turn * w, y, Math.min(z * r * 0.62, 0.02) * o - 0.055 - 0.02 * w);
    strand([place(az, 40, 0.010), place(az, 8, 0.016), at(x * 0.108 * o, 1.470, z * 0.092 * o - 0.030), behind(1.385, 0.150, 0.3), behind(1.285, 0.205 + 0.02 * k, -0.8), behind(1.180, 0.228 + 0.02 * m, 0.9), behind(1.085, 0.238, -0.7), behind(lerp(1.085, end, 0.62), 0.222, 1.0), behind(end, 0.190 + 0.05 * k, -0.5)], row.width, 0.024, { steps: 52, tip: 4.2, root: 0.45, inner: row.inner });
  }
  for (let i = 0; i < 8; i++) {
    const s = i % 2 === 0 ? 1 : -1, k = random(i + 300), m = random(i + 90), az = 180 - s * lerp(62, 96, k), a = degToRad(az), x = Math.sin(a) * (s > 0 ? 1 : 0.58), low = lerp(1.24, 1.02, m);
    strand([place(az, 12, 0.014), at(x * 0.112, 1.460, -0.040), at(x * 0.168, 1.370, -0.070), at(x * 0.222, lerp(1.370, low, 0.45), -0.074), at(x * 0.232, lerp(1.370, low, 0.78), -0.070), at(x * (0.268 + 0.02 * m), low, -0.058), at(x * 0.236, low - 0.030, -0.040)], 0.042, 0.027, { steps: 46, tip: 3.8 });
  }
}

function plait(): Stamp[] {
  const out: Stamp[] = [], n = 34, lean = degToRad(24);
  const spine = (f: number, lift: number): Vector3 => {
    const a = degToRad(lerp(-101, 101, f)), y = Math.cos(a) * Math.cos(lean), z = Math.cos(a) * Math.sin(lean) - 0.10 * Math.abs(Math.sin(a));
    return place(Math.atan2(Math.sin(a), z) * 180 / Math.PI, Math.asin(y / Math.hypot(Math.sin(a), y, z)) * 180 / Math.PI, lift);
  };
  for (let i = 0; i < n; i++) {
    const f = (i + 0.5) / n, s = i % 2 === 0 ? 1 : -1, c = spine(f, 0.013), along = spine(Math.min(1, f + 0.01), 0.013).sub(spine(Math.max(0, f - 0.01), 0.013)).normalize(), up = c.clone().sub(MID).normalize(), over = up.clone().cross(along).normalize();
    const p = (u: number, v: number, h: number): Vector3 => c.clone().addScaledVector(along, u).addScaledVector(over, v * s).addScaledVector(up, h);
    out.push(lock([p(-0.017, -0.004, -0.004), p(-0.006, 0.009, 0.006), p(0.008, 0.007, 0.006), p(0.020, -0.007, -0.004)], 16, (t) => 0.0185 * Math.pow(Math.sin(Math.PI * lerp(0.08, 0.94, t)), 0.6), (t) => 0.0155 * Math.pow(Math.sin(Math.PI * lerp(0.08, 0.94, t)), 0.6), () => up));
  }
  return out;
}

function cap(): Stamp {
  const low = (az: number): number => { const a = Math.abs(az > 180 ? az - 360 : az); return a < 58 ? 46 : a < 84 ? lerp(46, -4, (a - 58) / 26) : a < 110 ? lerp(-4, -46, (a - 84) / 26) : -46; };
  const s = grid(120, 22, (u, v) => { const az = (1 - u) * 360; return place(az, lerp(89.5, low(az), v), 0.0085 + 0.0010 * Math.sin(degToRad(az) * 26) * v); }, true);
  let vote = 0;
  for (let i = 0; i < s.position.length; i += 3) vote += s.position[i] * s.normal[i] + (s.position[i + 1] - MID.y) * s.normal[i + 1] + s.position[i + 2] * s.normal[i + 2];
  if (vote < 0) for (let i = 0; i < s.normal.length; i++) s.normal[i] *= -1;
  return facing(s);
}

fringe(); sides(1); sides(-1);
const veil = strands.length;
back();
const shell = cap(), braid = plait();

const dye = (s: Strand) => (_u: number, v: number, out: Color): void => { out.copy(s.inner ? SHADOW : LILAC).lerp(PLUM, s.inner ? 0 : 0.55 * smoothstep(v, 0.45, 1.0)); };

export type Sway = { trail: Trail; time: number };

function bent(p: Vector3, s: Strand, sway: Sway): Vector3 {
  const free = smoothstep(1.505 - p.y, 0, 0.42), k = s.loose, t = sway.time, phase = s.id * 1.37;
  const lag = Math.pow(free, 1.2) * (0.72 + 0.28 * Math.sin(phase));
  const out = sway.trail.carry("head", p, lag).lerp(sway.trail.carry("chest", p, lag), 0.85 * smoothstep(1.47 - p.y, 0, 0.20));
  const gust = 0.55 + 0.45 * Math.sin(t * 0.8 - 0.6), swing = Math.sin(t * 2.1 + phase * 0.35 - free * 3.4);
  out.x += k * Math.pow(free, 1.3) * (0.030 * gust + 0.018 * swing);
  out.z += k * free * (0.010 * Math.sin(t * 1.7 + phase) + 0.008 * swing);
  out.y += k * free * free * 0.012 * Math.sin(t * 2.1 + phase * 0.35 - free * 3.4 + 1.2);
  if (free < 0.02) out.x += k * 0.0012 * Math.sin(t * 2.6 + phase) * smoothstep(MID.y + 0.03 - p.y, 0, 0.08);
  return out;
}

export function comb(weave: Weave, sway: Sway): void {
  const { head } = sway.trail.past[0];
  const centre = MID.clone().applyMatrix4(head), rigid = (s: Stamp): Stamp => {
    const p = new Vector3(), out: Stamp = { position: s.position.slice(), normal: s.normal.slice(), uv: s.uv, index: s.index };
    for (let i = 0; i < out.position.length; i += 3) { p.fromArray(s.position, i).applyMatrix4(head).toArray(out.position, i); p.fromArray(s.normal, i).transformDirection(head).toArray(out.normal, i); }
    return out;
  };
  weave.add(rigid(shell), LILAC, tone(HAIR, 0.42), (u, v) => [900 + ((u * 40) % 1) * 0.98 + 0.01 + Math.floor(u * 40), lerp(1.655, 1.45, v)]);
  braid.forEach((s, i) => weave.add(rigid(s), LILAC, tone(HAIR, 0.56), (u, v) => [700 + i + 0.5 + 0.49 * Math.cos(u * Math.PI * 2), 2 + v]));
  for (const s of strands) {
    const points = s.rest.map((p) => bent(p, s, sway)), n = s.rest.length - 1;
    const stamp = lock(points, s.steps, s.wide, s.deep, (_t, p) => at(p.x - centre.x, Math.max(0, p.y - centre.y) + Math.min(0, p.y - centre.y) * 0.25 * smoothstep(p.y, 1.35, 1.6), p.z - centre.z + 0.045 * smoothstep(1.5 - p.y, 0, 0.2)));
    weave.add(stamp, dye(s), tone(HAIR, s.inner ? 0.24 : 0.5), (u, v) => { const i = Math.min(n - 1, Math.floor(v * n)); return [s.id + 0.5 + 0.49 * Math.cos(u * Math.PI * 2), lerp(s.rest[i].y, s.rest[i + 1].y, v * n - i)]; });
  }
}

export function overFace(): { position: number[]; index: number[] } {
  const rest = new Matrix4(), none = new Vector3(), arm = { shoulder: none, elbow: none, wrist: none };
  const still = new Trail([{ head: rest, chest: rest, hips: rest, left: arm, right: arm }]), out: { position: number[]; index: number[] } = { position: [], index: [] };
  for (const s of strands.slice(0, veil)) {
    const stamp = lock(s.rest.map((p) => bent(p, { ...s, loose: 0 }, { trail: still, time: 0 })), s.steps, s.wide, s.deep, (_t, p) => p.clone().sub(MID)), base = out.position.length / 3;
    out.position.push(...stamp.position);
    for (const i of stamp.index) out.index.push(base + i);
  }
  return out;
}
