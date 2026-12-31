import { add, along, bendJoint, cross, dot, hull, mix, radians, rotateAbout, scale, subtract, unit } from "./math.mjs";
import { cel, corner, limb, stroke, taper, trace } from "./ink.mjs";

const UP = [0, 1, 0];
export const BELL_POSE = {
  root: [0, 0, 0], yaw: 180, hip: [0, 0.95, 0], lean: 6, roll: 0, twist: 0,
  rh: [0.75, -0.75, 0.35], lh: [0.65, -0.8, -0.35], rf: [0.15, 0, 0.55], lf: [-0.15, 0, -0.55],
  eye: 1, crack: 0, crackSide: 0,
};

const PROFILE = [[0, 1.04], [0.1, 1.0], [0.3, 0.92], [0.7, 0.86], [1.15, 0.81], [1.55, 0.73], [1.82, 0.58], [2.0, 0.34], [2.08, 0.1]];
const radiusAt = (height) => {
  const index = Math.max(1, PROFILE.findIndex(([at]) => at >= height));
  const [low, first] = PROFILE[index - 1], [high, second] = PROFILE[index];
  return mix(first, second, Math.min(1, Math.max(0, (height - low) / (high - low))));
};

export function bellSkeleton(pose) {
  const yaw = radians(pose.yaw);
  const forward = [Math.cos(yaw), 0, -Math.sin(yaw)];
  const side = cross(forward, UP);
  const place = (origin, [f, u, s]) => along(along(along(origin, forward, f), UP, u), side, s);
  const lip = place(pose.root, pose.hip);
  const lean = radians(pose.lean), roll = radians(pose.roll);
  const axis = unit(along(along(scale(UP, Math.cos(lean)), forward, Math.sin(lean)), side, Math.sin(roll)));
  const levelFront = unit(subtract(forward, scale(axis, dot(forward, axis))));
  const front = rotateAbout(levelFront, axis, radians(pose.twist));
  const across = unit(cross(front, axis));
  const surface = (height, angle, lift = 0) => {
    const radius = radiusAt(height) + lift;
    return along(along(along(lip, axis, height), front, Math.cos(angle) * radius), across, Math.sin(angle) * radius);
  };
  const normal = (angle) => along(scale(front, Math.cos(angle)), across, Math.sin(angle));
  const shoulders = along(lip, axis, 1.45);
  const rightShoulder = along(shoulders, across, 1.0), leftShoulder = along(shoulders, across, -1.0);
  const elbow = (sign) => along(along(scale(forward, -0.55), UP, -0.35), side, 0.75 * sign);
  const rightArm = bendJoint(rightShoulder, place(rightShoulder, pose.rh), 0.85, 0.9, elbow(1));
  const leftArm = bendJoint(leftShoulder, place(leftShoulder, pose.lh), 0.85, 0.9, elbow(-1));
  const rightHip = along(along(lip, side, 0.48), axis, 0.05), leftHip = along(along(lip, side, -0.48), axis, 0.05);
  const knee = along(forward, UP, 0.2);
  const rightLeg = bendJoint(rightHip, place(pose.root, [pose.rf[0], pose.rf[1] + 0.2, pose.rf[2]]), 0.5, 0.52, along(knee, side, 0.5));
  const leftLeg = bendJoint(leftHip, place(pose.root, [pose.lf[0], pose.lf[1] + 0.2, pose.lf[2]]), 0.5, 0.52, along(knee, side, -0.5));
  return {
    pose, forward, side, lip, axis, front, across, surface, normal, rightShoulder, leftShoulder,
    rightElbow: rightArm.joint, rightHand: rightArm.end, leftElbow: leftArm.joint, leftHand: leftArm.end,
    rightHip, leftHip, rightKnee: rightLeg.joint, rightFoot: rightLeg.end, leftKnee: leftLeg.joint, leftFoot: leftLeg.end,
    centre: along(lip, axis, 1),
  };
}

