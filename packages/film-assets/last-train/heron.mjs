import { add, along, bendJoint, cross, dot, hull, mix, radians, rotateAbout, scale, subtract, unit } from "./math.mjs";
import { cel, corner, limb, stroke, taper, trace } from "./ink.mjs";

const UP = [0, 1, 0];
export const HERON_POSE = {
  root: [0, 0, 0], yaw: 0, hip: [0, 0.86, 0], lean: 8, roll: 0, twist: 0, spin: 0,
  head: 0, look: 0, neck: 0.36, rh: [0.25, -0.42, 0.2], lh: [0.1, -0.5, -0.22],
  rf: [0.1, 0, 0.13], lf: [-0.12, 0, -0.13], blade: [-20, 0], drawn: 0, grip: 0, eye: 1, hat: 0,
};

export function heronSkeleton(pose) {
  const yaw = radians(pose.yaw);
  let forward = [Math.cos(yaw), 0, -Math.sin(yaw)];
  let side = cross(forward, UP);
  let up = UP;
  if (pose.spin) {
    const spin = -radians(pose.spin);
    forward = rotateAbout(forward, side, spin);
    up = rotateAbout(up, side, spin);
  }
  const pivot = add(pose.root, [0, pose.spin ? 0.9 : 0, 0]);
  const place = (origin, [f, u, s]) => along(along(along(origin, forward, f), up, u), side, s);
  const ground = pose.spin ? along(pivot, up, -0.9) : pose.root;
  const pelvis = place(ground, pose.hip);
  const lean = radians(pose.lean), roll = radians(pose.roll);
  const spine = unit(along(along(scale(up, Math.cos(lean)), forward, Math.sin(lean)), side, Math.sin(roll)));
  const chestForward = unit(cross(spine, side)).map((value) => -value);
  const facing = unit(subtract(forward, scale(spine, forward[0] * spine[0] + forward[1] * spine[1] + forward[2] * spine[2])));
  const twist = radians(pose.twist);
  const shoulderSide = rotateAbout(side, spine, twist);
  const waist = along(pelvis, spine, 0.16);
  const neck = along(pelvis, spine, 0.52);
  const rightShoulder = along(along(neck, spine, -0.04), shoulderSide, 0.17);
  const leftShoulder = along(along(neck, spine, -0.04), shoulderSide, -0.17);
  const rightHand = place(neck, pose.rh);
  const pitch = radians(pose.blade[0]), sweep = radians(pose.blade[1]);
  const bladeDirection = unit(place([0, 0, 0], [Math.cos(pitch) * Math.cos(sweep), Math.sin(pitch), Math.cos(pitch) * Math.sin(sweep)]));
  const elbowHint = along(along(scale(facing, -0.7), up, -0.7), side, 0.35);
  const rightArm = bendJoint(rightShoulder, rightHand, 0.31, 0.31, elbowHint);
  const gripped = along(rightArm.end, bladeDirection, -0.17);
  const leftArm = bendJoint(leftShoulder, mix(place(neck, pose.lh), gripped, pose.grip), 0.31, 0.31, along(along(scale(facing, -0.7), up, -0.7), side, -0.35));
  const rightHip = along(pelvis, side, 0.1), leftHip = along(pelvis, side, -0.1);
  const knee = along(forward, up, 0.25);
  const rightLeg = bendJoint(rightHip, place(ground, [pose.rf[0], pose.rf[1] + 0.05, pose.rf[2]]), 0.47, 0.49, knee);
  const leftLeg = bendJoint(leftHip, place(ground, [pose.lf[0], pose.lf[1] + 0.05, pose.lf[2]]), 0.47, 0.49, knee);
  const gaze = radians(pose.head), look = radians(pose.look);
  const headForward = unit(place([0, 0, 0], [Math.cos(gaze) * Math.cos(look), Math.sin(gaze), Math.cos(gaze) * Math.sin(look)]));
  const headSide = unit(cross(headForward, up));
  const headUp = cross(headSide, headForward);
  const head = along(along(neck, spine, 0.24 * pose.neck + 0.12), forward, 0.1 * pose.neck + 0.02);
  const hatUp = unit(along(headUp, headForward, pose.hat * 0.8 - 0.06));
  return {
    pelvis, waist, neck, spine, forward, up, side, facing, chestForward, shoulderSide, rightShoulder, leftShoulder,
    rightElbow: rightArm.joint, rightHand: rightArm.end, leftElbow: leftArm.joint, leftHand: leftArm.end,
    rightHip, leftHip, rightKnee: rightLeg.joint, rightFoot: rightLeg.end, leftKnee: leftLeg.joint, leftFoot: leftLeg.end,
    head, headForward, headSide, headUp, hatUp, bladeDirection,
    eye: along(along(along(head, headForward, 0.06), headUp, 0.012), headSide, 0.08),
    bladeStart: rightArm.end, bladeEnd: along(rightArm.end, bladeDirection, 1.22), pose,
  };
}

