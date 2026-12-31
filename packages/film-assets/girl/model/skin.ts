import { Figure, flesh } from "../../pilot/models/figure";
import { Surface, carve, grid } from "../../pilot/models/form";
import { BLUSH, FLESH, Hang, TAU, attach, plain, toward } from "../../pilot/models/kit";
import { Rig } from "../../pilot/models/rig";
import { Sculpt, mix, smoothstep, trim } from "../../pilot/models/sculpt";
import { SKIN } from "../../pilot/src/player/toon";
import { NECK } from "./colours";
import { at, outward } from "./shape";

export async function buildSkin(rig: Rig, fig: Figure, skin: Sculpt): Promise<void> {
  const joint = (name: string): number => rig.id.get(name)!;
  const weigh = flesh(rig, fig);
  const live: Hang = (x, y, z, _u, _v, load) =>
    weigh(x, y, z, (bone, share) => load.add(bone, share));
  const whole = await carve(
    fig.body,
    at(-0.44, 0.9, -0.17),
    at(0.44, 1.52, 0.17),
    0.0052,
  );
  const seen = trim(whole, (x, y, z) => y > 1.225 || fig.core(x, y, z) > 0.012);
  attach(
    skin,
    seen,
    FLESH,
    live,
    plain(SKIN, 0.5, (p) => {
      const notch =
        Math.exp(-((p.x / 0.01) ** 2) - ((p.y - 1.372) / 0.012) ** 2) *
        (p.z > 0 ? 1 : 0);
      const bone =
        Math.exp(-(((p.y - 1.366 - 0.16 * Math.abs(p.x)) / 0.0045) ** 2)) *
        smoothstep(0.015, 0.035, Math.abs(p.x)) *
        (1 - smoothstep(0.075, 0.1, Math.abs(p.x))) *
        (p.z > 0 ? 1 : 0);
      const chin = p.y - 1.428 - 0.10 * Math.max(0, p.z - 0.01) + 0.05 * Math.abs(p.x);
      toward(p, NECK, 0.85 * smoothstep(-0.004, 0.004, chin) * smoothstep(-0.05, -0.02, p.z));
      toward(
        p,
        BLUSH,
        0.45 * notch +
          0.38 * bone +
          0.35 *
            smoothstep(0.1, 0.13, Math.abs(p.x)) *
            smoothstep(1.3, 1.36, p.y),
      );
    }),
  );
  for (const side of [1, -1]) {
    const tag = side > 0 ? "_l" : "_r";
    const leg: Hang = (_x, y, _z, _u, _v, load) => {
      const k = smoothstep(0.47, 0.55, y);
      load.add(joint("thigh" + tag), k);
      load.add(joint("calf" + tag), 1 - k);
    };
    const bare: Surface = (u, v) =>
      fig.leg(side, mix(0.38, 0.9, v), (1 - u) * TAU, 0);
    attach(
      skin,
      outward(grid(48, 50, bare, true), (y) => fig.bone(side, y)),
      FLESH,
      leg,
      plain(SKIN, 0.5, (p) =>
        toward(
          p,
          BLUSH,
          0.4 *
            Math.exp(-(((p.y - 0.515) / 0.035) ** 2)) *
            smoothstep(0, 0.03, p.z),
        ),
      ),
    );
  }
}