export const bellAnchors = (bones) => ({
  ropeA: bones.surface(1.28, 0.75, 0.12), ropeB: bones.surface(1.28, -0.75, 0.12), ropeC: bones.surface(1.28, 0, 0.12),
  ropeD: bones.surface(1.28, 1.5, 0.12), ropeE: bones.surface(1.28, -1.5, 0.12),
});
const paper = { links: 4, reach: 0.13, gravity: 11, drag: 0.82, wind: 0.45 };
export const BELL_CHAINS = { ropeA: paper, ropeB: paper, ropeC: paper, ropeD: paper, ropeE: paper };

export const CRACK = [[1.95, -0.5], [1.7, -0.25], [1.62, -0.42], [1.35, -0.05], [1.2, -0.16], [0.95, 0.16], [0.82, 0.02], [0.55, 0.3], [0.42, 0.16], [0.18, 0.42], [0, 0.4]];

export function drawBell(context, camera, bones, cloth, colours, { glow = true, wounds = [] } = {}) {
  const p = camera.project;
  const pose = bones.pose;
  const size = p(bones.centre)[2];
  const line = Math.min(9, Math.max(1.8, size * 0.0115));
  const cut = { line, size: size * 0.11, rim: size * 0.022 };
  const parts = [];
  const part = (point, draw, bias = 0) => parts.push({ depth: camera.depth(point) + bias, draw });
  const visible = (height, angle) => {
    const point = bones.surface(height, angle);
    return dot(bones.normal(angle), subtract(camera.eye, camera.mirrored ? [point[0], -point[1], point[2]] : point)) > 0;
  };
  const ring = (height, lift = 0, count = 40) => Array.from({ length: count }, (_, step) => bones.surface(height, step / count * Math.PI * 2, lift));
  const arc = (height, lift = 0) => {
    const angles = Array.from({ length: 73 }, (_, step) => step / 72 * Math.PI * 2);
    const start = angles.findIndex((angle, index) => visible(height, angle) && !visible(height, angles[(index + 71) % 72]));
    if (start < 0) return [];
    const run = [];
    for (let step = 0; step < 72; step++) {
      const angle = angles[(start + step) % 72];
      if (!visible(height, angle)) break;
      run.push(p(bones.surface(height, angle, lift)));
    }
    return run;
  };

  const leg = (hip, knee, foot) => {
    part(mix(hip, knee, 0.5), () => cel(context, limb(p(hip), p(knee), 0.3, 0.27, 0.05), colours.iron, cut), 0.25);
    part(mix(knee, foot, 0.5), () => {
      cel(context, limb(p(knee), p(foot), 0.25, 0.32, 0.08), colours.iron, cut);
      cel(context, limb(p(along(knee, UP, 0.03)), p(along(knee, UP, -0.05)), 0.27, 0.27), colours.gold, { ...cut, size: size * 0.07 });
      const block = [];
      for (const f of [-0.28, 0.5]) for (const s of [-0.3, 0.3]) for (const u of [-0.2, f > 0 ? 0.0 : 0.14]) block.push(p(along(along(along(foot, bones.forward, f), bones.side, s), UP, u)));
      cel(context, hull(block).map(corner), colours.bronzeDark, { ...cut, smooth: false, size: size * 0.08 });
    }, 0.1);
  };
  leg(bones.rightHip, bones.rightKnee, bones.rightFoot);
  leg(bones.leftHip, bones.leftKnee, bones.leftFoot);

  part(bones.centre, () => {
    const body = hull(PROFILE.flatMap(([height]) => ring(height, 0, 32).map(p)));
    cel(context, body, colours.bronze, { ...cut, line: line * 1.25, size: size * 0.3, smooth: false });
    context.save();
    context.clip(trace(body));
    const band = (height, thickness, tone) => {
      const top = arc(height + thickness, 0.012), bottom = arc(height, 0.012);
      if (top.length < 2 || bottom.length < 2) return;
      cel(context, [...top, ...bottom.reverse()], tone, { line: line * 0.6, size: size * 0.03, smooth: false });
    };
    for (let drip = 0; drip < 26; drip++) {
      const angle = drip * 2.399, top = [1.5, 0.86, 1.14][drip % 3], reach = 0.12 + (drip * 0.37 % 1) * 0.3;
      if (visible(0.8, angle)) stroke(context, [0, 0.5, 1].map((u) => p(bones.surface(top - reach * u, angle + u * 0.01))), (u) => size * 0.022 * (1 - u) + 0.5, drip % 4 ? colours.bronze.shade : colours.glint);
    }
    const shadeSide = arc(0.8);
    if (shadeSide.length > 4) for (let hatch = 0; hatch < 15; hatch++) {
      const height = 0.2 + hatch * 0.088, run = arc(height);
      const end = run.reduce((best, point) => (point[0] > best[0] ? point : best), run[0] ?? [0, 0]);
      const reach = size * (0.2 + (hatch * 0.618 % 1) * 0.16);
      stroke(context, [end, [end[0] - reach * 0.5, end[1] + size * 0.05], [end[0] - reach, end[1] + size * 0.07]], taper(line * 1.2), colours.detail);
    }
    band(0.02, 0.12, colours.gold);
    band(0.26, 0.05, colours.bronzeDark);
    band(0.86, 0.05, colours.bronzeDark);
    band(1.5, 0.06, colours.gold);
    for (const angle of [0.62, -0.62, 1.57, -1.57, 2.5, -2.5]) {
      if (!visible(0.6, angle)) continue;
      for (const shift of [-0.05, 0.05]) stroke(context, [0.32, 0.5, 0.7, 0.86].map((height) => p(bones.surface(height, angle + shift))), taper(line * 1.1), colours.detail);
    }
    for (const height of [1.56, 1.68, 1.78]) for (let step = 0; step < 20; step++) {
      const angle = step / 20 * Math.PI * 2;
      if (!visible(height, angle)) continue;
      const at = p(bones.surface(height, angle, 0.02));
      cel(context, Array.from({ length: 8 }, (_, turn) => [at[0] + Math.cos(turn * 0.785) * size * 0.034, at[1] + Math.sin(turn * 0.785) * size * 0.034]), colours.gold, { line: line * 0.55, size: size * 0.018 });
    }
    const glintAngle = Math.atan2(dot(unit([-0.75, 0.3, 0.55]), bones.across), dot(unit([-0.75, 0.3, 0.55]), bones.front));
    for (const [low, high, shift, wide] of [[0.36, 0.82, 0, 0.07], [0.42, 0.7, 0.12, 0.025], [1.52, 1.78, 0.02, 0.05]]) if (visible(0.6, glintAngle + shift)) {
      stroke(context, [0, 0.33, 0.66, 1].map((u) => p(bones.surface(mix(low, high, u), glintAngle + shift))), taper(size * wide), colours.glint);
    }
    if (visible(0.57, 0)) {
      for (const [radius, tone] of [[0.17, colours.gold], [0.09, colours.bronzeDark]]) {
        cel(context, Array.from({ length: 16 }, (_, step) => p(bones.surface(0.57 + Math.sin(step / 16 * 6.283) * radius, Math.cos(step / 16 * 6.283) * radius / 0.86, 0.015))), tone, { line: line * 0.7, size: size * 0.03 });
      }
    }
    const slot = [];
    const span = 0.62;
    for (let step = 0; step <= 12; step++) { const angle = mix(-span, span, step / 12); if (visible(1.05, angle)) slot.push(p(bones.surface(1.15 - Math.abs(angle) * 0.02, angle))); }
    for (let step = 12; step >= 0; step--) { const angle = mix(-span, span, step / 12); if (visible(1.05, angle)) slot.push(p(bones.surface(0.95 + Math.abs(angle) * 0.1, angle))); }
    if (slot.length > 5) {
      cel(context, slot, colours.hollow, { line: line * 1.2, size: size * 0.02, smooth: false });
      if (pose.eye > 0.02) for (const sign of [1, -1]) {
        const at = (angle, height) => p(bones.surface(height, angle * sign, -0.04));
        if (!visible(1.05, 0.28 * sign)) continue;
        const lift = 0.07 * pose.eye;
        const eye = [corner(at(0.12, 1.02)), at(0.26, 1.04 + lift * 0.9), corner(at(0.46, 1.08 + lift * 0.5)), at(0.3, 1.04 - lift * 0.55)];
        const heart = at(0.28, 1.05);
        if (glow) {
          const halo = context.createRadialGradient(heart[0], heart[1], 0, heart[0], heart[1], size * 0.5 * pose.eye);
          halo.addColorStop(0, `rgba(${colours.eyeGlow},0.85)`); halo.addColorStop(1, `rgba(${colours.eyeGlow},0)`);
          context.fillStyle = halo; context.fillRect(heart[0] - size, heart[1] - size, size * 2, size * 2);
        }
        context.fillStyle = colours.eye; context.fill(trace(eye));
      }
    }
    for (const wound of wounds) {
      const run = wound.path.map(([height, angle]) => p(bones.surface(height, angle, 0.005)));
      stroke(context, run, taper(size * 0.06 * wound.open), colours.detail);
      stroke(context, run, taper(size * 0.026 * wound.open), wound.hot ? colours.eye : colours.glint);
    }
    if (pose.crack > 0) {
      const count = Math.max(2, Math.ceil(pose.crack * CRACK.length));
      const run = CRACK.slice(0, count).map(([height, angle]) => corner(p(bones.surface(height, angle + radians(pose.crackSide), 0.01))));
      context.lineJoin = "miter";
      for (const [width, colour] of [[0.09, colours.detail], [0.05, "#ff8a1f"], [0.022, colours.eye]]) {
        context.strokeStyle = colour; context.lineWidth = size * width; context.stroke(trace(run, { closed: false, smooth: false }));
      }
    }
    context.restore();
    const eyeSide = subtract(camera.mirrored ? [camera.eye[0], -camera.eye[1], camera.eye[2]] : camera.eye, bones.lip);
    if (dot(bones.axis, eyeSide) < 0) {
      cel(context, ring(0, 0, 32).map(p), colours.gold, { ...cut, size: 0, shade: 0, rim: 0 });
      cel(context, ring(0.01, -0.1, 32).map(p), colours.hollow, { ...cut, rim: 0 });
    }
    const crown = [];
    for (let step = 0; step <= 10; step++) { const angle = step / 10 * Math.PI; crown.push(p(along(along(along(bones.lip, bones.axis, 2.0), bones.across, Math.cos(angle) * 0.2), bones.axis, Math.sin(angle) * 0.34))); }
    context.lineCap = "round";
    for (const [width, colour] of [[0.17, colours.gold.ink], [0.115, colours.gold.shade], [0.07, colours.gold.fill]]) { context.strokeStyle = colour; context.lineWidth = size * width; context.stroke(trace(crown, { closed: false })); }
  });

  part(along(bones.centre, camera.forward, -0.5), () => {
    const run = arc(1.28, 0.1);
    if (run.length > 4) {
      for (const [width, colour] of [[0.2, colours.rope.ink], [0.165, colours.rope.shade]]) { context.lineCap = "round"; context.strokeStyle = colour; context.lineWidth = size * width; context.stroke(trace(run, { closed: false })); }
      context.strokeStyle = colours.rope.fill; context.lineWidth = size * 0.11;
      context.stroke(trace(run.map(([x, y]) => [x - size * 0.012, y - size * 0.02]), { closed: false }));
      for (let index = 1; index < run.length - 1; index += 2) stroke(context, [[run[index][0] - size * 0.035, run[index][1] + size * 0.075], [run[index][0], run[index][1]], [run[index][0] + size * 0.045, run[index][1] - size * 0.07]], taper(line * 1.1), colours.rope.ink);
    }
    if (cloth) for (const name of Object.keys(BELL_CHAINS)) {
      const angle = { ropeA: 0.75, ropeB: -0.75, ropeC: 0, ropeD: 1.5, ropeE: -1.5 }[name];
      if (!visible(1.28, angle)) continue;
      const chain = cloth[name].map(p);
      const wide = size * 0.07, zig = [], zag = [];
      chain.forEach(([x, y], index) => {
        const next = chain[Math.min(chain.length - 1, index + 1)], last = chain[Math.max(0, index - 1)];
        const reach = Math.hypot(next[0] - last[0], next[1] - last[1]) || 1, down = [(next[0] - last[0]) / reach, (next[1] - last[1]) / reach];
        const at = (sideways, drop) => corner([x - down[1] * sideways + down[0] * drop, y + down[0] * sideways + down[1] * drop]);
        const shift = (index % 2 ? 1 : -1) * wide * 0.55;
        zig.push(at(shift - wide * 0.7, 0), at(shift - wide * 0.7, size * 0.1));
        zag.push(at(shift + wide * 0.7, -size * 0.02), at(shift + wide * 0.7, size * 0.08));
      });
      cel(context, [...zig, ...zag.reverse()], colours.paper, { line: line * 0.6, size: size * 0.03, smooth: false });
    }
  }, -0.35);

  const arm = (shoulder, elbow, hand, sign) => {
    part(mix(shoulder, elbow, 0.5), () => {
      cel(context, limb(p(shoulder), p(elbow), 0.24, 0.2, 0.12), colours.iron, cut);
      const cap = p(shoulder);
      cel(context, Array.from({ length: 14 }, (_, step) => [cap[0] + Math.cos(step / 14 * 6.283) * 0.38 * cap[2], cap[1] + Math.sin(step / 14 * 6.283) * 0.36 * cap[2]]), colours.bronzeDark, { ...cut, size: size * 0.14 });
      cel(context, Array.from({ length: 10 }, (_, step) => [cap[0] + Math.cos(step / 10 * 6.283) * 0.14 * cap[2], cap[1] + Math.sin(step / 10 * 6.283) * 0.13 * cap[2]]), colours.gold, { ...cut, line: line * 0.8, size: size * 0.05 });
    });
    part(mix(elbow, hand, 0.55), () => {
      const direction = unit(subtract(hand, elbow));
      cel(context, limb(p(elbow), p(along(hand, direction, -0.16)), 0.22, 0.37, 0.16, 0.55), colours.iron, cut);
      cel(context, limb(p(along(elbow, direction, 0.18)), p(along(elbow, direction, 0.26)), 0.27, 0.29), colours.gold, { ...cut, size: size * 0.08 });
      cel(context, limb(p(along(hand, direction, -0.3)), p(along(hand, direction, -0.2)), 0.38, 0.39), colours.gold, { ...cut, size: size * 0.1 });
      drawFist(context, p, hand, direction, bones, sign, colours, cut, line, camera);
    });
  };
  arm(bones.rightShoulder, bones.rightElbow, bones.rightHand, 1);
  arm(bones.leftShoulder, bones.leftElbow, bones.leftHand, -1);
  parts.sort((a, b) => b.depth - a.depth).forEach(({ draw }) => draw());
}

