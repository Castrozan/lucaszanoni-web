import { Matrix4, Quaternion, Vector3 } from "three";
import { FINGERS, FLAT, HandPose } from "../../pilot/models/fingers";
import { ARMS_DOWN, Rig } from "../../pilot/models/rig";
import { at } from "./shape";

const DEG = Math.PI / 180;
const X = at(1, 0, 0), Y = at(0, 1, 0), Z = at(0, 0, 1);

function fold(s: number, fingers: number[][], thumb: number[][]): HandPose {
  const out = fingers.map((f): Quaternion[] => {
    const q = new Quaternion().setFromAxisAngle(X, -(f[4] ?? 0) * DEG).multiply(new Quaternion().setFromAxisAngle(Y, -f[0] * s * DEG));
    return [1, 2, 3].map((k) => q.multiply(new Quaternion().setFromAxisAngle(Z, -s * f[k] * DEG)).clone());
  });
  out.push(thumb.map((way, k) => {
    const from = new Vector3().fromArray(FLAT[4][k + 1]).sub(new Vector3().fromArray(FLAT[4][k])).normalize(), to = new Vector3().fromArray(way).normalize();
    from.x *= s; to.x *= s;
    return new Quaternion().setFromUnitVectors(from, to);
  }));
  return out;
}

export const openHand = (s: number, curl: number): HandPose => fold(s, [[7, 4 + 18 * curl, 5 + 22 * curl, 3 + 10 * curl], [1, 3 + 20 * curl, 5 + 24 * curl, 3 + 10 * curl], [-5, 4 + 22 * curl, 6 + 26 * curl, 4 + 10 * curl], [-12, 7 + 24 * curl, 7 + 26 * curl, 5 + 10 * curl]], [[25, -8, 20], [21, -5, 12], [18, -3, 7]]);
export const looseFist = (s: number): HandPose => fold(s, [[3, 62, 78, 40, 2], [0, 70, 84, 46, 3], [-1, 80, 104, 66, 5], [-6, 82, 104, 66, 9]], [[26, -19, 15], [17, -15, -5], [12, -6, -15]]);
export const peaceSign = (s: number): HandPose => fold(s, [[13, 1, 3, 2], [-12, 2, 3, 2], [0, 84, 112, 72, 6], [0, 84, 106, 68, 12]], [[25, -21, 12], [14, -14, -14], [8, -4, -17]]);
export const holding = (s: number): HandPose => fold(s, [[4, 52, 74, 38, 2], [1, 58, 78, 40, 3], [-2, 62, 80, 42, 5], [-6, 66, 80, 42, 8]], [[25, -24, 15], [17, -17, 2], [14, -8, -13]]);

export const basis = (a: Vector3, b: Vector3): Quaternion => {
  const x = a.clone().normalize(), y = b.clone().addScaledVector(x, -b.dot(x)).normalize();
  return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x, y, x.clone().cross(y)));
};
const between = (from: [Vector3, Vector3], to: [Vector3, Vector3]): Quaternion => basis(...to).multiply(basis(...from).invert());

export type Arm = { wrist: Vector3; pole: Vector3; fingers: Vector3; back: Vector3; hand: HandPose };
export type Joints = { shoulder: Vector3; elbow: Vector3; wrist: Vector3 };

export class Poser {
  private readonly bound = new Map<string, Quaternion>();
  private readonly place = new Map<string, Vector3>();

  constructor(private readonly rig: Rig) {
    rig.root.updateMatrixWorld(true);
    for (const [name, bone] of rig.bones) {
      this.bound.set(name, bone.getWorldQuaternion(new Quaternion()));
      this.place.set(name, bone.getWorldPosition(new Vector3()));
    }
  }

  turn(name: string, by: Quaternion): void {
    const bone = this.rig.bones.get(name)!;
    bone.parent!.updateWorldMatrix(true, false);
    const above = bone.parent!.getWorldQuaternion(new Quaternion());
    bone.quaternion.copy(above.invert().multiply(by.clone().multiply(this.bound.get(name)!)));
    bone.updateMatrixWorld(true);
  }

  shift(name: string, by: Vector3): void {
    const bone = this.rig.bones.get(name)!, parent = bone.parent!;
    parent.updateWorldMatrix(true, false);
    bone.position.copy(parent.worldToLocal(this.place.get(name)!.clone().add(by)));
    bone.updateMatrixWorld(true);
  }

