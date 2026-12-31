import { BufferAttribute, Camera, Color, Group, Mesh, Object3D, PointLight, ShaderMaterial, UniformsLib, UniformsUtils, Vector3 } from "three";
import * as palette from "./model/colours";
import { Girl } from "./model/girl";
import { face, FPS, LENGTH, Moment, Mood, moment } from "./model/moves";
import { small } from "../kit/room";
import { LAGS } from "./model/follow";

const NAMES = {
  dress: palette.GREEN, dressInside: palette.DEEP, underskirt: palette.MINT, silk: palette.SILK, gold: palette.GOLD,
  gem: palette.EMERALD, hair: palette.LILAC, hairTips: palette.PLUM, hairInside: palette.SHADOW, ribbon: palette.JADE, ribbonBack: palette.LEAF,
};
const PARTS = ["skin", "hands", "wear", "face", "hair", "cloth", "staff"] as const;
const STAND = 0.6;

type ArmGoal = Partial<Moment["left"]>;
export type Pose = Moment & { mood: Mood };
export type Goal = Partial<Omit<Pose, "left" | "right" | "mood">> & { left?: ArmGoal; right?: ArmGoal; mood?: Partial<Mood> };
type Baked = { colour: BufferAttribute; spots: Map<Color, number[]> };

export const acting = (time: number): Pose => ({ ...moment(time), mood: face(Math.floor((time % LENGTH) * FPS)) });

function known(what: string, given: object, allowed: object): void {
  for (const [key, value] of Object.entries(given)) {
    if (!(key in allowed)) throw new Error(`${what} has no "${key}". It has: ${Object.keys(allowed).join(", ")}`);
    if (value === undefined) throw new Error(`${what}.${key} is empty`);
    const want = (allowed as Record<string, unknown>)[key];
    if (want instanceof Vector3 && !(value instanceof Vector3 && value.toArray().every(Number.isFinite))) throw new Error(`${what}.${key} needs a new THREE.Vector3 with three numbers`);
    if (typeof want === "number" && !Number.isFinite(value)) throw new Error(`${what}.${key} needs a number`);
  }
}

export class Doll {
  readonly colours = NAMES;
  beat = small() ? 2 / FPS : 1 / FPS;
  private painted = "";
  private drawn = -1;
  readonly parts: Record<string, Object3D>;
  private readonly layers: Record<string, Object3D> = {};
  readonly bones: Object3D;
  readonly group: Group;
  private readonly first = Object.values(NAMES).map((c) => [c, c.clone()] as const);
  private readonly baked: Baked[] = [];
  private goal: Pose = acting(STAND);
  private past: { time: number; goal: Pose }[] = [];

  private constructor(private readonly she: Girl) {
    this.group = she.group;
    this.bones = she.rig.root;
    this.group.add(new PointLight(0x000000, 0, 1));
    for (const name of PARTS) this.layers[name] = new Group();
    for (const o of [...this.group.children]) {
      const part = this.layers[o.name.replace(" outline", "").toLowerCase()];
      if (part !== undefined) part.add(o);
    }
    this.group.add(...Object.values(this.layers));
    this.parts = { hair: this.layers.hair, staff: this.layers.staff };
    const ready = new Set<ShaderMaterial>();
    this.group.traverse((o) => {
      if (!(o instanceof Mesh) || !(o.material instanceof ShaderMaterial) || ready.has(o.material)) return;
      ready.add(o.material);
      if (o.material.lights) o.material.uniforms = Object.assign(UniformsUtils.clone(UniformsLib.lights), o.material.uniforms);
    });
    for (const name of ["skin", "hands", "wear", "face", "staff"]) {
      const colour = (this.layers[name].children[0] as Mesh).geometry.getAttribute("color") as BufferAttribute;
      const spots = new Map<Color, number[]>();
      for (const [c] of this.first) {
        const [r, g, b] = new Float32Array(c.toArray()), at: number[] = [];
        for (let i = 0; i < colour.count; i++) if (colour.getX(i) === r && colour.getY(i) === g && colour.getZ(i) === b) at.push(i);
        if (at.length > 0) spots.set(c, at);
      }
      this.baked.push({ colour, spots });
    }
  }

  static async make(): Promise<Doll> { return new Doll(await Girl.make()); }

  reset(): void {
    for (const [c, was] of this.first) c.copy(was);
    for (const part of Object.values(this.layers)) part.visible = true;
    this.goal = acting(STAND);
    this.past = [];
    this.drawn = -1;
  }

  repaint(): void {
    for (const { colour, spots } of this.baked) {
      for (const [c, at] of spots) for (const i of at) colour.setXYZ(i, c.r, c.g, c.b);
      colour.needsUpdate = true;
    }
  }

  pose = (goal: Goal): void => {
    const base = acting(STAND);
    known("girl.pose", goal, base);
    for (const side of ["left", "right"] as const) if (goal[side]) known(side, goal[side], base[side]);
    if (goal.mood) known("mood", goal.mood, base.mood);
    this.goal = {
      ...base, ...goal,
      left: { ...base.left, ...goal.left }, right: { ...base.right, ...goal.right }, mood: { ...base.mood, ...goal.mood },
    };
  };

  draw(time: number, camera: Camera, dt: number): void {
    const colours = this.mix();
    if (colours !== this.painted) { this.painted = colours; this.she.repaint(); this.drawn = -1; }
    if (time >= this.drawn && time - this.drawn < this.beat) return;
    const since = Math.min(0.2, Math.max(dt, time - this.drawn));
    this.drawn = time;
    this.past = [{ time, goal: this.goal }, ...this.past.filter((one) => one.time <= time && one.time > time - 0.5)];
    const back = (lag: number): Pose => (this.past.find((one) => one.time <= time - lag) ?? this.past[this.past.length - 1]).goal;
    this.she.put(LAGS.map(back), this.goal.mood, time, camera, since);
  }

  film(time: number, camera: Camera): void {
    const frame = Math.floor((time % LENGTH) / this.beat) * Math.round(this.beat * FPS);
    if (frame === this.drawn) return;
    this.drawn = frame;
    this.she.pose(frame, camera);
  }

  wake(): void { this.drawn = -1; }

  private mix = (): string => Object.values(NAMES).map((c) => c.getHex()).join();
}
