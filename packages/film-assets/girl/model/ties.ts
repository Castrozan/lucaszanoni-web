import { MathUtils, Matrix4, Vector3 } from "three";
import { Surface, facing, flip, grid, tube } from "../../pilot/models/form";
import { CLOTH, GEAR, tone } from "../../pilot/src/player/toon";
import { GOLD, JADE, LEAF } from "./colours";
import { place } from "./hair";
import { at } from "./shape";
import { Trail } from "./follow";
import { Weave } from "./weave";

const { lerp, smoothstep } = MathUtils;
const TAILS = [
  { drift: -0.150, fall: -0.120, width: 0.040, phase: 0.0, notch: 0.13 },
  { drift: -0.075, fall: -0.205, width: 0.036, phase: 1.7, notch: 0.12 },
  { drift: -0.112, fall: -0.052, width: 0.024, phase: 3.1, notch: 0.16 },
];

export function ties(weave: Weave, trail: Trail, time: number): void {
  const seat = place(-74, 20, 0.022);
  for (const { drift, fall, width, phase, notch } of TAILS) {
    const line = (t: number): Vector3 => {
      const curl = Math.sin(t * 6.4 + phase - time * 1.9);
      return at(
        seat.x + drift * t + 0.014 * t * curl,
        seat.y - 0.008 + fall * t * (0.45 + 0.55 * t) + 0.016 * t * Math.sin(t * 5.2 - time * 2.3 + phase),
        seat.z - 0.010 - 0.030 * t + 0.020 * t * Math.cos(t * 5.6 + phase - time * 1.7),
      );
    };
    const surface: Surface = (u, v) => {
      const s = u * 2 - 1, t = v - notch * (1 - Math.abs(s)) * smoothstep(v, 0.70, 1);
      const along = line(Math.min(1, t + 0.02)).sub(line(Math.max(0, t - 0.02))).normalize();
      const twist = 0.55 * Math.sin(t * 5.0 + phase - time * 1.6);
      const front = at(0.20 + twist, 0.25, 0.95).normalize(), across = front.cross(along).normalize();
      const wide = width * lerp(0.34, 1, smoothstep(t, 0, 0.45)), cup = 0.10 * width * Math.cos(s * Math.PI * 1.5);
      return trail.carry("head", line(t).addScaledVector(across, (s * wide) / 2).add(at(0, 0, cup)), 0.95 * t);
    };
    const cloth = facing(grid(14, 46, surface)), print = (u: number, v: number): [number, number] => [30 + (u * 1.8 - 0.9), v];
    weave.add(cloth, JADE, tone(CLOTH, 0.72), print);
    weave.add(flip({ ...cloth, position: cloth.position.map((x, i) => x - cloth.normal[i] * 0.0012) }), LEAF, tone(CLOTH, 0.66), print);
    const hem = (v: number): Vector3[] => Array.from({ length: 13 }, (_, i) => surface(i / 12, v));
    weave.add(tube(hem(0.94), 60, 8, () => 0.0019), GOLD, tone(GEAR, 0.55));
  }
}
