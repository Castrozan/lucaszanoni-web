import { MathUtils, Vector3 } from "three";
import { rim, trunk } from "../../pilot/models/figure";
import { Surface, facing, flip, grid, table, tube } from "../../pilot/models/form";
import { TAU } from "../../pilot/models/kit";
import { Stamp } from "../../pilot/models/sculpt";
import { CLOTH, GEAR, tone } from "../../pilot/src/player/toon";
import { DEEP, GOLD, GREEN, MINT, SILK } from "./colours";
import { blossom } from "./lily";
import { at, moved, outward } from "./shape";
import { Trail } from "./follow";
import { Weave } from "./weave";

const { smoothstep, lerp } = MathUtils;
const WAIST = 1.085, gold = tone(GEAR, 0.55);
const FLARE = [[0, 0.104], [0.05, 0.134], [0.12, 0.170], [0.20, 0.202], [0.30, 0.236], [0.46, 0.276], [0.6, 0.30]];
const centre = (): Vector3 => at(0, 0, 0.022);

function hung(a: number, drop: number, lift: number, time: number): Vector3 {
  const r = table(FLARE, drop) + lift, k = drop / 0.46, sway = k * (0.010 * Math.sin(time * 1.6 + a) + 0.007 * Math.sin(time * 2.7 - a * 2) + 0.010);
  return at(Math.sin(a) * r + sway, WAIST - drop + 0.006 * k * Math.sin(time * 1.6 + a + 1), 0.022 + Math.cos(a) * r * 0.86 + sway * 0.4);
}

function twoSided(weave: Pick<Weave, "add">, surface: Surface, nu: number, nv: number, thick: number, front: Parameters<Weave["add"]>[1], back: Parameters<Weave["add"]>[1], sheet: number, closed = false, open = 0.5): void {
  const s = outward(grid(nu, nv, surface, closed), centre), print = (u: number, v: number): [number, number] => [sheet + (u * 2 - 1) * 0.98, v];
  weave.add(s, front, tone(CLOTH, open), print);
  weave.add(flip({ ...s, position: s.position.map((x, i) => x - s.normal[i] * thick) }), back, tone(CLOTH, 0.22), print);
}

function panel(weave: Pick<Weave, "add">, middle: number, half: number, long: number, lift: number, time: number, sheet: number, point: number): void {
  const surface: Surface = (u, v) => {
    const s = u * 2 - 1, reach = long * (1 - point * Math.pow(Math.abs(s), 2.3)), drop = 0.012 + v * reach, wide = half * lerp(1, 0.86, smoothstep(v, 0.5, 1));
    return hung(middle + s * wide, drop, lift + 0.012 * (1 - s * s) * smoothstep(v, 0.1, 0.7) + 0.006 * Math.sin(v * 5 + s * 3 + time * 1.4) * v, time);
  };
  twoSided(weave, surface, 22, 24, 0.0024, SILK, MINT, sheet);
  const edge: Vector3[] = [];
  for (let i = 1; i <= 14; i++) edge.push(surface(0, i / 14));
  for (let i = 1; i < 18; i++) edge.push(surface(i / 18, 1));
  for (let i = 14; i >= 1; i--) edge.push(surface(1, i / 14));
  weave.add(tube(edge, 130, 8, () => 0.0036), GOLD, gold);
}

function ribbon(weave: Pick<Weave, "add">, points: (t: number) => Vector3, across: (t: number) => Vector3, width: (t: number) => number, notch: number, trim: boolean): void {
  const surface: Surface = (u, v) => { const s = u * 2 - 1, t = v - notch * (1 - Math.abs(s)) * smoothstep(v, 0.7, 1), p = points(t), n = across(t); return p.addScaledVector(n, s * width(t) / 2); };
  const s = facing(grid(12, 34, surface)), print = (u: number, v: number): [number, number] => [30 + (u * 1.8 - 0.9), v];
  weave.add(s, GREEN, tone(CLOTH, 0.5), print);
  weave.add(flip({ ...s, position: s.position.map((x, i) => x - s.normal[i] * 0.0020) }), DEEP, tone(CLOTH, 0.42), print);
  if (!trim) return;
  for (const [v, r] of [[0.90, 0.0030], [0.945, 0.0014]]) weave.add(tube(Array.from({ length: 9 }, (_, i) => surface(i / 8, v).addScaledVector(new Vector3().fromArray(s.normal, 0), 0.0012)), 30, 6, () => r), GOLD, gold);
}

const flower: { stamp: Stamp; part: ReturnType<typeof blossom>[number] }[] = blossom(0.052, 5, 0.26).map((part) => ({ part, stamp: moved(part.stamp, at(0, 1.086, 0.204), 0.05) }));

const band: Surface = (u, v) => { const a = u * TAU, p = rim(a, lerp(1.050, 1.122, v), 0.0095 + 0.0035 * Math.sin(v * Math.PI) + 0.0022 * Math.sin(v * 19 + 1.6 * Math.sin(a * 2)), trunk); return p; };
const sash = outward(grid(96, 22, band, true), centre);

