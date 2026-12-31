import { Camera, Group, Matrix4, Mesh, Object3D, Quaternion, Skeleton, SkinnedMesh, Vector3 } from "three";
import { skeleton } from "../../pilot/models/bones";
import { figureOf } from "../../pilot/models/figure";
import { tube } from "../../pilot/models/form";
import { buildHead, shadeFace } from "../../pilot/models/head";
import { attach, on, plain } from "../../pilot/models/kit";
import { Rig, buildRig } from "../../pilot/models/rig";
import { Sculpt } from "../../pilot/models/sculpt";
import { CLOTH, tone } from "../../pilot/src/player/toon";
import { light } from "../../pilot/src/world/light";
import { buildBodice } from "./bodice";
import { buildBoots } from "./boots";
import { buildCollar } from "./collar";
import { GREEN } from "./colours";
import { Face } from "./face";
import { comb, overFace, place } from "./hair";
import { buildHands } from "./hands";
import { lily } from "./lily";
import { drawn, face as faceAt, FPS, Moment, Mood, moment } from "./moves";
import { LAGS, Stance, Trail } from "./follow";
import { clothPaint, hairPaint } from "./paint";
import { Poser } from "./pose";
import { at } from "./shape";
import { buildSkin } from "./skin";
import { skirt } from "./skirt";
import { sleeve } from "./sleeves";
import { staff } from "./staff";
import { dress, toonFace, updateToon } from "./toon";
import { ties } from "./ties";
import { Weave } from "./weave";

const SCALE = at(1.225, 1.135, 1.18);

function pinned(rig: Rig, wear: Sculpt): void {
  const seat = place(-68, 30, 0.030), out = seat.clone().sub(at(0, 1.565, 0)).normalize().add(at(-0.10, 0.10, 0.85)).normalize(), hang = on(rig.id.get("Head")!);
  const side = new Vector3(0, 1, 0).cross(out).normalize(), up = out.clone().cross(side), frame = new Matrix4().makeBasis(side, up, out).setPosition(seat);
  const p = new Vector3();
  for (const part of lily(0.066, 0.62, 0.42)) {
    const s = { ...part.stamp, position: part.stamp.position.slice(), normal: part.stamp.normal.slice() };
    for (let i = 0; i < s.position.length; i += 3) { p.fromArray(s.position, i).applyMatrix4(frame).toArray(s.position, i); p.fromArray(s.normal, i).transformDirection(frame).toArray(s.normal, i); }
    attach(wear, s, part.color, hang, plain(part.kind, part.open));
  }
}

export class Girl {
  readonly group = new Group();
  private readonly hair = new Weave("Hair");
  private readonly cloth = new Weave("Cloth");
  private readonly viewer = new Object3D();
  private readonly restHead: Matrix4;
  private readonly restChest: Matrix4;
  private readonly restHips: Matrix4;

  private constructor(readonly rig: Rig, private readonly poser: Poser, private readonly face: Face) {
    this.restHead = rig.bones.get("Head")!.matrixWorld.clone().invert();
    this.restChest = rig.bones.get("spine_03")!.matrixWorld.clone().invert();
    this.restHips = rig.bones.get("pelvis")!.matrixWorld.clone().invert();
  }

  static async make(): Promise<Girl> {
    const { root, bones } = skeleton(), rig = buildRig(root, bones, []), fig = figureOf(rig), poser = new Poser(rig);
    const part = (): Sculpt => new Sculpt(rig.segments), skin = part(), wear = part(), head = part(), hands = part();
    await buildSkin(rig, fig, skin);
    await buildBodice(rig, fig, wear);
    buildCollar(rig, fig, wear);
    await buildBoots(rig, fig, wear);
    pinned(rig, wear);
    await buildHead(rig, head);
    await shadeFace(head, overFace() as unknown as Sculpt);
    const she = new Girl(rig, poser, new Face(rig.bones.get("Head")!, root));
    await buildHands(rig, hands);
    rig.bones.get("Head")!.scale.copy(SCALE);
    const hang = (name: string, sculpt: Sculpt, paint: Parameters<typeof dress>[1]): void => {
      const mesh = new SkinnedMesh(sculpt.geometry(true), paint);
      mesh.name = name;
      mesh.frustumCulled = false;
      mesh.bindMode = "detached";
      mesh.bind(new Skeleton(rig.joints, rig.inverses), new Matrix4());
      she.group.add(mesh);
      dress(mesh, paint);
    };
    hang("Skin", skin, clothPaint);
    hang("Hands", hands, clothPaint);
    hang("Wear", wear, clothPaint);
    hang("Face", head, toonFace(she.face));
    she.stand();
    she.group.updateMatrixWorld(true);
    she.pose(0, new Object3D() as Camera);
    for (const [weave, paint] of [[she.hair, hairPaint], [she.cloth, clothPaint]] as const) { she.group.add(weave.mesh); dress(weave.mesh, paint); }
    return she;
  }

