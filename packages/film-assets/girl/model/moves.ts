import { Euler, MathUtils, Quaternion, Vector3 } from "three";
import { HandPose } from "../../pilot/models/fingers";
import { follow, speed } from "./follow";
import { Arm, blend, holding, looseFist, openHand, peaceSign } from "./pose";
import { at } from "./shape";

export const LENGTH = 8.0;
export const FPS = 24;
export const START = 3.35;
export const LAND = 4.65;
export const VOICE = LAND - 0.27;

const { smoothstep, lerp } = MathUtils;
const inOut = (x: number): number => { const t = MathUtils.clamp(x, 0, 1); return t * t * t * (t * (t * 6 - 15) + 10); };
export function zoom(t: number): number {
  const k = inOut((t - START) / (LAND - START)), after = t - LAND;
  return after > 0 ? 1 + 0.022 * Math.exp(-after * 4.2) * Math.sin(after * 9.5) : k;
}

export type Mood = { smile: number; closed: number; wink: number; mouth: number; wide: number; blush: number; lift: number };
export type Moment = {
  hips: Vector3; hipTurn: Quaternion; heels: [number, number]; steps: [Vector3, Vector3]; shoulders: [number, number];
  spine: Quaternion; chest: Quaternion; neck: Quaternion; head: Quaternion;
  left: Arm; right: Arm; glance: Vector3;
};

const side = follow([[-1, 0.030], [0.40, 0.066], [0.68, -0.100], [1.14, 0.030], [1.54, -0.088], [2.06, -0.030], [2.46, 0.062], [2.88, -0.082], [3.40, 0.020], [4.20, 0.042], [5.92, -0.026], [7.08, 0.022]], 1.5, 0.66);
const rise = follow([[-1, -0.010], [0.40, -0.060], [0.66, 0.034], [1.00, -0.022], [1.40, 0.006], [1.62, -0.016], [2.04, 0.0], [2.50, -0.052], [2.84, 0.034], [3.12, -0.016], [3.46, -0.040], [4.20, 0.016], [4.62, -0.006], [5.74, -0.014], [5.94, -0.002], [6.90, -0.018], [7.10, 0.0]], 2.7, 0.48);
const turnBody = follow([[-1, -0.26], [0.30, -0.12], [0.66, 0.22], [1.14, -0.07], [1.54, 0.17], [2.10, 0.02], [2.48, -0.12], [2.86, 0.16], [3.46, -0.06], [4.20, 0.09], [5.92, -0.08], [7.08, 0.06]], 1.4, 0.72);
const bow = follow([[-1, 0.03], [0.40, 0.125], [0.68, -0.085], [1.3, -0.02], [3.46, 0.06], [4.20, -0.035], [4.75, 0.02], [5.74, -0.01], [5.94, 0.07], [6.92, 0.02], [7.10, 0.17]], 1.7, 0.64);

const look = follow([[-1, -0.52], [0.16, 0.05], [1.9, 0.10], [2.7, 0.03], [3.50, -0.04], [4.2, 0.06], [5.90, -0.05], [7.05, 0.04]], 2.3, 0.75);
const nod = follow([[-1, 0.13], [0.16, -0.05], [0.42, 0.07], [0.70, -0.08], [1.5, 0.0], [3.46, 0.08], [4.20, -0.05], [4.62, 0.04], [5.90, 0.055], [6.92, 0.07], [7.10, -0.02]], 2.4, 0.60);
const tilt = follow([[-1, 0.05], [0.42, 0.04], [0.74, -0.17], [1.18, 0.07], [1.62, -0.13], [2.12, 0.0], [2.48, 0.17], [2.90, -0.12], [3.46, 0.06], [4.22, -0.20], [5.90, 0.15], [7.08, -0.15]], 1.8, 0.58);

