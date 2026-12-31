import { mix, radians, seeded } from "./math.mjs";


export const LIGHT = [-0.62, -0.78];

export function trace(points, { closed = true, smooth = true, dx = 0, dy = 0 } = {}, path = new Path2D()) {
  const count = points.length;
  if (count < 2) return path;
  const at = (index) => closed ? points[(index + count) % count] : points[Math.max(0, Math.min(count - 1, index))];
  path.moveTo(points[0][0] + dx, points[0][1] + dy);
  const last = closed ? count : count - 1;
  for (let index = 0; index < last; index++) {
    const before = at(index - 1), from = at(index), to = at(index + 1), after = at(index + 2);
    if (!smooth) { path.lineTo(to[0] + dx, to[1] + dy); continue; }
    const leave = from[4] ? 0 : 1 / 6, arrive = to[4] ? 0 : 1 / 6;
    path.bezierCurveTo(
      from[0] + (to[0] - before[0]) * leave + dx, from[1] + (to[1] - before[1]) * leave + dy,
      to[0] - (after[0] - from[0]) * arrive + dx, to[1] - (after[1] - from[1]) * arrive + dy,
      to[0] + dx, to[1] + dy);
  }
  if (closed) path.closePath();
  return path;
}

export const corner = (point) => [point[0], point[1], point[2], point[3], 1];

export function cel(context, points, colours, { size = 8, line = 3, smooth = true, rim = 0, shade = 1 } = {}) {
  const path = trace(points, { smooth });
  if (line > 0) {
    context.strokeStyle = colours.ink;
    context.lineJoin = "round";
    context.lineWidth = line * 2;
    context.stroke(path);
    context.lineWidth = line * 1.4;
    context.stroke(trace(points, { smooth, dx: -LIGHT[0] * line * 0.8, dy: -LIGHT[1] * line * 0.8 }));
  }
  context.fillStyle = colours.fill;
  context.fill(path);
  context.save();
  context.clip(path);
  if (shade) {
    const shadow = new Path2D();
    shadow.rect(-4000, -4000, 10000, 10000);
    trace(points, { smooth, dx: LIGHT[0] * size, dy: LIGHT[1] * size }, shadow);
    context.fillStyle = colours.shade;
    context.fill(shadow, "evenodd");
  }
  if (rim && colours.rim) {
    const edge = new Path2D();
    edge.rect(-4000, -4000, 10000, 10000);
    trace(points, { smooth, dx: -LIGHT[0] * rim, dy: -LIGHT[1] * rim }, edge);
    context.fillStyle = colours.rim;
    context.fill(edge, "evenodd");
  }
  context.restore();
  return path;
}

export function limb(from, to, startRadius, endRadius, swell = 0, swellAt = 0.35) {
  const angle = Math.atan2(to[1] - from[1], to[0] - from[0]);
  const reach = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const start = startRadius * from[2], end = endRadius * to[2];
  const points = [];
  const place = (distance, side) => points.push([
    from[0] + Math.cos(angle) * distance - Math.sin(angle) * side,
    from[1] + Math.sin(angle) * distance + Math.cos(angle) * side]);
  for (const [distance, side] of [[-0.95, 0], [-0.6, -0.75]]) place(distance * start, side * start);
  place(0, -start);
  place(reach * swellAt, -mix(start, end, swellAt) * (1 + swell));
  place(reach * 0.8, -mix(start, end, 0.8) * (1 + swell * 0.3));
  place(reach, -end);
  for (const [distance, side] of [[0.7, -0.7], [0.95, 0], [0.7, 0.7]]) place(reach + distance * end, side * end);
  place(reach, end);
  place(reach * 0.8, mix(start, end, 0.8) * (1 + swell * 0.3));
  place(reach * swellAt, mix(start, end, swellAt) * (1 + swell));
  place(0, start);
  place(-0.6 * start, 0.75 * start);
  return points;
}

export function stroke(context, points, widths, colour) {
  if (points.length < 2) return;
  const left = [], right = [];
  points.forEach((point, index) => {
    const before = points[Math.max(0, index - 1)], after = points[Math.min(points.length - 1, index + 1)];
    const angle = Math.atan2(after[1] - before[1], after[0] - before[0]) + Math.PI / 2;
    const width = (typeof widths === "function" ? widths(index / (points.length - 1)) : widths) / 2;
    left.push([point[0] + Math.cos(angle) * width, point[1] + Math.sin(angle) * width]);
    right.push([point[0] - Math.cos(angle) * width, point[1] - Math.sin(angle) * width]);
  });
  context.fillStyle = colour;
  context.fill(trace([...left, ...right.reverse()]));
}

export const taper = (width) => (u) => width * Math.sin(Math.PI * Math.min(1, u * 0.92 + 0.06)) ** 0.7;

export function tongue(base, angle, reach, width, seed, teeth = 4) {
  const random = seeded(seed);
  const across = angle + Math.PI / 2;
  const sides = [[], []];
  for (let step = 0; step <= teeth; step++) {
    const u = step / (teeth + 1);
    for (const [index, sign] of [[0, 1], [1, -1]]) {
      const spread = width / 2 * (1 - u) ** 0.8 * random(0.7, 1.25) * sign;
      const forward = reach * u + random(-0.05, 0.05) * reach;
      const at = (distance, side) => [
        base[0] + Math.cos(angle) * distance + Math.cos(across) * side,
        base[1] + Math.sin(angle) * distance + Math.sin(across) * side, 1, 1, 1];
      sides[index].push(at(forward, spread));
      if (step > 0 && random() > 0.35) sides[index].push(at(forward + reach * random(0.1, 0.22), spread * random(1.15, 1.7)), at(forward + reach * 0.05, spread * 0.6));
    }
  }
  const tip = [base[0] + Math.cos(angle) * reach, base[1] + Math.sin(angle) * reach, 1, 1, 1];
  return [...sides[0], tip, ...sides[1].reverse()];
}

export function dryBrush(context, spine, width, colour, seed, bristles = 16) {
  const random = seeded(seed);
  for (let index = 0; index < bristles; index++) {
    const side = random(-0.5, 0.5);
    const from = Math.floor(random(0, 0.55) * spine.length);
    const to = Math.floor(random(0.6, 1) * spine.length);
    const line = spine.slice(from, Math.max(to, from + 3)).map((point, at, list) => {
      const next = list[Math.min(list.length - 1, at + 1)], last = list[Math.max(0, at - 1)];
      const angle = Math.atan2(next[1] - last[1], next[0] - last[0]) + Math.PI / 2;
      const spread = side * width * (0.4 + 0.6 * (from + at) / spine.length);
      return [point[0] + Math.cos(angle) * spread, point[1] + Math.sin(angle) * spread];
    });
    stroke(context, line, taper(width * random(0.02, 0.09)), colour);
  }
}

export function radialLines(context, centre, { inner, outer, count, width, colour, seed }) {
  const random = seeded(seed);
  context.fillStyle = colour;
  for (let index = 0; index < count; index++) {
    const angle = (index + random(-0.45, 0.45)) / count * Math.PI * 2;
    const start = inner * random(0.85, 1.6), half = radians(width * random(0.2, 1.4)) / 2;
    context.beginPath();
    context.moveTo(centre[0] + Math.cos(angle) * start, centre[1] + Math.sin(angle) * start);
    context.lineTo(centre[0] + Math.cos(angle - half) * outer, centre[1] + Math.sin(angle - half) * outer);
    context.lineTo(centre[0] + Math.cos(angle + half) * outer, centre[1] + Math.sin(angle + half) * outer);
    context.fill();
  }
}
