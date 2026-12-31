import { Color, Vector3 } from "three";
import { facing, join } from "../../pilot/models/form";
import { plain } from "../../pilot/models/kit";
import { Stamp } from "../../pilot/models/sculpt";
import { GEAR } from "../../pilot/src/player/toon";

export type Part = { stamp: Stamp; color: Color; kind: number; open: number };
export const at = (x: number, y: number, z: number): Vector3 => new Vector3(x, y, z);
export const metal = plain(GEAR, 0.55);

export function moved(
  s: Stamp,
  to: Vector3,
  tilt = 0,
  turn = 0,
  size = 1,
): Stamp {
  const out = join([s]),
    p = new Vector3(),
    x = new Vector3(1, 0, 0),
    y = new Vector3(0, 1, 0);
  for (let i = 0; i < out.position.length; i += 3) {
    p.fromArray(out.position, i)
      .multiplyScalar(size)
      .applyAxisAngle(x, -tilt)
      .applyAxisAngle(y, turn)
      .add(to)
      .toArray(out.position, i);
    p.fromArray(out.normal, i)
      .applyAxisAngle(x, -tilt)
      .applyAxisAngle(y, turn)
      .toArray(out.normal, i);
  }
  return out;
}

export function outward(s: Stamp, middle: (y: number) => Vector3): Stamp {
  let vote = 0;
  for (let i = 0; i < s.position.length; i += 3) {
    const m = middle(s.position[i + 1]);
    vote +=
      (s.position[i] - m.x) * s.normal[i] +
      (s.position[i + 2] - m.z) * s.normal[i + 2];
  }
  if (vote < 0)
    for (let i = 0; i < s.normal.length; i++) s.normal[i] = -s.normal[i];
  return facing(s);
}