const swing = follow([[-1, 0], [0.74, 1.25], [1.12, -1.2], [1.52, 1.0], [1.78, -0.55], [2.02, 0.62], [2.24, -0.30], [2.44, 0.05], [2.86, 1.05], [3.14, -0.75], [3.36, 0]], 2.0, 0.55);
const raise = follow([[-1, 0], [0.40, -0.05], [0.60, 1]], 1.9, 0.62);
const flick = follow([[-1, 0], [0.70, 1]], 2.2, 0.5);
const gather = follow([[-1, 0], [3.42, 1]], 1.6, 0.85);
const pop = follow([[-1, 0], [4.04, -0.24], [4.22, 1]], 2.5, 0.42);
const push = follow([[-1, 0], [6.94, -0.25], [7.10, 1]], 2.1, 0.55);
const twirl = follow([[-1, 0], [5.86, 0.16], [6.02, 0.05], [6.96, -0.10], [7.12, 0.10], [7.40, 0.03]], 2.6, 0.45);
const shut = follow([[-1, 0], [3.50, 0.72]], 2.6, 0.9);
const open = follow([[-1, 0], [4.20, 1]], 3.6, 0.55);

const joy = follow([[-1, 0], [4.36, 0.7], [4.95, 0], [5.92, 1], [6.80, 0.1], [7.10, 1]], 3.4, 0.9);

export const turned = (yaw: number, pitch: number, roll: number): Quaternion => new Quaternion().setFromEuler(new Euler(pitch, yaw, roll, "YXZ"));
const spread = openHand(1, 0.02), limp = openHand(1, 0.95), sign = peaceSign(1), fist = looseFist(1), grip = holding(-1);

function leftHand(t: number): HandPose {
  const loose = (f: number): number => {
    const drag = Math.abs(speed(swing, t - 0.018 * f)) * 0.055, rest = 1 - smoothstep(flick(t - 0.022 * f), 0.1, 0.95);
    return MathUtils.clamp(Math.max(0.10 + 0.03 * f + drag, rest * (0.62 + 0.10 * f)), 0, 1);
  };
  const waving = blend(limp, spread, (f) => 1 - loose(f)), folding = blend(waving, fist, (f) => MathUtils.clamp(shut(t - 0.02 * f), 0, 1));
  return blend(folding, sign, (f) => MathUtils.clamp(open(t - (f < 2 ? 0.03 * f : 0)), 0, 1.06));
}

function wristAt(t: number): Vector3 {
  const up = raise(t), way = MathUtils.clamp(up, 0, 1), s = swing(t);
  const rest = at(0.275, 0.865, 0.075), high = at(0.352 + (s > 0 ? 0.105 : 0.080) * s, 1.565 - 0.024 * s * s + 0.05 * (up - way), 0.150 + 0.012 * s);
  const raised = rest.lerp(high, way).add(at(0.045, -0.02, 0.17).multiplyScalar(Math.sin(Math.PI * way)));
  const g = MathUtils.clamp(gather(t), 0, 1.05), p = pop(t);
  const near = at(0.222, 1.418, 0.212), posed = at(0.200 + 0.10 * twirl(t), 1.462, 0.205 + 0.055 * push(t));
  return raised.lerp(near, g).lerp(posed, p);
}