const HAT_RADIUS = 0.35;

export const heronAnchors = (bones) => ({
  scarfA: along(along(bones.neck, bones.facing, -0.1), bones.side, 0.05),
  scarfB: along(along(bones.neck, bones.facing, -0.1), bones.side, -0.06),
  crestA: along(along(bones.head, bones.headForward, -0.1), bones.headUp, 0.02),
  rightSleeve: bones.rightElbow,
  leftSleeve: bones.leftElbow,
});

export const HERON_CHAINS = {
  scarfA: { links: 11, reach: 0.15, gravity: 2.4, drag: 0.9, wind: 1 },
  scarfB: { links: 9, reach: 0.14, gravity: 3.2, drag: 0.88, wind: 0.85 },
  crestA: { links: 6, reach: 0.085, gravity: 1.2, drag: 0.8, wind: 0.8 },
  rightSleeve: { links: 3, reach: 0.13, gravity: 9, drag: 0.8, wind: 0.4 },
  leftSleeve: { links: 3, reach: 0.13, gravity: 9, drag: 0.8, wind: 0.4 },
};

function ribbon(context, camera, chain, startWidth, endWidth, colours, line, phase) {
  const points = chain.map(camera.project);
  const edge = (sign) => points.map((point, index) => {
    const before = points[Math.max(0, index - 1)], after = points[Math.min(points.length - 1, index + 1)];
    const angle = Math.atan2(after[1] - before[1], after[0] - before[0]) + Math.PI / 2;
    const u = index / (points.length - 1);
    const curl = 0.62 + 0.38 * Math.cos(index * 1.15 + phase);
    const width = mix(startWidth, endWidth, u) * point[2] * curl * sign;
    return [point[0] + Math.cos(angle) * width, point[1] + Math.sin(angle) * width, 1, 1, index === points.length - 1 ? 1 : 0];
  });
  const last = points.at(-1), previous = points.at(-2);
  const notch = corner([mix(previous[0], last[0], 0.55), mix(previous[1], last[1], 0.55)]);
  cel(context, [...edge(1), notch, ...edge(-1).reverse()], colours, { line, size: startWidth * points[0][2] * 0.7 });
  const fold = points.slice(1, -1).map((point, index) => [point[0], point[1] + Math.sin(index * 1.3 + phase) * startWidth * point[2] * 0.4]);
  if (fold.length > 2) stroke(context, fold, taper(line * 1.1), colours.ink);
}