  private stand(): void {
    const pole = new Weave("Staff"), p = new Vector3();
    for (const { part, at: where, up } of staff()) {
      const s = { ...part.stamp, position: part.stamp.position.slice(), normal: part.stamp.normal.slice() };
      for (let i = 0; i < s.position.length; i += 3) {
        p.fromArray(s.position, i); if (up) p.set(p.x, p.z, -p.y); p.add(where).toArray(s.position, i);
        p.fromArray(s.normal, i); if (up) p.set(p.x, p.z, -p.y); p.toArray(s.normal, i);
      }
      pole.add(s, part.color, tone(part.kind, part.open));
    }
    pole.flush();
    pole.mesh.position.set(-0.292, 0, 0.188);
    this.group.add(pole.mesh);
    dress(pole.mesh as Mesh, clothPaint);
  }

  private stance(now: Moment): Stance {
    const { poser, rig } = this;
    poser.shift("pelvis", now.hips);
    poser.turn("pelvis", now.hipTurn);
    poser.leg(1, now.heels[0], now.steps[0]);
    poser.leg(-1, now.heels[1], now.steps[1]);
    poser.turn("spine_01", now.spine);
    poser.turn("spine_02", now.spine.clone().slerp(now.chest, 0.5));
    poser.turn("spine_03", now.chest);
    poser.turn("neck_01", now.chest.clone().slerp(now.neck, 0.7));
    poser.turn("Head", now.head);
    const lift = (z: number): Quaternion => now.chest.clone().multiply(new Quaternion().setFromAxisAngle(at(0, 0, 1), z));
    poser.turn("clavicle_l", lift(now.shoulders[0]));
    poser.turn("clavicle_r", lift(-now.shoulders[1]));
    rig.root.updateMatrixWorld(true);
    const chest = rig.bones.get("spine_03")!.matrixWorld.clone().multiply(this.restChest);
    const left = poser.arm(1, { ...now.left, wrist: now.left.wrist.clone().applyMatrix4(chest) }), right = poser.arm(-1, now.right);
    rig.root.updateMatrixWorld(true);
    const grown = new Matrix4().makeTranslation(0, 1.446, -0.006).multiply(new Matrix4().makeScale(SCALE.x, SCALE.y, SCALE.z)).multiply(new Matrix4().makeTranslation(0, -1.446, 0.006));
    const hold = (name: string, rest: Matrix4): Matrix4 => rig.bones.get(name)!.matrixWorld.clone().multiply(rest);
    return { head: hold("Head", this.restHead), chest: chest.multiply(grown), hips: hold("pelvis", this.restHips), left, right };
  }

  repaint(): void { this.hair.repaint(); this.cloth.repaint(); }

  pose(frame: number, camera: Camera): void {
    const still = drawn(frame) / FPS;
    this.put(LAGS.map((lag) => moment(still - lag)), faceAt(frame), (frame - frame % 3) / FPS, camera, 1 / FPS);
  }

  put(moments: Moment[], mood: Mood, time: number, camera: Camera, dt: number): void {
    const now = moments[0], past: Stance[] = [];
    for (let i = LAGS.length - 1; i > 0; i--) past[i] = this.stance(moments[i]);
    past[0] = this.stance(now);
    const trail = new Trail(past);
    comb(this.hair, { trail, time });
    this.hair.flush();
    sleeve(this.cloth, trail, 1, time);
    sleeve(this.cloth, trail, -1, time);
    skirt(this.cloth, trail, time);
    ties(this.cloth, trail, time);
    this.cloth.flush();
    this.group.updateMatrixWorld(true);
    camera.getWorldPosition(this.viewer.position);
    this.group.worldToLocal(this.viewer.position);
    this.viewer.position.add(now.glance);
    this.viewer.updateMatrixWorld(true);
    const { face } = this, u = face.uniforms;
    face.mood = mood.smile;
    face.lift = mood.lift;
    u.uMouth.value.set(mood.mouth, mood.wide, mood.smile, mood.blush);
    face.update(this.viewer, dt);
    face.arch = 0;
    face.close(mood.closed);
    face.arch = mood.wink > 0 ? 1 : 0;
    face.close(Math.max(mood.closed, mood.wink), true);
    u.uMiddle.value.applyMatrix4(this.group.matrixWorld);
    const long = u.uAhead.value.length();
    u.uAhead.value.transformDirection(this.group.matrixWorld).multiplyScalar(long);
    const drop = u.uJaw.value.length();
    if (drop > 0) u.uJaw.value.transformDirection(this.group.matrixWorld).multiplyScalar(drop);
  }
}

export { light, updateToon };
