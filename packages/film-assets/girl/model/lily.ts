import { Vector3 } from "three";
import { Surface, facing, shell, tube } from "../../pilot/models/form";
import { TAU } from "../../pilot/models/kit";
import { mix } from "../../pilot/models/sculpt";
import { CLOTH, GEAR } from "../../pilot/src/player/toon";
import { BRASS, GOLD, PETAL, THROAT } from "./colours";
import { Part, at } from "./shape";

function petal(
  length: number,
  wide: number,
  turn: number,
  rise: number,
  curl: number,
  back: number,
): { face: Surface; edge: Vector3[] } {
  const c = Math.cos(turn),
    s = Math.sin(turn);
  const face: Surface = (u, v) => {
    const side = u * 2 - 1,
      w =
        wide *
        Math.pow(
          Math.sin(Math.PI * Math.min(0.995, 0.1 + 0.9 * Math.pow(v, 0.8))),
          0.75,
        );
    const along = length * v,
      lift = length * (rise * Math.sin(v * 1.9) - curl * v * v * v),
      cup = 0.3 * w * side * side - 0.1 * w * Math.exp(-side * side * 40);
    const ripple =
      0.05 * wide * Math.sin(v * 13 + side * 2) * Math.abs(side) * v;
    const x = side * w,
      r = along * (1 - 0.18 * curl * v * v),
      z = lift + cup + ripple - back;
    return at(x * c + r * s, -x * s + r * c, z);
  };
  const edge: Vector3[] = [];
  for (let i = 0; i <= 14; i++) edge.push(face(0, i / 14));
  for (let i = 14; i >= 0; i--) edge.push(face(1, i / 14));
  return { face, edge };
}

export function blossom(radius: number, petals: number, rise: number): Part[] {
  const out: Part[] = [];
  for (let k = 0; k < petals; k++) {
    const { face, edge } = petal(
      radius,
      radius * 0.4,
      (k / petals) * TAU,
      rise,
      0.16,
      0,
    );
    out.push({
      stamp: facing(shell(10, 14, face, radius * 0.03)),
      color: PETAL,
      kind: CLOTH,
      open: 0.62,
    });
    out.push({
      stamp: tube(edge, 60, 6, () => radius * 0.03),
      color: GOLD,
      kind: GEAR,
      open: 0.55,
    });
  }
  for (let k = 0; k < 5; k++) {
    const a = ((k + 0.5) / 5) * TAU,
      d = at(Math.sin(a) * 0.2, Math.cos(a) * 0.2, 0.46);
    out.push({
      stamp: tube(
        [
          at(0, 0, 0.02 * radius),
          d.clone().multiplyScalar(radius * 0.6),
          d.clone().multiplyScalar(radius),
        ],
        10,
        6,
        () => radius * 0.022,
      ),
      color: GOLD,
      kind: GEAR,
      open: 0.6,
    });
    out.push({
      stamp: tube(
        [
          d.clone().multiplyScalar(radius * 0.96),
          d.clone().multiplyScalar(radius * 1.12),
        ],
        6,
        8,
        () => radius * 0.05,
      ),
      color: BRASS,
      kind: GEAR,
      open: 0.6,
    });
  }
  return out;
}

export function lily(radius: number, rise: number, curl: number): Part[] {
  const out: Part[] = [];
  for (let k = 0; k < 6; k++) {
    const inner = k % 2 === 0,
      { face, edge } = petal(
        radius,
        radius * (inner ? 0.3 : 0.23),
        (k / 6) * TAU + 0.2,
        rise,
        curl,
        inner ? 0 : radius * 0.03,
      );
    out.push({
      stamp: facing(shell(14, 26, face, radius * 0.014)),
      color: PETAL,
      kind: CLOTH,
      open: 0.62,
    });
    out.push({
      stamp: tube(edge, 70, 5, () => radius * 0.0085),
      color: THROAT,
      kind: CLOTH,
      open: 0.6,
    });
    const rib: Vector3[] = [];
    for (let i = 0; i <= 10; i++)
      rib.push(face(0.5, 0.04 + (i / 10) * 0.74).add(at(0, 0, radius * 0.008)));
    out.push({
      stamp: tube(rib, 24, 5, (t) => radius * mix(0.02, 0.004, t)),
      color: THROAT,
      kind: CLOTH,
      open: 0.62,
    });
  }
  for (let k = 0; k < 6; k++) {
    const a = ((k + 0.5) / 6) * TAU,
      r = k === 0 ? 0.04 : 0.24,
      h = k === 0 ? 0.72 : 0.6;
    const tip = at(Math.sin(a) * r, Math.cos(a) * r, h).multiplyScalar(radius);
    out.push({
      stamp: tube(
        [at(0, 0, 0), at(tip.x * 0.35, tip.y * 0.35, tip.z * 0.55), tip],
        14,
        6,
        () => radius * 0.014,
      ),
      color: THROAT,
      kind: CLOTH,
      open: 0.6,
    });
    const cross = at(Math.cos(a), -Math.sin(a), 0.2).multiplyScalar(
      radius * 0.075,
    );
    out.push({
      stamp: tube(
        [
          tip.clone().sub(cross),
          tip.clone().add(at(0, 0, radius * 0.02)),
          tip.clone().add(cross),
        ],
        10,
        7,
        () => radius * 0.03,
      ),
      color: BRASS,
      kind: GEAR,
      open: 0.6,
    });
  }
  return out;
}
