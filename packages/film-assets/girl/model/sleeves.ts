import { MathUtils, Vector3 } from "three";
import { Surface, curve, facing, flip, grid, table, tube } from "../../pilot/models/form";
import { TAU } from "../../pilot/models/kit";
import { Stamp } from "../../pilot/models/sculpt";
import { CLOTH, GEAR, tone } from "../../pilot/src/player/toon";
import { DEEP, GOLD, GREEN, SILK } from "./colours";
import { Joints } from "./pose";
import { Trail } from "./follow";
import { Weave } from "./weave";

const { smoothstep, lerp } = MathUtils;
const RADIUS = [[0, 0.0425], [0.18, 0.0455], [0.40, 0.0490], [0.55, 0.0560], [0.72, 0.0700], [0.88, 0.0950], [1, 0.1180]];

function bell(trail: Trail, time: number, side: number, reach: number, grow: number, droop: number): { surface: Surface; axis: (v: number) => Vector3 } {
  const { shoulder: s, elbow: e, wrist: w } = side > 0 ? trail.past[0].left : trail.past[0].right;
  const late = trail.drag(side, "wrist", 0.55, 0.10);
  const along = w.clone().sub(e).normalize(), slid = smoothstep(along.y, 0.15, 0.85), far = 0.24 + reach * lerp(1.5, 0.85, slid);
  const path = [s.clone().lerp(e, 0.47), s.clone().lerp(e, 0.74), e.clone().lerp(s, 0.06), e.clone().lerp(w, 0.24), e.clone().lerp(w, far)];
  const axis = (v: number): Vector3 => curve(path, v);
  const first = e.clone().sub(s).normalize(), start = new Vector3(0, 0, 1).addScaledVector(first, -first.z).normalize();
  const frames: { t: Vector3; a: Vector3; b: Vector3 }[] = [];
  let a = start;
  for (let i = 0; i <= 80; i++) {
    const t = axis(Math.min(1, i / 80 + 0.01)).sub(axis(Math.max(0, i / 80 - 0.01))).normalize();
    a = a.clone().addScaledVector(t, -a.dot(t)).normalize();
    frames.push({ t, a, b: t.clone().cross(a) });
  }
  const fore = w.clone().sub(e).normalize(), upper = s.clone().sub(e).normalize(), near = fore.dot(upper), apart = Math.sqrt(Math.max(1e-6, 1 - near * near));
  const toward = upper.clone().addScaledVector(fore, -near).divideScalar(apart);
  const room = (p: Vector3): number => near <= 0.02 ? 1 : Math.max(0.037, (p.clone().sub(e).dot(fore) * apart - 0.060) / near);
  const mouth = e.clone().lerp(w, 0.16);
  const tucked = (p: Vector3): Vector3 => {
    const past = p.clone().sub(mouth).dot(fore);
    if (past <= 0) return p;
    const off = p.clone().sub(e), wide = off.addScaledVector(fore, -off.dot(fore)).length();
    return p.addScaledVector(fore, -past * (1 - smoothstep(wide, 0.090, 0.115)));
  };
  const surface: Surface = (u, v) => {
    const f = frames[Math.round(v * 80)], angle = u * TAU, c = Math.cos(angle), d = Math.sin(angle);
    const out = f.a.clone().multiplyScalar(c).addScaledVector(f.b, d), hang = 0.5 - 0.5 * out.y, open = smoothstep(v, 0.42, 1);
    const sink = new Vector3(0, -1, 0).addScaledVector(f.t, f.t.y), pull = sink.length(), fall = sink.divideScalar(Math.max(pull, 1e-3));
    const low = 0.5 + 0.5 * out.dot(fall), limp = open * smoothstep(pull, 0.05, 0.45);
    const flutter = Math.sin(angle * 5 + time * 2.3 + side) * 0.5 + Math.sin(angle * 3 - time * 1.7) * 0.5;
    const r = table(RADIUS, v) + grow * smoothstep(v, 0.4, 0.8) + 0.016 * open * open * flutter + 0.0020 * Math.sin(v * 46 + 3 * Math.sin(angle)) * smoothstep(v, 0.20, 0.36) * smoothstep(1 - v, 0.36, 0.52);
    const middle = axis(v), lean = out.dot(toward), most = lean > 0.05 ? room(middle) / lean : 1;
    const fit = lerp(r, Math.min(r, most), smoothstep(v, 0.50, 0.66));
    const p = middle.addScaledVector(out, fit * (1 - 0.34 * limp * (1 - low))).addScaledVector(f.t, 0.022 * open * Math.pow(Math.abs(Math.sin(angle * 2.5)), 0.8) * smoothstep(v, 0.8, 1));
    p.y -= droop * Math.pow(open, 1.5) * Math.pow(hang, 1.25);
    p.addScaledVector(fall, limp * (0.012 + 0.085 * Math.pow(low, 1.6)));
    const across = f.t.clone().cross(fall).normalize();
    p.addScaledVector(across, -0.30 * limp * fit * out.dot(across));
    p.x += side * 0.010 * open * hang * Math.sin(time * 1.9 + 0.7);
    p.addScaledVector(late, 0.7 * open * open);
    return v < 0.66 ? tucked(p) : p;
  };
  return { surface, axis };
}