function drawFist(context, p, hand, direction, bones, sign, colours, cut, line, camera) {
  const across = unit(cross(direction, Math.abs(direction[1]) > 0.92 ? bones.forward : UP)), up = unit(cross(across, direction));
  const size = p(hand)[2];
  const block = (f, a, u, reach, wide, tall, tone, soft = 0.7) => {
    const points = [];
    for (const [x, y, z] of [[1, 1, 1], [1, 1, -1], [1, -1, 1], [1, -1, -1], [-1, 1, 1], [-1, 1, -1], [-1, -1, 1], [-1, -1, -1]]) {
      const centre = along(along(along(hand, direction, f), across, a), up, u);
      points.push(p(along(along(along(centre, direction, x * reach), across, y * wide), up, z * tall * (x > 0 ? soft + 0.3 : 1))));
    }
    cel(context, hull(points), tone, { ...cut, line, size: size * 0.07 });
  };
  const pieces = [{ f: 0.02, a: 0, u: 0, draw: () => block(0.02, 0, 0, 0.26, 0.36, 0.33, colours.bronze) }];
  for (const a of [-0.27, -0.09, 0.09, 0.27]) {
    pieces.push({ f: 0.29, a, u: 0.14, draw: () => block(0.27, a, 0.13, 0.12, 0.085, 0.16, colours.bronze) });
    pieces.push({ f: 0.27, a, u: -0.16, draw: () => block(0.25, a, -0.14, 0.11, 0.083, 0.12, colours.bronzeDark) });
  }
  pieces.push({ f: 0.12, a: -0.33 * sign, u: -0.12, draw: () => block(0.14, -0.37 * sign, -0.08, 0.2, 0.08, 0.1, colours.bronzeDark) });
  pieces.map((piece) => ({ ...piece, depth: camera.depth(along(along(along(hand, direction, piece.f), across, piece.a), up, piece.u)) }))
    .sort((a, b) => b.depth - a.depth).forEach((piece) => piece.draw());
}