export function moment(t: number): Moment {
  const breath = Math.sin(t * 1.9), x = side(t), y = rise(t), s = swing(t), ahead = swing(t + 0.05), late = swing(t - 0.09);
  const g = MathUtils.clamp(gather(t), 0, 1), p = pop(t), posed = MathUtils.clamp(p, 0, 1), waving = MathUtils.clamp(raise(t), 0, 1) * (1 - g);
  const f = flick(t), angle = lerp(-1.45, 1.52, f), lean = lerp(0, 0.10 + 0.40 * s - 0.036 * speed(swing, t), MathUtils.clamp(f, 0, 1));
  const waveFingers = at(Math.sin(lean) * Math.max(0, Math.sin(angle)) + 0.12 * (1 - f), Math.sin(angle) * Math.cos(lean), Math.max(0.0, Math.cos(angle)) - 0.05 * f);
  const waveBack = at(lerp(1, 0.14, f), 0.10 * f + 0.8 * Math.max(0, Math.cos(angle)), -1.0 * f);
  const nearFingers = at(-0.02, 1, 0.14), nearBack = at(0.30, 0.10, -0.95);
  const tip = 0.44 - 0.05 * (p - posed) + twirl(t), signFingers = at(Math.sin(tip - 0.32), Math.cos(tip - 0.32), 0.04), signBack = at(0.10, -0.05, -1);
  const left: Arm = {
    wrist: wristAt(t),
    pole: at(lerp(0.35, 0.75, waving) + 0.05 * late * waving, lerp(-0.35, -0.78, Math.max(waving, g)), lerp(-1, -0.16, Math.max(waving, g)) + 0.26 * g),
    fingers: waveFingers.normalize().lerp(nearFingers, g).lerp(signFingers, posed),
    back: waveBack.normalize().lerp(nearBack, g).lerp(signBack, posed),
    hand: leftHand(t),
  };
  const right: Arm = { wrist: at(-0.292, 1.058 + 0.002 * breath, 0.112), pole: at(-0.75, -0.55, -0.45), fingers: at(-0.42, 0.04, 0.90), back: at(-0.90, 0.0, -0.42), hand: grip };
  const yaw = turnBody(t), pitch = bow(t), roll = x * 1.9, arm = MathUtils.clamp(raise(t + 0.03), 0, 1.15);
  return {
    hips: at(x, y, -0.10 * pitch + 0.045 * push(t)),
    hipTurn: turned(yaw * 0.5, pitch * 0.25, roll),
    heels: [Math.max(0, y) + 0.060 * smoothstep(-x, 0.020, 0.080), Math.max(0, y) + 0.040 * smoothstep(x, 0.020, 0.060)],
    steps: [at(0.018, 0, 0.012), at(-0.012, 0, -0.008)],
    shoulders: [lerp(-0.03, 0.17, arm * (1 - 0.45 * g)) + 0.05 * joy(t) + 0.012 * s * waving, 0.02 + 0.05 * joy(t)],
    spine: turned(yaw * 0.75, pitch * 0.6, roll * 0.35 - 0.012 * ahead),
    chest: turned(yaw, pitch - 0.010 * breath, -roll * 0.80 - 0.052 * ahead * waving + 0.04 * waving),
    neck: turned(lerp(yaw, look(t), 0.55), nod(t) * 0.45 + pitch * 0.3, tilt(t) * 0.5),
    head: turned(look(t), nod(t) - 0.008 * breath, tilt(t) + 0.045 * late * waving),
    left,
    right,
    glance: at(lerp(-3.2, 0, smoothstep(t, 0.04, 0.16)), 0, 0),
  };
}

const every = (from: number, to: number, step: number): number[] => Array.from({ length: Math.ceil((to - from) / step) }, (_, i) => from + i * step);
const SHEET = [...every(0, 84, 3), ...every(84, 120, 2), 120, 123, 126, 138, 140, 142, 144, 146, 149, 152, 156, ...every(166, 182, 2), 182, 185, 188];
export const drawn = (frame: number): number => SHEET.findLast((from) => from <= frame) ?? 0;

const calm: Mood = { smile: 0.8, closed: 0, wink: 0, mouth: 0, wide: 0.6, blush: 0.42, lift: 0 };
const glad: Mood = { ...calm, smile: 1, blush: 0.62, lift: 0.3 };
const blink = (from: number, open: Mood): [number, Mood][] => [[from, { ...open, closed: 1 }], [from + 3, { ...open, closed: 0.3 }], [from + 5, open]];
const FACES: [number, Mood][] = [
  [0, calm], ...blink(5, calm), ...blink(46, calm), ...blink(85, calm),
  [105, { ...glad, mouth: 0.40, wide: 0.5, lift: 0.5 }],
  [107, { ...glad, mouth: 1, wide: 0.8, lift: 1 }],
  [113, { ...glad, mouth: 0.72, wide: 1, lift: 0.9 }],
  [120, { ...glad, mouth: 0.30, wide: 0.8, lift: 0.5 }],
  [122, glad],
  [142, { ...glad, wink: 1, lift: 0.5 }],
  [162, { ...glad, wink: 0.3 }],
  [164, glad], ...blink(174, glad),
];
export const face = (frame: number): Mood => FACES.findLast(([from]) => from <= frame)![1];