function bow(weave: Pick<Weave, "add">, time: number): void {
  for (const s of [1, -1]) for (const [tall, long, low, sheet] of [[0.050, 0.150, -0.050, 1], [0.058, 0.162, 0.004, 0]] as const) {
    const flutter = 0.004 * Math.sin(time * 2 + s + sheet);
    const shape = (u: number, v: number, front: number): Vector3 => {
      const w = u * 2 - 1, spread = 0.015 + tall * Math.pow(v, 0.62), out = v * (1 - 0.10 * (1 - w * w));
      const fold = 0.0060 * Math.cos(w * 9.5 + 0.6 * s) * smoothstep(v, 0.02, 0.35), puff = 0.021 * Math.sin(Math.PI * Math.min(1, 0.10 + v * 0.86)) * (1 - w * w * 0.8);
      return at(s * (0.010 + long * out), 1.086 + low * v * (0.7 + 0.3 * v) + w * spread + flutter * v, 0.168 - 0.050 * v * v - 0.010 * sheet + front * (0.003 + puff + fold));
    };
    for (const f of [1, -1]) {
      const g = grid(40, 30, (u, v) => shape(u, v, f)), side = g.normal[(20 * 31 + 15) * 3 + 2] * f;
      if (side < 0) for (let i = 0; i < g.normal.length; i++) g.normal[i] *= -1;
      weave.add(facing(g), f > 0 ? GREEN : DEEP, tone(CLOTH, f > 0 ? 0.52 : 0.3), (u, v) => [30 + (u * 1.8 - 0.9), v]);
    }
    weave.add(tube(Array.from({ length: 15 }, (_, i) => shape(i / 14, 1, 0.4)), 40, 7, () => 0.0028), GOLD, gold);
  }
}

class Worn {
  constructor(private readonly weave: Weave, private readonly trail: Trail) {}

  add(s: Stamp, dye: Parameters<Weave["add"]>[1], alpha: number, print?: Parameters<Weave["add"]>[3]): void {
    const p = new Vector3(), position = s.position.slice();
    for (let i = 0; i < position.length; i += 3) {
      p.fromArray(position, i);
      this.trail.carry("hips", p, 0.85 * smoothstep(WAIST - 0.02 - p.y, 0, 0.55)).toArray(position, i);
    }
    this.weave.add({ ...s, position }, dye, alpha, print);
  }
}

export function skirt(cloth: Weave, trail: Trail, time: number): void {
  const weave = new Worn(cloth, trail);
  const under: Surface = (u, v) => { const a = (1 - u) * TAU, fold = Math.sin(a * 22); return hung(a, 0.03 + v * 0.445, -0.012 + 0.012 * fold * v + 0.004 * Math.sin(a * 5 + time * 2) * v, time); };
  twoSided(weave, under, 264, 16, 0.0020, MINT, DEEP, 30, true, 0.46);
  const lace: Vector3[] = Array.from({ length: 264 }, (_, i) => under(i / 264, 0.985));
  weave.add(tube(lace, 400, 5, () => 0.0018, true), SILK, tone(CLOTH, 0.6));
  for (const [middle, half] of [[Math.PI, 0.62], [2.30, 0.52], [-2.30, 0.52]]) panel(weave, middle, half, 0.40, 0.006, time, 10, 0.30);
  for (const s of [1, -1]) { panel(weave, s * 1.42, 0.50, 0.415, 0.012, time, 10, 0.30); panel(weave, s * 0.56, 0.47, 0.425, 0.018, time, 10, 0.32); }
  for (const s of [1, -1]) {
    const wing: Surface = (u, v) => { const f = u, a = s * lerp(0.10, 2.9, f), long = lerp(0.055, 0.185, smoothstep(f, 0, 0.36)) * (1 + 0.06 * Math.sin(f * 9)); return hung(a, 0.004 + v * long, 0.030 + 0.010 * v + 0.004 * Math.sin(a * 6 + time), time); };
    twoSided(weave, wing, 60, 12, 0.0022, SILK, MINT, 100);
    const hem: Vector3[] = Array.from({ length: 41 }, (_, i) => wing(i / 40, 1));
    weave.add(tube(hem, 120, 8, () => 0.0040), GOLD, gold);
    weave.add(tube(Array.from({ length: 41 }, (_, i) => wing(i / 40, 0.88)), 100, 6, () => 0.0014), GOLD, gold);
  }
  weave.add(sash, GREEN, tone(CLOTH, 0.5), (u, v) => [30 + (v * 1.8 - 0.9) * 0.6, u * 8]);
  bow(weave, time);
  for (const s of [1, -1]) {
    const line = (t: number): Vector3 => { const p = hung(s * (0.10 + 0.13 * t), 0.02 + 0.33 * t, 0.052 + 0.010 * Math.sin(t * 6 + time * 1.5 + s), time); p.x += 0.010 * t * Math.sin(time * 1.5 + s); return p; };
    ribbon(weave, line, () => at(1, -0.10 * s, 0.05).normalize(), (t) => lerp(0.040, 0.082, t), 0.10, true);
    const trail = (t: number): Vector3 => at(s * (0.10 + 0.17 * t) + 0.05 * t * t * (1 + 0.5 * Math.sin(time * 1.3)) + 0.018 * t * Math.sin(time * 1.9 - t * 5 + s), 1.075 - 0.70 * t + 0.05 * t * t, -0.115 - 0.20 * Math.sin(t * 1.7) + 0.020 * t * Math.sin(time * 1.6 - t * 4));
    ribbon(weave, trail, (t) => at(0.80, 0.15 * s, 0.55 * Math.cos(t * 3 + time * 0.8)).normalize(), (t) => lerp(0.05, 0.105, smoothstep(t, 0, 0.6)), 0.08, true);
  }
  for (const { part, stamp } of flower) weave.add(stamp, part.color, tone(part.kind, part.open));
}