export function drawHeron(context, camera, bones, cloth, colours, { time = 0, prop = true } = {}) {
  const p = camera.project;
  const size = p(bones.neck)[2];
  const line = Math.min(7, Math.max(1.6, size * 0.0082));
  const cut = { line, size: size * 0.035, rim: size * 0.012 };
  const parts = [];
  const part = (point, draw, bias = 0) => parts.push({ depth: camera.depth(point) + bias, draw });
  const pose = bones.pose;

  const leg = (hip, knee, foot, bias) => part(knee, () => {
    const shin = mix(knee, foot, 0.62);
    cel(context, limb(p(shin), p(foot), 0.032, 0.022), colours.leg, { ...cut, size: size * 0.012, rim: 0 });
    const heading = unit(along(bones.forward, bones.up, foot[1] - bones.pose.root[1] > 0.2 ? -0.9 : -0.05));
    for (const spread of [-0.45, 0, 0.45]) {
      const toe = along(along(foot, heading, 0.17), bones.side, spread * 0.17);
      cel(context, limb(p(foot), p(toe), 0.02, 0.008), colours.leg, { ...cut, line: line * 0.8, size: 2, rim: 0 });
    }
    cel(context, limb(p(foot), p(along(foot, heading, -0.08)), 0.018, 0.007), colours.leg, { ...cut, line: line * 0.8, size: 2, rim: 0 });
    const a = p(hip), b = p(knee), c = p(shin);
    const upper = limb(a, b, 0.125, 0.135, 0.12, 0.5), angle = Math.atan2(c[1] - b[1], c[0] - b[0]);
    const flare = 0.17 * c[2], across = [-Math.sin(angle), Math.cos(angle)];
    const hem = (sideways, down) => corner([c[0] + across[0] * flare * sideways + Math.cos(angle) * down * flare, c[1] + across[1] * flare * sideways + Math.sin(angle) * down * flare]);
    const lower = [
      [b[0] + across[0] * -0.13 * b[2], b[1] + across[1] * -0.13 * b[2]],
      hem(-1.05, 0.05), hem(-0.55, 0.28), hem(-0.35, 0.02), hem(0.05, 0.34), hem(0.3, 0.05), hem(0.65, 0.3), hem(1.05, 0),
      [b[0] + across[0] * 0.135 * b[2], b[1] + across[1] * 0.135 * b[2]],
      [b[0] - Math.cos(angle) * 0.1 * b[2], b[1] - Math.sin(angle) * 0.1 * b[2]]];
    cel(context, lower, colours.hakama, cut);
    cel(context, upper, colours.hakama, cut);
    context.fillStyle = colours.hakama.fill;
    context.save(); context.clip(trace(upper)); context.fill(trace(lower)); context.restore();
    for (const offset of [-0.5, 0.05, 0.5]) {
      const from = [mix(a[0], b[0], 0.55) + across[0] * offset * 0.09 * b[2], mix(a[1], b[1], 0.55) + across[1] * offset * 0.09 * b[2]];
      const middle = [b[0] + across[0] * offset * 0.16 * b[2], b[1] + across[1] * offset * 0.16 * b[2]];
      stroke(context, [from, middle, hem(offset * 1.3, -0.1)], taper(line * 1.2), colours.hakama.ink);
    }
  }, bias);
  leg(bones.rightHip, bones.rightKnee, bones.rightFoot, 0.02);
  leg(bones.leftHip, bones.leftKnee, bones.leftFoot, 0.02);

  part(mix(bones.pelvis, bones.neck, 0.5), () => {
    const ring = (centre, across, deep) => [0, 1, 2, 3, 4, 5, 6, 7].map((step) => {
      const angle = step / 8 * Math.PI * 2;
      return p(along(along(centre, bones.shoulderSide, Math.cos(angle) * across), bones.facing, Math.sin(angle) * deep));
    });
    const skirt = hull([...ring(along(bones.pelvis, bones.spine, -0.12), 0.18, 0.15), ...ring(bones.waist, 0.13, 0.1)]);
    cel(context, skirt, colours.hakama, cut);
    const torso = hull([...ring(bones.waist, 0.125, 0.1), ...ring(along(bones.neck, bones.spine, -0.12), 0.19, 0.12), ...ring(along(bones.neck, bones.spine, 0.02), 0.11, 0.075)]);
    cel(context, torso, colours.robe, cut);
    const collar = (sign) => [along(bones.neck, bones.shoulderSide, 0.08 * sign), along(along(bones.neck, bones.facing, 0.12), bones.spine, -0.14), along(along(bones.waist, bones.facing, 0.1), bones.shoulderSide, -0.06 * sign)].map(p);
    if ((bones.facing[0] * camera.forward[0] + bones.facing[2] * camera.forward[2]) < 0.75) {
      context.save(); context.clip(trace(torso));
      for (const sign of [1, -1]) { stroke(context, collar(sign), size * 0.03, colours.feather.fill); stroke(context, collar(sign), taper(line * 1.4), colours.robe.ink); }
      context.restore();
    }
    cel(context, hull([...ring(along(bones.waist, bones.spine, -0.045), 0.14, 0.115), ...ring(along(bones.waist, bones.spine, 0.045), 0.137, 0.11)]), colours.sash, { ...cut, rim: 0 });
  });

  const arm = (shoulder, elbow, hand, sleeve, bias) => {
    part(elbow, () => {
      const drop = sleeve ? sleeve.at(-1) : along(elbow, bones.up, -0.25);
      const cuff = mix(elbow, hand, 0.55);
      cel(context, limb(p(cuff), p(hand), 0.045, 0.036), colours.feather, { ...cut, size: size * 0.02 });
      cel(context, limb(p(hand), p(along(hand, unit(subtract(hand, elbow)), 0.035)), 0.042, 0.038), colours.leg, { ...cut, size: size * 0.015, rim: 0 });
      const a = p(shoulder), b = p(elbow), c = p(cuff), d = p(mix(cuff, drop, 0.9)), e = p(mix(elbow, drop, 0.8));
      const outline = hull([...limb(a, b, 0.088, 0.085), ...limb(b, c, 0.085, 0.09)]);
      cel(context, hull([c, d, e, b, ...limb(b, c, 0.07, 0.085)]).map(corner), colours.robe, { ...cut, smooth: false });
      cel(context, outline, colours.robe, cut);
      stroke(context, [b, [mix(b[0], e[0], 0.5), mix(b[1], e[1], 0.5) - size * 0.02], e], taper(line * 1.2), colours.robe.ink);
      stroke(context, [[mix(a[0], b[0], 0.5), mix(a[1], b[1], 0.5)], [mix(b[0], c[0], 0.25), mix(b[1], c[1], 0.25) + size * 0.02]], taper(line), colours.robe.ink);
    }, bias);
  };
  arm(bones.rightShoulder, bones.rightElbow, bones.rightHand, cloth?.rightSleeve, -0.08);
  arm(bones.leftShoulder, bones.leftElbow, bones.leftHand, cloth?.leftSleeve, -0.02);

  const hilt = along(along(bones.waist, bones.side, -0.15), bones.forward, 0.12);
  const sheath = unit(along(along(scale(bones.forward, -0.9), bones.up, -0.38), bones.side, -0.15));
  part(along(hilt, sheath, 0.3), () => {
    const sheathSteps = [0, 0.25, 0.5, 0.75, 1];
    const curved = (offset) => sheathSteps.map((u) => p(along(along(hilt, sheath, 1.02 * u), bones.up, 0.18 * u * (1 - u) + offset)));
    cel(context, [...curved(0.024).map((point, index) => (index % 4 ? point : corner(point))), ...curved(-0.024).reverse().map((point, index) => (index % 4 ? point : corner(point)))], colours.scabbard, { ...cut, size: size * 0.02, rim: size * 0.008 });
    if (!pose.drawn) {
      cel(context, limb(p(hilt), p(along(hilt, sheath, -0.27)), 0.022, 0.024), colours.sash, { ...cut, size: 3, rim: 0 });
      cel(context, limb(p(along(hilt, sheath, 0.01)), p(along(hilt, sheath, -0.02)), 0.05, 0.05), colours.beak, { ...cut, size: 4 });
    }
  });

  if (pose.drawn && prop) part(along(bones.bladeStart, bones.bladeDirection, 0.3), () => {
    const back = unit(cross(bones.bladeDirection, camera.forward));
    const curve = (u, offset) => p(along(along(bones.bladeStart, bones.bladeDirection, 0.07 + u * 1.15), back, (u * (1 - u) * 0.12) + offset));
    const steps = [0, 0.2, 0.4, 0.6, 0.8, 0.94];
    const blade = [...steps.map((u) => curve(u, 0.02)), corner(curve(1, -0.012)), ...[...steps].reverse().map((u) => curve(u, -0.02))];
    cel(context, blade, colours.blade, { ...cut, line: line * 0.9, size: size * 0.014, rim: 0 });
    cel(context, limb(p(along(bones.bladeStart, bones.bladeDirection, -0.22)), p(bones.bladeStart), 0.021, 0.022), colours.sash, { ...cut, size: 3, rim: 0 });
    cel(context, limb(p(along(bones.bladeStart, bones.bladeDirection, 0.05)), p(along(bones.bladeStart, bones.bladeDirection, 0.075)), 0.048, 0.048), colours.beak, { ...cut, size: 4 });
  }, -0.1);

  part(bones.head, () => {
    const lower = along(along(bones.neck, bones.forward, 0.03), bones.up, -0.02);
    const middle = along(mix(bones.neck, bones.head, 0.45), bones.forward, 0.05);
    cel(context, hull([...limb(p(lower), p(middle), 0.075, 0.055), ...limb(p(middle), p(bones.head), 0.055, 0.075)]), colours.feather, cut);
    for (let mark = 0; mark < 7; mark++) {
      const spot = along(along(mix(lower, bones.head, 0.2 + mark * 0.1), bones.forward, 0.052), bones.side, 0.035 * (mark % 2 ? 1 : 0.2));
      stroke(context, [p(along(spot, bones.up, 0.022)), p(spot), p(along(along(spot, bones.up, -0.03), bones.forward, -0.006))], taper(size * 0.013), colours.crest.fill);
    }
    const skull = limb(p(along(bones.head, bones.headForward, -0.07)), p(along(bones.head, bones.headForward, 0.07)), 0.088, 0.066);
    const root = along(along(bones.head, bones.headForward, 0.08), bones.headUp, -0.012);
    const tip = along(along(bones.head, bones.headForward, 0.47), bones.headUp, -0.075);
    const upperJaw = [along(root, bones.headUp, 0.045), along(mix(root, tip, 0.45), bones.headUp, 0.032), tip, along(mix(root, tip, 0.45), bones.headUp, -0.004), along(root, bones.headUp, -0.008)].map(p);
    const gape = (pose.beak ?? 0) * 0.12;
    const lowerJaw = [along(root, bones.headUp, -0.006), along(mix(root, tip, 0.5), bones.headUp, -0.006 - gape * 0.5), along(tip, bones.headUp, -0.008 - gape), along(mix(root, tip, 0.4), bones.headUp, -0.036 - gape * 0.4), along(root, bones.headUp, -0.045)].map(p);
    upperJaw[2] = corner(upperJaw[2]); lowerJaw[2] = corner(lowerJaw[2]);
    cel(context, lowerJaw, { ...colours.beak, fill: colours.beak.shade }, { ...cut, line: line * 0.85, size: size * 0.012, rim: 0 });
    cel(context, upperJaw, colours.beak, { ...cut, line: line * 0.85, size: size * 0.018, rim: 0 });
    cel(context, skull, colours.feather, cut);
    if (size > 500) for (let tuft = 0; tuft < 6; tuft++) {
      const root = along(along(along(bones.head, bones.headForward, -0.03 - tuft * 0.018), bones.headUp, -0.035 + (tuft % 3) * 0.012), bones.headSide, 0.075);
      stroke(context, [p(root), p(along(along(root, bones.headForward, -0.018), bones.headUp, -0.006)), p(along(along(root, bones.headForward, -0.034), bones.headUp, -0.016))], taper(line * 0.9), colours.feather.shade);
    }
    for (const sign of [1, -1]) {
      const centre = along(along(along(bones.head, bones.headForward, 0.055), bones.headUp, 0.012), bones.headSide, 0.07 * sign);
      const outward = scale(bones.headSide, sign);
      const facing = -(outward[0] * camera.forward[0] + outward[1] * camera.forward[1] + outward[2] * camera.forward[2]);
      if (facing < 0.08) continue;
      const at = (f, u) => p(along(along(centre, bones.headForward, f), bones.headUp, u));
      const open = 0.026 * pose.eye;
      const lore = [at(0.07, -0.008), at(0.0, 0.034), at(-0.13, 0.05), at(-0.04, -0.012), at(0.02, -0.032)];
      lore[0] = corner(lore[0]); lore[2] = corner(lore[2]);
      context.fillStyle = colours.crest.fill; context.fill(trace(lore));
      if (pose.eye > 0.05) {
        const lid = [corner(at(0.036, 0.002)), at(0.005, open), corner(at(-0.034, open * 0.75)), at(-0.002, -open * 0.75)];
        context.fillStyle = colours.eye; context.fill(trace(lid));
        context.save(); context.clip(trace(lid));
        context.fillStyle = colours.pupil; context.beginPath(); context.arc(...at(0.006, 0.004).slice(0, 2), size * 0.011, 0, 7); context.fill();
        context.fillStyle = colours.feather.fill; context.beginPath(); context.arc(...at(0.012, 0.011).slice(0, 2), size * 0.0045, 0, 7); context.fill();
        context.restore();
        stroke(context, [at(0.042, 0.004), at(0.005, open * 1.15), at(-0.045, open)], taper(line * 1.8), colours.crest.ink);
      }
    }
  }, -0.04);

  if (cloth) {
    part(cloth.crestA[2], () => {
      const chain = cloth.crestA.map(p);
      for (const lift of [0, -0.028]) stroke(context, chain.map((point, index) => [point[0], point[1] + lift * size * index * 0.5]), taper(size * 0.03), colours.crest.fill);
    }, 0.05);
    part(cloth.scarfB[4], () => ribbon(context, camera, cloth.scarfB, 0.05, 0.075, colours.scarf, line, 1.4 + time * 0.25), 0.05);
    part(cloth.scarfA[5], () => ribbon(context, camera, cloth.scarfA, 0.055, 0.09, colours.scarf, line, time * 0.3), 0.03);
  }
  part(bones.neck, () => {
    const wrap = [];
    for (let step = 0; step < 10; step++) {
      const angle = step / 10 * Math.PI * 2;
      for (const lift of [-0.035, 0.06]) wrap.push(p(along(along(along(bones.neck, bones.side, Math.cos(angle) * 0.115), bones.facing, Math.sin(angle) * 0.11), bones.spine, lift + Math.sin(angle) * 0.02)));
    }
    const outline = hull(wrap);
    cel(context, outline, colours.scarf, cut);
    context.save(); context.clip(trace(outline));
    for (const lift of [0.0, 0.035]) stroke(context, [-1, -0.4, 0.3, 1].map((u) => p(along(along(along(bones.neck, bones.side, u * 0.11), bones.facing, 0.09), bones.spine, lift - 0.02 * (1 - u * u)))), taper(line * 1.3), colours.scarf.ink);
    context.restore();
  }, -0.1);

  const crown = along(bones.head, bones.hatUp, 0.045);
  const hatUp = camera.mirrored ? bones.hatUp : showBrim(camera, crown, bones.hatUp);
  part(bones.head, () => drawHat(context, camera, crown, hatUp, colours, line, cut), seenFromBelow(camera, crown, hatUp) ? 0.02 : -0.12);
  parts.sort((a, b) => b.depth - a.depth).forEach(({ draw }) => draw());
}

