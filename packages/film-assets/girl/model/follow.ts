import { MathUtils, Matrix4, Vector3 } from "three";
import { Joints } from "./pose";

const RATE = 480, LEAD = 1.5, SECONDS = 10;
export type Key = [time: number, value: number];
export type Track = (t: number) => number;

export function follow(keys: Key[], hz: number, damping: number): Track {
  const n = (SECONDS + LEAD) * RATE, track = new Float32Array(n), w = hz * 2 * Math.PI, lead = 4 * w;
  let aim = keys[0][1], x = aim, v = 0, k = 0;
  for (let i = 0; i < n; i++) {
    const t = i / RATE - LEAD;
    while (k + 1 < keys.length && keys[k + 1][0] <= t) k++;
    aim += (keys[k][1] - aim) * Math.min(1, lead / RATE);
    v += (w * w * (aim - x) - 2 * damping * w * v) / RATE;
    x += v / RATE;
    track[i] = x;
  }
  return (t) => {
    const at = MathUtils.clamp((t + LEAD) * RATE, 0, n - 2), i = Math.floor(at);
    return track[i] + (track[i + 1] - track[i]) * (at - i);
  };
}

export const speed = (track: Track, t: number): number => (track(t + 0.01) - track(t - 0.01)) / 0.02;

export type Stance = { head: Matrix4; chest: Matrix4; hips: Matrix4; left: Joints; right: Joints };
export const LAGS = [0, 0.06, 0.12, 0.18, 0.24, 0.30];

export class Trail {
  constructor(readonly past: Stance[]) {}

  carry(part: "head" | "chest" | "hips", p: Vector3, lag: number): Vector3 {
    const n = this.past.length;
    if (n === 1) return p.clone().applyMatrix4(this.past[0][part]);
    const x = MathUtils.clamp(lag, 0, 1) * (n - 1), i = Math.min(Math.floor(x), n - 2);
    return p.clone().applyMatrix4(this.past[i][part]).lerp(p.clone().applyMatrix4(this.past[i + 1][part]), x - i);
  }

  drag(side: number, joint: keyof Joints, lag: number, most: number): Vector3 {
    const n = this.past.length, x = MathUtils.clamp(lag, 0, 1) * (n - 1), i = Math.min(Math.floor(x), n - 2);
    const arm = (k: number): Vector3 => (side > 0 ? this.past[k].left : this.past[k].right)[joint];
    return arm(i).clone().lerp(arm(i + 1), x - i).sub(arm(0)).clampLength(0, most);
  }
}