  leg(side: number, lift: number, out: Vector3): void {
    const tag = side > 0 ? "_l" : "_r", rest = (n: string): Vector3 => this.place.get(n + tag)!;
    const hip = this.where("thigh" + tag), ankle = rest("foot").clone().add(out).add(at(0, lift, 0));
    const a = rest("calf").distanceTo(rest("thigh")), b = rest("foot").distanceTo(rest("calf"));
    const reach = ankle.clone().sub(hip), d = Math.min(reach.length(), (a + b) * 0.9995), way = reach.normalize();
    const along = (a * a - b * b + d * d) / (2 * d), bend = Math.sqrt(Math.max(0, a * a - along * along));
    const front = at(side * 0.12, 0, 1).addScaledVector(way, -at(side * 0.12, 0, 1).dot(way)).normalize();
    const knee = hip.clone().addScaledVector(way, along).addScaledVector(front, bend), foot = hip.clone().addScaledVector(way, d);
    this.turn("thigh" + tag, between([rest("calf").clone().sub(rest("thigh")), Z], [knee.clone().sub(hip), front]));
    this.turn("calf" + tag, between([rest("foot").clone().sub(rest("calf")), Z], [foot.clone().sub(knee), front]));
    this.turn("foot" + tag, new Quaternion().setFromAxisAngle(X, Math.min(0.9, lift * 9)));
  }

  where(name: string): Vector3 { return this.rig.bones.get(name)!.getWorldPosition(new Vector3()); }

  arm(side: number, goal: Arm): Joints {
    const tag = side > 0 ? "_l" : "_r", rest = (n: string): Vector3 => this.place.get(n + tag)!;
    const down = rest("lowerarm").clone().sub(rest("upperarm")).normalize(), hinge = down.clone().cross(Z).normalize();
    const shoulder = this.where("upperarm" + tag), a = rest("lowerarm").distanceTo(rest("upperarm")), b = rest("hand").distanceTo(rest("lowerarm"));
    const reach = goal.wrist.clone().sub(shoulder), d = Math.min(reach.length(), (a + b) * 0.998), way = reach.normalize();
    const along = (a * a - b * b + d * d) / (2 * d), out = Math.sqrt(Math.max(0, a * a - along * along));
    const side_ = goal.pole.clone().addScaledVector(way, -goal.pole.dot(way)).normalize();
    const elbow = shoulder.clone().addScaledVector(way, along).addScaledVector(side_, out), wrist = shoulder.clone().addScaledVector(way, d);
    const upper = elbow.clone().sub(shoulder).normalize(), fore = wrist.clone().sub(elbow).normalize();
    const bend = upper.clone().cross(fore).normalize();
    const turnUpper = between([down, hinge], [upper, bend]), turnFore = between([down, hinge], [fore, bend]);
    this.turn("upperarm" + tag, turnUpper);
    const s = side, lie = new Quaternion().setFromAxisAngle(Z, -s * ARMS_DOWN * DEG);
    const palm = between([at(s, 0, 0).applyQuaternion(lie), at(0, 1, 0).applyQuaternion(lie)], [goal.fingers, goal.back]);
    const twist = palm.clone().multiply(turnFore.clone().invert()), axis = new Vector3(twist.x, twist.y, twist.z), lean = axis.dot(fore);
    const roll = 2 * Math.atan2(lean, twist.w), half = Math.atan2(Math.sin(roll), Math.cos(roll)) * 0.62;
    this.turn("lowerarm" + tag, new Quaternion().setFromAxisAngle(fore, half).multiply(turnFore));
    this.turn("hand" + tag, palm);
    const grips = this.rig.grips[s > 0 ? 0 : 1];
    for (let f = 0; f < 5; f++) for (let k = 0; k < 3; k++) {
      const by = palm.clone().multiply(lie).multiply(goal.hand[f][k]).multiply(grips[f][k].clone().invert()).multiply(lie.clone().invert());
      this.turn(`${FINGERS[f]}_0${k + 1}${tag}`, by);
    }
    return { shoulder, elbow, wrist };
  }
}

export const blend = (a: HandPose, b: HandPose, k: number | ((f: number) => number)): HandPose => a.map((row, f) => row.map((q, i) => q.clone().slerp(b[f][i], typeof k === "number" ? k : k(f))));