const LOWEST_BRIM_VIEW = -0.16;
const showBrim = (camera, centre, up) => {
  const view = unit(subtract(camera.eye, centre)), facing = dot(up, view);
  return facing < LOWEST_BRIM_VIEW ? unit(along(up, view, LOWEST_BRIM_VIEW - facing)) : up;
};
const seenFromBelow = (camera, centre, up) => dot(up, subtract([camera.eye[0], camera.mirrored ? -camera.eye[1] : camera.eye[1], camera.eye[2]], centre)) < 0;

export function drawHat(context, camera, centre, up, colours, line, cut) {
  const p = camera.project;
  const across = unit(cross(up, Math.abs(up[1]) > 0.9 ? [0, 0, 1] : UP)), deep = cross(up, across);
  const rim = (radius, lift = 0) => Array.from({ length: 28 }, (_, step) => {
    const angle = step / 28 * Math.PI * 2;
    return along(along(along(centre, across, Math.cos(angle) * radius), deep, Math.sin(angle) * radius), up, lift);
  });
  const apex = along(centre, up, 0.21);
  const below = seenFromBelow(camera, centre, up);
  const edge = rim(HAT_RADIUS), cone = hull([...edge.map(p), ...rim(0.045, 0.2).map(p)]);
  const underside = () => {
    cel(context, edge.map(p), colours.hatUnder, { ...cut, rim: 0 });
    context.strokeStyle = colours.hatUnder.ink; context.lineWidth = line * 0.5;
    for (const radius of [0.12, 0.2, 0.28]) context.stroke(trace(rim(radius).map(p)));
  };
  cel(context, cone, colours.hat, { ...cut, size: cut.size * 2.2 });
  context.save(); context.clip(trace(cone));
  const top = p(apex);
  edge.forEach((point, index) => {
    const outer = p(point);
    stroke(context, [[mix(top[0], outer[0], index % 2 ? 0.45 : 0.2), mix(top[1], outer[1], index % 2 ? 0.45 : 0.2)], [mix(top[0], outer[0], 0.7), mix(top[1], outer[1], 0.7)], [outer[0], outer[1]]], taper(line * 0.75), colours.hat.shade);
  });
  for (const [radius, lift] of [[0.24, 0.07], [0.13, 0.135]]) { context.strokeStyle = colours.hat.shade; context.lineWidth = line * 0.7; context.stroke(trace(rim(radius, lift).map(p))); }
  context.restore();
  if (below) {
    context.save();
    underside();
    context.restore();
  }
}
