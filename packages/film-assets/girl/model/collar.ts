import { Vector3 } from "three";
import { Figure, rim } from "../../pilot/models/figure";
import { Surface, facing, lock, shell, tube } from "../../pilot/models/form";
import { TAU, attach, gemStamp, on, plain } from "../../pilot/models/kit";
import { Rig } from "../../pilot/models/rig";
import { Sculpt, mix } from "../../pilot/models/sculpt";
import { CLOTH, GEAR } from "../../pilot/src/player/toon";
import { EMERALD, GOLD, GREEN } from "./colours";
import { at, metal } from "./shape";

export function buildCollar(rig: Rig, fig: Figure, wear: Sculpt): void {
  const joint = (name: string): number => rig.id.get(name)!;
  const collarAt = (a: number, y: number, out: number): Vector3 => {
    const p = rim(a, 1.414 + y - 0.006 * Math.cos(a), out, fig.body);
    return p;
  };
  const band: Surface = (u, v) =>
    collarAt(u * TAU, mix(-0.0115, 0.0115, v), 0.0034);
  attach(
    wear,
    facing(shell(72, 4, band, 0.0016, true)),
    GREEN,
    on(joint("neck_01")),
    plain(CLOTH, 0.5),
  );
  for (const y of [-0.0118, 0.0118]) {
    const ring: Vector3[] = [];
    for (let i = 0; i < 40; i++) ring.push(collarAt((i / 40) * TAU, y, 0.0038));
    attach(
      wear,
      tube(ring, 90, 8, () => 0.0023, true),
      GOLD,
      on(joint("neck_01")),
      metal,
    );
  }
  const clasp = collarAt(0, 0, 0.0065);
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * TAU,
      d = at(Math.sin(a), Math.cos(a), 0);
    attach(
      wear,
      lock(
        [
          clasp.clone(),
          clasp.clone().addScaledVector(d, 0.006),
          clasp.clone().addScaledVector(d, 0.0125),
        ],
        10,
        (t) => 0.0088 * Math.sin(Math.PI * Math.min(1, 0.22 + 0.76 * t)),
        () => 0.004,
        () => at(0, 0, 1),
      ),
      GOLD,
      on(joint("neck_01")),
      metal,
    );
  }
  attach(
    wear,
    gemStamp(
      clasp.clone().add(at(0, 0, 0.002)),
      at(0, 1, 0),
      at(0, 0, 1),
      0.0035,
      0.0048,
      0.004,
    ),
    EMERALD,
    on(joint("neck_01")),
    plain(GEAR, 0.7),
  );

}
