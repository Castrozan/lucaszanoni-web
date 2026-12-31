import { Vector3 } from "three";
import { Figure } from "../../pilot/models/figure";
import { Field, Surface, carve, grid, melt, tube } from "../../pilot/models/form";
import { TAU, attach, on, plain } from "../../pilot/models/kit";
import { Rig } from "../../pilot/models/rig";
import { Sculpt, clamp, mix, smoothstep } from "../../pilot/models/sculpt";
import { CLOTH } from "../../pilot/src/player/toon";
import { GOLD, SILK } from "./colours";
import { at, metal, outward } from "./shape";

export async function buildBoots(rig: Rig, fig: Figure, wear: Sculpt): Promise<void> {
  const joint = (name: string): number => rig.id.get(name)!;
  for (const side of [1, -1]) {
    const tag = side > 0 ? "_l" : "_r";
    const top = (a: number): number =>
      0.462 -
      0.04 * Math.exp(-((Math.atan2(Math.sin(a), Math.cos(a)) / 0.55) ** 2));
    const shaft: Surface = (u, v) => {
      const a = (1 - u) * TAU;
      return fig.leg(
        side,
        mix(0.085, top(a), v),
        a,
        0.0065 + 0.006 * smoothstep(0.75, 1, v),
      );
    };
    attach(
      wear,
      outward(grid(48, 40, shaft, true), (y) => fig.bone(side, y)),
      SILK,
      on(joint("calf" + tag)),
      (p) => {
        plain(CLOTH, 0.5)(p);
        p.u = 60;
        p.v = p.y;
      },
    );
    const cuff: Vector3[] = [],
      line: Vector3[] = [];
    for (let i = 0; i < 48; i++) {
      const a = (i / 48) * TAU;
      cuff.push(fig.leg(side, top(a), a, 0.0125));
      line.push(fig.leg(side, top(a) - 0.022, a, 0.0098));
    }
    attach(
      wear,
      tube(cuff, 96, 8, () => 0.0046, true),
      GOLD,
      on(joint("calf" + tag)),
      metal,
    );
    attach(
      wear,
      tube(line, 96, 6, () => 0.002, true),
      GOLD,
      on(joint("calf" + tag)),
      metal,
    );
    const seg = (
      x: number,
      y: number,
      z: number,
      a: Vector3,
      b: Vector3,
      ra: number,
      rb: number,
    ): number => {
      const dx = b.x - a.x,
        dy = b.y - a.y,
        dz = b.z - a.z,
        t = clamp(
          ((x - a.x) * dx + (y - a.y) * dy + (z - a.z) * dz) /
            (dx * dx + dy * dy + dz * dz),
          0,
          1,
        );
      return (
        Math.hypot(x - a.x - dx * t, y - a.y - dy * t, z - a.z - dz * t) -
        mix(ra, rb, t)
      );
    };
    const cx = side * 0.063,
      ankle = at(cx, 0.105, -0.032),
      heel = at(cx, 0.062, -0.046),
      mid = at(cx, 0.062, 0.02),
      toe = at(cx + side * 0.004, 0.036, 0.1);
    const shoe: Field = (x, y, z) => {
      const d = melt(
        melt(
          seg(x, y, z, ankle, heel, 0.04, 0.036),
          seg(x, y, z, heel, mid, 0.036, 0.034),
          0.03,
        ),
        seg(x, y, z, mid, toe, 0.034, 0.03),
        0.03,
      );
      return Math.max(d, 0.014 + 0.022 * smoothstep(0.05, -0.03, z) - y);
    };
    attach(
      wear,
      await carve(
        shoe,
        at(cx - 0.06, 0.0, -0.1),
        at(cx + 0.06, 0.16, 0.15),
        0.0045,
      ),
      SILK,
      on(joint("foot" + tag)),
      (p) => {
        plain(CLOTH, 0.5)(p);
        p.u = 60;
        p.v = p.y;
      },
    );
    const sole: Field = (x, y, z) => {
      const d = melt(
        seg(x, 0, z, at(cx, 0, -0.046), at(cx, 0, 0.02), 0.038, 0.033),
        seg(x, 0, z, at(cx, 0, 0.02), at(toe.x, 0, 0.102), 0.033, 0.034),
        0.02,
      );
      return Math.max(
        d,
        y - 0.016 - 0.022 * smoothstep(0.05, -0.03, z),
        -y,
        0.01 * smoothstep(-0.02, 0.0, z) * (1 - smoothstep(0.045, 0.065, z)) +
          0.018 *
            smoothstep(-0.025, -0.005, z) *
            (1 - smoothstep(0.03, 0.05, z)) -
          y,
      );
    };
    attach(
      wear,
      await carve(
        sole,
        at(cx - 0.06, -0.006, -0.1),
        at(cx + 0.06, 0.05, 0.15),
        0.0045,
      ),
      GOLD,
      on(joint("foot" + tag)),
      metal,
    );
  }
}
