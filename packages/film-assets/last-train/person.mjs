import { add, along, cross, dot, hull, mix, scale, subtract, unit } from "./math.mjs";
import { cel, corner, stroke, taper, limb, trace } from "./ink.mjs";
import { drawHead } from "./head.mjs";

const HEAD = 0.128;
const flat = (points) => points.map(([x, y]) => [x, y]);
const ring = (centre, right, front, width, deep, count = 16) => Array.from({ length: count }, (_, step) => along(along(centre, right, Math.cos(step / count * 6.283) * width), front, Math.sin(step / count * 6.283) * deep));

function sleeve(p, joints, radii, samples = 14) {
  const [a, b, c] = joints, spine = Array.from({ length: samples }, (_, step) => {
    const u = step / (samples - 1), near = mix(a, b, Math.min(1, u * 2)), far = mix(b, c, Math.max(0, u * 2 - 1));
    const bend = Math.max(0, 1 - Math.abs(u - 0.5) * 5), straight = u < 0.5 ? near : far;
    const inner = mix(mix(a, b, 0.8), mix(b, c, 0.2), 0.5), point = p(mix(straight, inner, bend * 0.4));
    const radius = u < 0.5 ? mix(radii[0], radii[1], u * 2) : mix(radii[1], radii[2], u * 2 - 1);
    return [point[0], point[1], radius * point[2]];
  });
  const edge = (sign) => spine.map(([x, y, radius], index) => {
    const before = spine[Math.max(0, index - 1)], after = spine[Math.min(samples - 1, index + 1)], angle = Math.atan2(after[1] - before[1], after[0] - before[0]) + Math.PI / 2;
    return [x + Math.cos(angle) * radius * sign, y + Math.sin(angle) * radius * sign];
  });
  const joint = p(b), short = [p(a), p(c)].some((end) => Math.hypot(end[0] - joint[0], end[1] - joint[1]) < radii[1] * joint[2] * 1.6);
  if (short) return { outline: hull(spine.flatMap(([x, y, radius]) => Array.from({ length: 14 }, (_, step) => [x + Math.cos(step / 14 * 6.283) * radius, y + Math.sin(step / 14 * 6.283) * radius]))), spine };
  const [x, y, radius] = spine[0], away = Math.atan2(y - spine[1][1], x - spine[1][0]);
  const cap = [0.9, 0.45, 0, -0.45, -0.9].map((turn) => [x + Math.cos(away + turn) * radius, y + Math.sin(away + turn) * radius]);
  return { outline: [...edge(1), ...edge(-1).reverse(), ...cap], spine };
}

function creases(context, { spine }, spots, ink, size) {
  for (const [at, reach, lean] of spots) {
    const [x, y, radius] = spine[at], after = spine[at + 1], angle = Math.atan2(after[1] - y, after[0] - x), across = angle + Math.PI / 2;
    const place = (over, along) => [x + Math.cos(across) * radius * over + Math.cos(angle) * radius * along, y + Math.sin(across) * radius * over + Math.sin(angle) * radius * along];
    stroke(context, [place(reach, 0), place(reach * 0.45, lean), place(reach * -0.1, lean * 1.3)], taper(size * 0.007), ink);
  }
}

function drawHand(context, p, wrist, end, front, side, colours, cut, open) {
  const aim = unit(subtract(end, wrist)), over = unit(cross(aim, front)), place = (along1, across1) => p(along(along(end, aim, along1), over, across1 * side)), spot = (a, b) => place(a, b).slice(0, 2), fine = { ...cut, line: cut.line * 0.75, size: cut.size * 0.5, rim: 0 };
  if (open) {
    for (const [row, reach, spread] of [[0.028, 0.1, 0.016], [0.01, 0.118, 0.005], [-0.009, 0.112, -0.006], [-0.026, 0.09, -0.018]]) cel(context, limb(place(0.02, row), place(reach, row + spread), 0.0125, 0.0085, 0.05), colours, fine);
    cel(context, [spot(-0.05, -0.028), spot(0, -0.04), spot(0.04, -0.036), spot(0.045, 0), spot(0.04, 0.038), spot(0, 0.04), spot(-0.05, 0.028)], colours, cut);
    cel(context, limb(place(-0.01, 0.034), place(0.05, 0.066), 0.0145, 0.009, 0.05), colours, fine);
    return;
  }
  cel(context, [spot(-0.05, -0.03), spot(0, -0.044), spot(0.04, -0.042), spot(0.052, 0), spot(0.04, 0.042), spot(0, 0.044), spot(-0.05, 0.03)], colours, cut);
  for (const row of [0.032, 0.011, -0.01, -0.031]) cel(context, limb(place(0.02, row), place(0.056, row * 0.92), 0.0125, 0.0135, 0.05), colours, fine);
  cel(context, limb(place(-0.012, 0.036), place(0.034, 0.03), 0.014, 0.0115, 0.05), colours, fine);
}