function outside(s: Stamp, axis: (v: number) => Vector3): Stamp {
  let vote = 0;
  for (let i = 0; i < s.position.length / 3; i += 7) { const m = axis(s.uv[i * 2 + 1]); vote += (s.position[i * 3] - m.x) * s.normal[i * 3] + (s.position[i * 3 + 1] - m.y) * s.normal[i * 3 + 1] + (s.position[i * 3 + 2] - m.z) * s.normal[i * 3 + 2]; }
  if (vote < 0) for (let i = 0; i < s.normal.length; i++) s.normal[i] *= -1;
  return facing(s);
}

const inset = (s: Stamp, by: number): Stamp => { const p = s.position.map((x, i) => x - s.normal[i] * by); return flip({ ...s, position: p }); };

function rim(surface: Surface, v: number, steps: number): Vector3[] { return Array.from({ length: steps }, (_, i) => surface(i / steps, v)); }

export function sleeve(weave: Weave, trail: Trail, side: number, time: number): void {
  const j = side > 0 ? trail.past[0].left : trail.past[0].right;
  const outer = bell(trail, time, side, 0.30, 0, 0.115), cloth = outside(grid(128, 80, outer.surface, true), outer.axis);
  weave.add(cloth, SILK, tone(CLOTH, 0.5), (u, v) => [20 + ((u + 0.25) % 1) * 1.8 - 0.9, v]);
  weave.add(inset(cloth, 0.0022), GREEN, tone(CLOTH, 0.40), (u, v) => [30 + (u * 1.8 - 0.9), v]);
  const lining = bell(trail, time, side, 0.31, -0.009, 0.118), under = outside(grid(128, 40, (u, v) => { const w = 0.74 + 0.26 * v; return lining.axis(w).lerp(lining.surface(u, w), lerp(0.02, 1, smoothstep(v, 0, 0.50))); }, true), (v) => lining.axis(0.74 + 0.26 * v));
  weave.add(under, GREEN, tone(CLOTH, 0.52), (u, v) => [30 + (u * 1.8 - 0.9), v]);
  weave.add(inset(under, 0.0018), DEEP, tone(CLOTH, 0.18), (u, v) => [30 + (u * 1.8 - 0.9), v]);
  const gold = tone(GEAR, 0.55);
  weave.add(tube(rim(outer.surface, 1, 72), 150, 8, () => 0.0036, true), GOLD, gold);
  weave.add(tube(rim(outer.surface, 0.93, 72), 150, 6, () => 0.0014, true), GOLD, gold);
  weave.add(tube(rim(lining.surface, 1, 72), 150, 8, () => 0.0032, true), GOLD, gold);
  for (const [v, r] of [[0, 0.0052], [0.055, 0.0024]]) weave.add(tube(rim((u, w) => outer.surface(u, w), v, 40), 80, 8, () => r, true), GOLD, gold);
  const { elbow: e, wrist: w } = j, way = w.clone().sub(e).normalize(), a = new Vector3(0, 1, 0.3).addScaledVector(way, -new Vector3(0, 1, 0.3).dot(way)).normalize(), b = way.clone().cross(a);
  for (const [back, r, thick] of [[0.032, 0.0280, 0.0036], [0.044, 0.0290, 0.0020]]) {
    const c = w.clone().addScaledVector(way, -back);
    weave.add(tube(Array.from({ length: 24 }, (_, i) => c.clone().addScaledVector(a, Math.cos(i / 24 * TAU) * r).addScaledVector(b, Math.sin(i / 24 * TAU) * r * 0.9)), 60, 8, () => thick, true), GOLD, gold);
  }
}
