import { Color, Vector3 } from "three";
import { facing, tube } from "../../pilot/models/form";
import { TAU, gemStamp } from "../../pilot/models/kit";
import { Stamp, mix } from "../../pilot/models/sculpt";
import { CLOTH, GEAR } from "../../pilot/src/player/toon";
import { EMERALD, GOLD } from "./colours";
import { lily } from "./lily";
import { Part, at } from "./shape";

export function staff(): { part: Part; at: Vector3; up: boolean }[] {
  const out: { part: Part; at: Vector3; up: boolean }[] = [],
    origin = at(0, 0, 0);
  const put = (
    stamp: Stamp,
    color: Color,
    kind = GEAR,
    open = 0.55,
    up = false,
    where = origin,
  ): void => {
    out.push({ part: { stamp, color, kind, open }, at: where, up });
  };
  const line = (from: number, to: number, r: number, color = GOLD): void =>
    put(
      tube(
        [at(0, from, 0), at(0, (from + to) / 2, 0), at(0, to, 0)],
        24,
        18,
        () => r,
      ),
      color,
    );
  line(0.0, 1.5, 0.0105);
  for (const [y, h, r] of [
    [0.012, 0.012, 0.016],
    [0.07, 0.005, 0.0145],
    [0.62, 0.006, 0.014],
    [1.18, 0.006, 0.014],
    [1.4, 0.016, 0.0165],
    [1.43, 0.006, 0.02],
    [1.5, 0.008, 0.0165],
    [1.6, 0.009, 0.0165],
    [1.617, 0.005, 0.021],
  ] as const)
    line(y - h, y + h, r);
  put(
    gemStamp(at(0, 1.55, 0), at(0, 1, 0), at(0, 0, 1), 0.02, 0.036, 0.022),
    EMERALD,
    GEAR,
    0.72,
  );
  for (const side of [1, -1]) {
    put(
      tube(
        [
          at(0, 1.505, 0.002),
          at(side * 0.03, 1.55, 0.002),
          at(0, 1.597, 0.002),
        ],
        30,
        8,
        () => 0.0056,
      ),
      GOLD,
    );
    const curl: Vector3[] = [];
    for (let i = 0; i <= 22; i++) {
      const t = i / 22;
      if (t < 0.6)
        curl.push(
          at(
            side * (0.01 + 0.075 * Math.pow(t / 0.6, 1.4)),
            1.625 + 0.155 * (t / 0.6),
            0,
          ),
        );
      else {
        const a = ((t - 0.6) / 0.4) * 4.6,
          r = 0.02 * (1 - (0.55 * (t - 0.6)) / 0.4);
        curl.push(
          at(side * (0.065 + r * Math.cos(a)), 1.782 + r * Math.sin(a), 0),
        );
      }
    }
    put(
      tube(curl, 90, 10, (t) => mix(0.0068, 0.0036, t)),
      GOLD,
    );
  }
  put(
    tube([at(0, 1.6, 0), at(0, 1.68, 0), at(0, 1.75, 0)], 16, 14, (t) =>
      mix(0.014, 0.03, t),
    ),
    new Color(0x8fcf7a),
    CLOTH,
    0.55,
  );
  for (const part of lily(0.185, 0.74, 0.62))
    out.push({ part, at: at(0, 1.7, 0), up: true });
  const six = (y: number, r: number): Vector3[] =>
    [0, 1, 2, 3, 4, 5].map((k) =>
      at(Math.cos((k / 6) * TAU) * r, y, Math.sin((k / 6) * TAU) * r),
    );
  const rings = [
    six(1.74, 0.012),
    six(1.86, 0.029),
    six(1.905, 0.027),
    six(2.0, 0.0008),
  ];
  const crystal: Stamp = { position: [], normal: [], uv: [], index: [] };
  for (let j = 0; j < 3; j++)
    for (let k = 0; k < 6; k++) {
      const q = [
        rings[j][k],
        rings[j][(k + 1) % 6],
        rings[j + 1][(k + 1) % 6],
        rings[j + 1][k],
      ];
      const n = q[2]
          .clone()
          .sub(q[0])
          .cross(q[1].clone().sub(q[3]))
          .normalize(),
        base = crystal.position.length / 3;
      if (n.x * (q[0].x + q[1].x) + n.z * (q[0].z + q[1].z) < 0) n.negate();
      for (const p of q) {
        crystal.position.push(p.x, p.y, p.z);
        crystal.normal.push(n.x, n.y, n.z);
        crystal.uv.push(0, 0);
      }
      crystal.index.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
  put(facing(crystal), new Color(0x7fe8c0), GEAR, 0.75);
  return out;
}
