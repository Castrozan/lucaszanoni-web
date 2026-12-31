import { Vector3 } from "three";
import { Figure, flesh, rim } from "../../pilot/models/figure";
import { Field, ball, carve, melt, tube } from "../../pilot/models/form";
import { Hang, attach, gemStamp, on, plain } from "../../pilot/models/kit";
import { Rig } from "../../pilot/models/rig";
import { Sculpt, clamp, mix, smoothstep } from "../../pilot/models/sculpt";
import { cut, hem } from "../../pilot/models/seams";
import { CLOTH, GEAR } from "../../pilot/src/player/toon";
import { EMERALD, GOLD, SILK } from "./colours";
import { blossom } from "./lily";
import { at, metal, moved } from "./shape";

export async function buildBodice(rig: Rig, fig: Figure, wear: Sculpt): Promise<void> {
  const joint = (name: string): number => rig.id.get(name)!;
  const weigh = flesh(rig, fig);
  const live: Hang = (x, y, z, _u, _v, load) =>
    weigh(x, y, z, (bone, share) => load.add(bone, share));
  const chest: Field = (x, y, z) => {
    const swell = ball(
      Math.abs(x),
      y,
      z,
      0.047,
      1.222,
      0.066,
      0.05,
      0.047,
      0.043,
    );
    return melt(fig.core(x, y, z), swell, 0.034) - 0.0052;
  };
  const neckline = (x: number, z: number): number => {
    const ax = Math.abs(x),
      front =
        1.262 +
        0.02 * Math.exp(-(((ax - 0.05) / 0.032) ** 2)) -
        0.004 * Math.exp(-((ax / 0.01) ** 2));
    return mix(1.236, front, smoothstep(-0.03, 0.05, z));
  };
  const bust = await carve(
    chest,
    at(-0.17, 0.985, -0.16),
    at(0.17, 1.32, 0.17),
    0.004,
  );
  const bodice = cut(bust, (x, y, z) =>
    Math.min(neckline(x, z) - y, y - 1.012),
  );
  attach(wear, bodice.left, SILK, live, (p) => {
    plain(CLOTH, 0.5)(p);
    p.u = 40 + clamp(p.x / 0.17, -1, 1) * 0.9;
    p.v = p.y;
  });
  for (const edge of bodice.edges)
    attach(wear, hem(edge, 0.004, 0.005, 8), GOLD, live, metal);
  const surface = (y: number, x: number): Vector3 => {
    let near = 0,
      far = 0.3;
    for (let i = 0; i < 24; i++) {
      const m = (near + far) / 2;
      if (chest(x, y, m) < 0) near = m;
      else far = m;
    }
    return at(x, y, near);
  };
  for (const side of [1, -1]) {
    const seam: Vector3[] = [],
      flank: Vector3[] = [];
    for (let i = 0; i <= 16; i++) {
      const t = i / 16,
        y = mix(1.279, 1.03, t);
      seam.push(
        surface(
          y,
          side *
            (0.047 -
              0.018 * smoothstep(0.1, 0.9, t) +
              0.01 * Math.sin(Math.PI * t)),
        ),
      );
      flank.push(rim(side * 1.28, mix(1.245, 1.03, t), 0.0005, chest));
    }
    attach(
      wear,
      tube(seam, 60, 8, () => 0.0031),
      GOLD,
      live,
      metal,
    );
    attach(
      wear,
      tube(flank, 50, 6, () => 0.0022),
      GOLD,
      live,
      metal,
    );
    const strap = [surface(1.278, side * 0.06)];
    for (let i = 1; i <= 8; i++) {
      const t = i / 8,
        p = at(
          side * mix(0.06, 0.03, t),
          mix(1.278, 1.402, t),
          mix(0.1, 0.05, t),
        );
      strap.push(fig.settle(p, 0.0016));
    }
    for (let round = 0; round < 6; round++) {
      const was = strap.map((p) => p.clone());
      for (let i = 1; i < strap.length - 1; i++) {
        strap[i].copy(was[i - 1]).add(was[i + 1]).addScaledVector(was[i], 2).multiplyScalar(0.25);
        strap[i].z = Math.max(strap[i].z, was[i].z);
      }
    }
    attach(
      wear,
      tube(strap, 40, 8, () => 0.0027),
      GOLD,
      live,
      metal,
    );
  }

  const heart = surface(1.262, 0).add(at(0, 0.004, 0.006));
  for (const part of blossom(0.036, 5, 0.32))
    attach(
      wear,
      moved(part.stamp, heart, 0.16),
      part.color,
      on(joint("spine_03")),
      plain(part.kind, part.open),
    );
  const drop = heart.clone().add(at(0, -0.045, 0.001));
  attach(
    wear,
    gemStamp(drop, at(0, 1, 0), at(0, 0.1, 1), 0.0074, 0.0125, 0.008),
    EMERALD,
    on(joint("spine_03")),
    plain(GEAR, 0.7),
  );
  attach(
    wear,
    tube(
      [
        drop.clone().add(at(0, 0.0145, 0)),
        drop.clone().add(at(-0.0092, 0, 0)),
        drop.clone().add(at(0, -0.0148, 0)),
        drop.clone().add(at(0.0092, 0, 0)),
      ],
      36,
      6,
      () => 0.0015,
      true,
    ),
    GOLD,
    on(joint("spine_03")),
    metal,
  );

}