function drawLantern(context, p, tip, axis, { metal, flare, green, plain }, cut) {
  const right = unit(cross(axis, Math.abs(axis[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), front = cross(right, axis);
  const drum = (from, to, radius) => hull(flat([...ring(along(tip, axis, from), right, front, radius, radius), ...ring(along(tip, axis, to), right, front, radius, radius)].map(p)));
  const [x, y, unitSize] = p(along(tip, axis, 0.13)), light = green ? ["225,255,235", "70,240,150", "20,190,120"] : ["255,250,225", "255,190,70", "255,110,30"];
  cel(context, drum(0.03, 0.23, 0.062), { fill: plain ? metal.rim : `rgb(${light[1]})`, shade: plain ? metal.rim : `rgb(${light[2]})`, ink: metal.ink }, { ...cut, rim: 0 });
  for (const turn of [0.4, 1.97, 3.54, 5.11]) {
    const post = along(scale(right, Math.cos(turn) * 0.064), front, Math.sin(turn) * 0.064);
    stroke(context, flat([p(add(along(tip, axis, 0.03), post)), p(add(along(tip, axis, 0.23), post))]), unitSize * 0.012, metal.ink);
  }
  cel(context, drum(0, 0.035, 0.08), metal, cut);
  cel(context, drum(0.225, 0.26, 0.082), metal, cut);
  cel(context, drum(0.26, 0.31, 0.04), metal, cut);
  if (plain) return;
  const reach = unitSize * (0.3 + 0.42 * flare), glow = context.createRadialGradient(x, y, 0, x, y, reach);
  glow.addColorStop(0, `rgba(${light[0]},0.55)`); glow.addColorStop(0.18, `rgba(${light[1]},0.42)`); glow.addColorStop(1, `rgba(${light[2]},0)`);
  context.save(); context.globalCompositeOperation = "lighter"; context.fillStyle = glow; context.beginPath(); context.arc(x, y, reach, 0, 7); context.fill();
  if (flare > 1) for (const [turn, far] of [[0, 1.5], [Math.PI / 2, 0.8]]) {
    const dx = Math.cos(turn) * reach * far, dy = Math.sin(turn) * reach * far;
    stroke(context, [[x - dx, y - dy], [x, y], [x + dx, y + dy]], (u) => unitSize * 0.05 * flare * (1 - Math.abs(u * 2 - 1)), `rgb(${light[0]})`);
  }
  context.restore();
}

export function drawFan(context, p, hand, aim, up, open, design, cut) {
  const size = p(hand)[2], spread = 0.12 + 0.95 * open, rib = (turn, reach) => p(along(along(hand, aim, Math.cos(turn) * reach), up, Math.sin(turn) * reach));
  const turns = Array.from({ length: 9 }, (_, step) => spread * (step / 4 - 1));
  cel(context, flat([rib(turns[0], 0.02), ...turns.map((turn, index) => rib(turn, index % 2 ? 0.385 : 0.4)), rib(turns[8], 0.02)]), design.fan, { ...cut, smooth: false });
  cel(context, flat([...turns.map((turn) => rib(turn, 0.29)), ...turns.map((turn) => rib(turn, 0.36)).reverse()]), design.band, { ...cut, line: 0, rim: 0, smooth: false });
  for (const turn of turns) stroke(context, flat([rib(turn, 0.03), rib(turn, 0.2), rib(turn, 0.36)]), size * 0.0055, design.fan.ink);
}

export function drawPerson(context, camera, bones, design, cloth, { plain = false } = {}) {
  const p = camera.project, pose = bones.pose, size = p(bones.neck)[2], parts = [];
  const cut = { line: Math.min(9, Math.max(1.6, size * 0.0085)), size: size * 0.022, rim: size * 0.007 };
  const part = (point, draw, bias = 0) => parts.push({ depth: camera.depth(point) + bias, draw });
  const { cloth: coat, trouser, boot, glove, trim } = design.wear;
  const down = [0, -1, 0], right = bones.shoulderSide, across = unit(cross(right, bones.spine)), front = dot(across, bones.facing) < 0 ? scale(across, -1) : across;
  const chest = mix(bones.neck, bones.waist, 0.3), hipSide = bones.side;
  for (const side of ["right", "left"]) {
    const hip = bones[side + "Hip"], knee = bones[side + "Knee"], foot = bones[side + "Foot"], ankle = mix(knee, foot, 0.86), sign = side === "right" ? 1 : -1;
    part(knee, () => {
      const leg = sleeve(p, [hip, knee, ankle], [0.096, 0.07, 0.05]);
      cel(context, leg.outline, trouser, { ...cut, rim: 0 });
      creases(context, leg, [[6, 0.9, 0.5], [7, 0.8, -0.4]], trouser.ink, size);
      cel(context, limb(p(mix(knee, foot, 0.52)), p(foot), 0.068, 0.056, 0.05), boot, cut);
      cel(context, limb(p(along(foot, bones.forward, -0.04)), p(along(foot, bones.forward, 0.17)), 0.05, 0.04, 0.05), boot, cut);
      const cuff = mix(knee, foot, 0.54), at = p(cuff), angle = Math.atan2(p(foot)[1] - at[1], p(foot)[0] - at[0]) + Math.PI / 2;
      stroke(context, [-1, 0, 1].map((u) => [at[0] + Math.cos(angle) * at[2] * 0.07 * u, at[1] + Math.sin(angle) * at[2] * 0.07 * u]), size * 0.016, trim);
    });
    part(mix(hip, knee, 0.35), () => {
      const top = p(along(bones.waist, hipSide, sign * 0.055)), middle = p(along(hip, hipSide, sign * 0.02)), end = p(mix(hip, knee, design.flap));
      if (Math.hypot(end[0] - middle[0], end[1] - middle[1]) < size * 0.13) return;
      const normal = (a, b) => { const angle = Math.atan2(b[1] - a[1], b[0] - a[0]) + Math.PI / 2; return [Math.cos(angle), Math.sin(angle)]; };
      const first = normal(top, end), second = normal(middle, end), at = (point, [nx, ny], reach) => [point[0] + nx * reach * point[2], point[1] + ny * reach * point[2]];
      const hem = [at(end, second, 0.135), at(end, second, 0), at(end, second, -0.135)], drop = end[2] * 0.03;
      const far = [end[0] - middle[0], end[1] - middle[1]], long = Math.hypot(...far) || 1;
      hem[1] = [hem[1][0] + far[0] / long * drop, hem[1][1] + far[1] / long * drop];
      cel(context, [corner(at(top, first, 0.075)), at(middle, second, 0.112), corner(hem[0]), hem[1], corner(hem[2]), at(middle, second, -0.112), corner(at(top, first, -0.075))], coat, cut);
      stroke(context, hem.map(([x, y]) => [x - far[0] / long * drop * 0.8, y - far[1] / long * drop * 0.8]), size * 0.013, trim);
      stroke(context, [at(top, first, 0.01), at(middle, second, 0.03), at(end, second, 0.02)], taper(size * 0.008), coat.ink);
    }, -0.05);
    const shoulder = along(bones[side + "Shoulder"], bones.spine, -0.045), elbow = bones[side + "Elbow"], hand = bones[side + "Hand"];
    part(mix(elbow, hand, 0.4), () => {
      drawHand(context, p, mix(elbow, hand, 0.8), hand, front, sign, glove, cut, design.weapon === "lamp" ? side === "left" && pose.grip < 0.5 : side === "right" && pose.thrown > 0.5);
      const arm = sleeve(p, [shoulder, elbow, mix(elbow, hand, 0.86)], [0.07, 0.056, 0.062]);
      cel(context, arm.outline, coat, cut);
      creases(context, arm, [[6, 0.9, 0.6], [7, 0.75, -0.5]], coat.ink, size);
      const [x, y, radius] = arm.spine.at(-2), before = arm.spine.at(-4), turn = Math.atan2(y - before[1], x - before[0]) + Math.PI / 2;
      stroke(context, [-0.95, 0, 0.95].map((u) => [x + Math.cos(turn) * radius * u, y + Math.sin(turn) * radius * u]), size * 0.012, trim);
      if (design.epaulette) cel(context, limb(p(along(shoulder, bones.spine, 0.05)), p(along(shoulder, right, sign * 0.055)), 0.032, 0.036, 0.1), design.epaulette, { ...cut, size: size * 0.01 });
    }, -0.06);
  }
  const strip = (left, middle, far, colours) => {
    const hem = [left.at(-1), mix(left.at(-1), middle.at(-1), 0.5), middle.at(-1), mix(middle.at(-1), far.at(-1), 0.5), far.at(-1)].map(p);
    const lift = size * 0.03;
    cel(context, [...left.slice(0, -1).map(p), corner(hem[0]), [hem[1][0], hem[1][1] - lift], hem[2], [hem[3][0], hem[3][1] - lift], corner(hem[4]), ...far.slice(0, -1).reverse().map(p)], colours, cut);
    stroke(context, middle.slice(1).map(p), taper(size * 0.011), colours.ink);
    for (const [a, b, u] of [[left, middle, 0.5], [middle, far, 0.5]]) stroke(context, a.slice(2).map((point, index) => p(mix(point, b[index + 2], u))), taper(size * 0.007), colours.ink);
  };
  if (cloth) part(mix(bones.pelvis, cloth.tailB[2], 0.5), () => strip(cloth.tailA, cloth.tailB, cloth.tailC, { ...coat, fill: dot(bones.forward, camera.forward) > 0.1 ? coat.fill : coat.shade }), 0.05);
  part(bones.waist, () => {
    cel(context, hull(flat([...ring(bones.waist, right, front, 0.128, 0.095), ...ring(bones.pelvis, hipSide, front, 0.15, 0.11), ...ring(along(bones.pelvis, bones.spine, -0.08), hipSide, front, 0.15, 0.12)].map(p))), coat, cut);
    cel(context, hull(flat([...ring(bones.waist, right, front, 0.128, 0.095), ...ring(chest, right, front, 0.172, 0.115), ...ring(along(bones.neck, bones.spine, -0.045), right, front, 0.165, 0.07), ...ring(along(bones.neck, bones.spine, 0.01), right, front, 0.07, 0.05)].map(p))), coat, cut);
    const seen = camera.depth(along(chest, front, 0.12)) < camera.depth(chest) + 0.02, spot = (u, height, deep = 0.108) => p(along(along(mix(bones.waist, bones.neck, height), right, u), front, deep * Math.sqrt(1 - (u / 0.19) ** 2)));
    if (seen) {
      if (design.weapon === "lamp") {
        cel(context, flat([spot(-0.05, 1.02, 0.06), spot(0.05, 1.02, 0.06), spot(0.02, 0.62), spot(0, 0.5), spot(-0.02, 0.62)]), { ...coat, fill: trim, shade: design.metal.shade }, { ...cut, rim: 0, smooth: false });
        for (const sign of [-1, 1]) cel(context, flat([spot(sign * 0.045, 1.04, 0.06), spot(sign * 0.12, 0.86), spot(sign * 0.075, 0.74), spot(0, 0.44)]), coat, { ...cut, smooth: false });
        stroke(context, flat([spot(0, 0.44), spot(0, 0)]), taper(size * 0.009), coat.ink);
      } else {
        stroke(context, flat([spot(0.02, 1), spot(0.015, 0.5), spot(0.01, 0)]), taper(size * 0.009), coat.ink);
        for (const height of [0.82, 0.58, 0.34]) for (const u of [-0.045, 0.075]) { const at = spot(u, height); context.fillStyle = trim; context.beginPath(); context.arc(at[0], at[1], size * 0.0125, 0, 7); context.fill(); }
      }
    }
    stroke(context, flat([-1, -0.5, 0, 0.5, 1].map((u) => p(along(along(bones.waist, right, u * 0.132), front, 0.1 * Math.sqrt(1 - u * u * 0.98))))), size * 0.032, trim);
  });
  part(bones.neck, () => cel(context, hull(flat([...ring(along(bones.neck, bones.spine, -0.01), right, front, 0.064, 0.054), ...ring(along(bones.neck, bones.spine, 0.055), right, front, 0.046, 0.044)].map(p))), design.weapon === "lamp" ? coat : { ...coat, fill: coat.shade }, cut), -0.1);
  if (design.cape && cloth) part(mix(chest, cloth.capeB[3], 0.5), () => strip(cloth.capeA, cloth.capeB, cloth.capeC, dot(bones.facing, camera.forward) > 0 ? design.cape : { ...design.cape, fill: design.cape.shade }), 0.1);
  part(bones.head, () => {
    const centre = along(bones.head, bones.headUp, 0.02), middle = camera.depth(centre);
    const view = ([x, y, z]) => { const point = add(centre, add(scale(bones.headSide, x * HEAD), add(scale(bones.headUp, y * HEAD), scale(bones.headForward, z * HEAD)))), spot = p(point); return [spot[0], spot[1], (middle - camera.depth(point)) / HEAD]; };
    let sway = [0, 0, 0];
    if (cloth?.hair) {
      const lag = subtract(cloth.hair.at(-1), add(cloth.hair[0], [0, -0.2, 0]));
      sway = [dot(lag, bones.headSide), dot(lag, bones.headUp), dot(lag, bones.headForward)].map((value) => Math.max(-1, Math.min(1, value * 5 * design.sway)));
    }
    const face = { ...design.face, open: pose.eye, brow: design.face.brow + pose.brow, mouth: pose.mouth || design.face.mouth, shout: pose.shout > 0.5 };
    const locks = design.locks.map((lock) => ({ ...lock, bend: add(lock.bend, scale(sway, 0.12)), tip: add(lock.tip, scale(sway, 0.55)) }));
    drawHead(context, { view, size: p(centre)[2] * HEAD }, { ...design, face, locks });
  }, -0.12);
  if (design.weapon === "lamp") {
    const tail = along(bones.rightHand, bones.bladeDirection, -0.55), tip = along(bones.rightHand, bones.bladeDirection, 0.9);
    part(mix(bones.rightHand, tip, 0.3), () => {
      cel(context, limb(p(tail), p(tip), 0.017, 0.017, 0), design.metal, cut);
      cel(context, limb(p(tail), p(along(tail, bones.bladeDirection, 0.07)), 0.026, 0.024, 0), design.metal, cut);
      for (const spot of [0.12, -0.16]) cel(context, limb(p(along(bones.rightHand, bones.bladeDirection, spot)), p(along(bones.rightHand, bones.bladeDirection, spot + 0.05)), 0.023, 0.023, 0), { ...design.metal, fill: trim }, cut);
      drawLantern(context, p, tip, bones.bladeDirection, { metal: design.lantern, flare: pose.flare, green: pose.green > 0.5, plain }, cut);
    });
  } else for (const side of ["right", "left"]) {
    if (side === "right" && pose.thrown > 0.5) continue;
    const { hand, aim, up } = fanFrame(bones, side);
    part(hand, () => drawFan(context, p, hand, aim, up, pose.fan, design, cut), -0.1);
  }
  parts.sort((a, b) => b.depth - a.depth).forEach(({ draw }) => draw());
}

export function fanFrame(bones, side) {
  const hand = bones[side + "Hand"], aim = unit(along(subtract(hand, bones[side + "Elbow"]), bones.facing, 0.08)), sideways = unit(cross(aim, bones.shoulderSide));
  const up = dot(sideways, sideways) < 0.5 ? [0, 1, 0] : sideways;
  return { hand, aim, up };
}
