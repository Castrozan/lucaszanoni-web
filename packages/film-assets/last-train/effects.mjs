import { STAGE } from "./camera.mjs";
import { add, along, clamp, cross, hull, mix, ramp, scale, seeded, subtract, unit } from "./math.mjs";
import { drawFan } from "./person.mjs";
import { ISAURA } from "./cast.mjs";
import { cel, corner, dryBrush, radialLines, stroke, taper, tongue, trace } from "./ink.mjs";

const outlined = (context, shapes, colours, line, shift, smooth = false) => {
  const paths = shapes.map((points) => trace(points, { smooth }));
  context.lineJoin = "round"; context.strokeStyle = colours.ink; context.lineWidth = line * 2;
  paths.forEach((path) => context.stroke(path));
  context.fillStyle = colours.shade; paths.forEach((path) => context.fill(path));
  context.fillStyle = colours.fill;
  paths.forEach((path, index) => { context.save(); context.clip(path); context.fill(trace(shapes[index], { smooth, dx: -shift, dy: -shift * 0.8 })); context.restore(); });
};

const glow = (context, at, radius, colour, alpha) => {
  const halo = context.createRadialGradient(at[0], at[1], 0, at[0], at[1], radius);
  halo.addColorStop(0, `rgba(${colour},${alpha})`); halo.addColorStop(0.35, `rgba(${colour},${alpha * 0.45})`); halo.addColorStop(1, `rgba(${colour},0)`);
  context.save(); context.globalCompositeOperation = "lighter"; context.fillStyle = halo;
  context.fillRect(at[0] - radius, at[1] - radius, radius * 2, radius * 2); context.restore();
};

export const EFFECTS = {
  fan: { life: 30, on: 1, draw(context, camera, event, age) {
    const { to, spin = 50, tilt = 0.35, flight = 14, bend = 0.2 } = event, u = Math.min(1, age / flight), at = add(add(event.at, scale(subtract(to, event.at), u)), [0, Math.sin(u * Math.PI) * bend, 0]);
    const place = (degrees, centre, ghost) => {
      const turn = degrees * Math.PI / 180, aim = [Math.cos(turn), Math.sin(turn) * (1 - tilt), Math.sin(turn) * tilt], up = [-Math.sin(turn), Math.cos(turn) * (1 - tilt), Math.cos(turn) * tilt], size = camera.project(centre)[2];
      context.save(); context.globalAlpha = ghost;
      drawFan(context, camera.project, along(centre, aim, -0.18), aim, up, 1, ISAURA, { line: Math.max(1.5, size * 0.0085), size: size * 0.02, rim: size * 0.006 });
      context.restore();
    };
    if (event.rest) { place(spin, event.at, 1); return; }
    for (const [lag, ghost] of [[2, 0.18], [1, 0.4], [0, 1]]) { const past = Math.max(0, u - lag / flight); place((age - lag) * spin, add(add(event.at, scale(subtract(to, event.at), past)), [0, Math.sin(past * Math.PI) * bend, 0]), ghost); }
  } },
  splash: { life: 20, draw(context, camera, event, age, colours) {
    const { size = 1, count: planned = 11, lean = [0, 0], seed = 1 } = event;
    const count = Math.ceil(planned * 0.55), random = seeded(seed), stature = 0.6 + ((seed * 0.618) % 1) * 0.8, u = age / 20, at = camera.project(event.at);
    const shapes = [];
    for (let index = 0; index < count; index++) {
      const side = (index + 0.5) / count * 2 - 1 + random(-0.06, 0.06);
      const speed = random(0.65, 1.15) * (1 - 0.45 * side * side);
      const rise = size * stature * speed * (1 - (1 - Math.min(1, u * 1.9)) ** 2.4) * (1 - ramp(0.45, 1, u) ** 1.6 * 0.85);
      const base = camera.project(along(event.at, camera.right, side * size * (0.3 + u * 0.42)));
      const angle = -Math.PI / 2 + side * 0.75 + lean[0] * 0.8 + random(-0.09, 0.09);
      const width = size * at[2] * random(0.3, 0.5) * (1 - u) ** 0.6;
      if (rise > 0.02) shapes.push(tongue(base, angle, rise * at[2], width, seed * 31 + index + Math.floor(age / 2) * 7, 1));
      if (u > 0.12) for (let drop = 0; drop < 6; drop++) {
        const fly = u * 20 / 24, vx = side * size * random(0.7, 2.2) + lean[0] * size, vy = size * speed * random(3, 4.8);
        const point = camera.project(add(event.at, add(scale(camera.right, side * size * 0.3 + vx * fly), [0, Math.max(0, vy * fly - 4.9 * fly * fly * 1.5), 0])));
        const r = size * at[2] * random(0.02, 0.06) * (1 - u * 0.7);
        const tilt = Math.atan2(-(vy - 14.7 * fly), vx);
        shapes.push([0, 1, 2, 3, 4, 5].map((step) => { const turn = step / 6 * 6.283; const x = Math.cos(turn) * r * 1.9, y = Math.sin(turn) * r; return [point[0] + x * Math.cos(tilt) - y * Math.sin(tilt), point[1] + x * Math.sin(tilt) + y * Math.cos(tilt)]; }));
      }
    }
    outlined(context, shapes, colours.water, clamp(at[2] * 0.008, 1, 4), at[2] * size * 0.035, true);
  } },
  column: { life: 30, draw(context, camera, event, age, colours) {
    const { size = 3, seed = 3 } = event;
    const random = seeded(seed), u = age / 30, at = camera.project(event.at);
    const shapes = [];
    for (const layer of [0, 1, 2]) for (let index = 0; index < 9 - layer * 2; index++) {
      const side = (index + 0.5) / (9 - layer * 2) * 2 - 1;
      const grow = 1 - (1 - clamp(u * 2.4 - layer * 0.07)) ** 3;
      const rise = size * random(0.6, 1.1) * (1 - side * side * 0.62) * grow * (1 - ramp(0.4, 1, u) * 0.9) * (1 - layer * 0.18);
      const base = camera.project(along(event.at, camera.right, side * size * (0.2 + 0.22 * u) * (1 + layer * 0.3)));
      if (rise > 0.05) shapes.push(tongue(base, -Math.PI / 2 + side * (0.42 + layer * 0.3), rise * at[2], at[2] * size * random(0.13, 0.24) * (1 - ramp(0.35, 1, u) * 0.75), seed * 17 + index + layer * 50 + Math.floor(age / 2) * 3, 7));
    }
    outlined(context, shapes, colours.water, clamp(at[2] * 0.012, 1.4, 6), at[2] * size * 0.03);
    EFFECTS.splash.draw(context, camera, { ...event, size: size * 0.55, count: 14, seed: seed + 5 }, Math.min(19, age * 0.7), colours);
  } },
  mist: { life: 34, draw(context, camera, event, age, colours) {
    const { size = 1, seed = 2, drift = [0, 0.3, 0], count = 12 } = event;
    const random = seeded(seed), u = age / 34, puffs = [];
    for (let index = 0; index < count * 2; index++) {
      const angle = random(0, 6.283), out = (1 - (1 - u) ** 3) * size * random(0.4, 1.25);
      const point = camera.project(add(event.at, add(add(scale(camera.right, Math.cos(angle) * out), [0, Math.abs(Math.sin(angle)) * out * 0.42, 0]), scale(drift, u))));
      puffs.push([point[0], point[1], size * point[2] * random(0.12, 0.24) * ramp(-0.15, 0.3, u)]);
    }
    context.save(); context.globalAlpha = 0.8 - ramp(0.35, 1, u) * 0.8;
    for (const [colour, grow, dx] of [[colours.mist.ink, 1.05, 0], [colours.mist.shade, 1, 0], [colours.mist.fill, 0.74, -0.24]]) {
      context.fillStyle = colour; context.beginPath();
      for (const [x, y, r] of puffs) { const extra = grow > 1 ? 2.5 : 0; context.moveTo(x + r * dx + r * grow + extra, y + r * dx); context.arc(x + r * dx, y + r * dx, Math.max(0, r * grow + extra), 0, 7); }
      context.fill();
    }
    context.restore();
  } },
  sparks: { life: 16, on: 1, draw(context, camera, event, age, colours) {
    const { size = 1, seed = 4, count = 40, toward = [0, 0.4, 0] } = event;
    const random = seeded(seed), seconds = age / 24;
    const at = camera.project(event.at);
    if (age < 7 && !colours.flat) glow(context, at, size * at[2] * 1.3, "255,150,50", 0.75 * (1 - age / 7));
    if (age < 2) return;
    for (let index = 0; index < count; index++) {
      const velocity = scale(add(unit([random(-1, 1), random(-0.7, 1), random(-1, 1)]), toward), size * random(1.5, 8.5));
      const life = random(0.25, 1) * 16 / 24;
      if (seconds > life) continue;
      const place = (t) => camera.project(add(event.at, add(scale(velocity, (1 - Math.exp(-4 * t)) / 4), [0, -3.5 * t * t, 0])));
      const head = place(seconds + 0.02), tail = place(Math.max(0, seconds - 0.055));
      const width = size * head[2] * random(0.012, 0.034) * (1 - seconds / life);
      stroke(context, [tail, [mix(tail[0], head[0], 0.5), mix(tail[1], head[1], 0.5)], head], (v) => width * 2.2 * v + 0.6, colours.spark.edge);
      stroke(context, [[mix(tail[0], head[0], 0.4), mix(tail[1], head[1], 0.4)], [mix(tail[0], head[0], 0.7), mix(tail[1], head[1], 0.7)], head], (v) => width * v + 0.6, colours.spark.core);
    }
  } },
  shards: { life: 40, on: 1, draw(context, camera, event, age, colours) {
    const { size = 1, seed = 5, count = 14, toward = [0, 0.8, 0], speed = 3.4 } = event;
    const random = seeded(seed), seconds = age / 24;
    for (let index = 0; index < count; index++) {
      const velocity = scale(add(unit([random(-1, 1), random(-0.3, 1), random(-1, 1)]), toward), speed * random(0.35, 1.15));
      const centre = add(event.at, add(scale(velocity, seconds), [0, -6.2 * seconds * seconds, 0]));
      const radius = size * random(0.05, 0.19), spin = random(2, 9) * seconds + random(0, 6), axis = unit([random(-1, 1), random(-1, 1), random(-1, 1)]);
      if (centre[1] < -0.1 || camera.depth(centre) < 0.3) continue;
      const a = unit(cross(axis, [0.3, 1, 0.2])), b = cross(axis, a);
      const points = [0, 1, 2, 3, 4].map((corners) => {
        const turn = corners / 5 * 6.283 + spin, reach = radius * (0.65 + 0.5 * Math.abs(Math.sin(corners * 2.3 + index)));
        return along(along(centre, a, Math.cos(turn) * reach), b, Math.sin(turn) * reach);
      });
      const thick = scale(axis, radius * 0.45), front = points.map(camera.project), back = points.map((point) => camera.project(add(point, thick)));
      const line = clamp(front[0][2] * 0.007, 1, 4);
      const whole = hull([...front, ...back]).map(corner);
      if (whole.length < 3) continue;
      cel(context, whole, { ...colours.shard, fill: colours.shard.shade }, { line, size: 0, shade: 0, smooth: false });
      cel(context, front.map(corner), colours.shard, { line: line * 0.6, size: radius * front[0][2] * 0.2, rim: radius * front[0][2] * 0.12, smooth: false });
    }
  } },
  ring: { life: 22, draw(context, camera, event, age, colours) {
    const { size = 2, seed = 6 } = event, random = seeded(seed), u = age / 22, radius = size * (1 - (1 - u) ** 2.6);
    const at = (angle, r) => camera.project([event.at[0] + Math.cos(angle) * r, event.at[1] + 0.01, event.at[2] + Math.sin(angle) * r]);
    for (let piece = 0; piece < 16; piece++) {
      const start = piece / 16 * 6.283 + random(-0.1, 0.1), sweep = random(0.2, 0.42) * (1 - u * 0.5);
      const run = [0, 0.25, 0.5, 0.75, 1].map((v) => at(start + sweep * v, radius * (1 + 0.02 * random(-1, 1))));
      const width = run[2][2] * size * 0.045 * (1 - u) * random(0.6, 1.4);
      stroke(context, run, taper(width * 1.7), colours.water.ink); stroke(context, run, taper(width), colours.water.fill);
    }
  } },
  burst: { life: 6, on: 1, draw(context, camera, event, age, colours) {
    const { size = 1, seed = 8, spikes = 13 } = event, random = seeded(seed + Math.floor(age / 2)), u = age / 6;
    const at = camera.project(event.at);
    if (!colours.flat) glow(context, at, size * at[2] * 1.7, "255,190,110", 0.7 * (1 - u));
    for (const [colour, reach, from] of [[colours.burst.far, 1.45, 0.15], [colours.burst.edge, 1.12, 0.1], [colours.burst.core, 0.8, 0]]) {
      context.fillStyle = colour;
      const grow = (0.65 + 0.7 * u) * reach;
      for (let index = 0; index < spikes; index++) {
        const angle = (index + random(-0.35, 0.35)) / spikes * 6.283, far = size * at[2] * grow * random(0.45, 1.15);
        const near = far * clamp(u * 1.5 - 0.35 + from * u, 0, 0.92);
        const base = [at[0] + Math.cos(angle) * near, at[1] + Math.sin(angle) * near];
        context.fill(trace(tongue(base, angle, far - near, far * 0.3 * (1 - u), seed + index * 13 + Math.floor(age / 2), 3), { smooth: false }));
      }
      if (u < 0.35) { context.beginPath(); context.arc(at[0], at[1], size * at[2] * 0.34 * reach * (1 - u * 2), 0, 7); context.fill(); }
    }
  } },
  gleam: { life: 10, on: 1, draw(context, camera, event, age, colours) {
    const { size = 0.4 } = event, at = camera.project(event.at), open = Math.sin(Math.PI * clamp((age + 1) / 10));
    glow(context, at, size * at[2] * 1.4 * open, "180,220,255", 0.9);
    for (const [angle, reach] of [[0.25, 1], [0.25 + Math.PI / 2, 0.55], [1.03, 0.3], [2.6, 0.3]]) {
      const x = Math.cos(angle) * reach * size * at[2] * open, y = Math.sin(angle) * reach * size * at[2] * open;
      stroke(context, [[at[0] - x, at[1] - y], [at[0], at[1]], [at[0] + x, at[1] + y]], (u) => size * at[2] * 0.09 * open * (1 - Math.abs(u * 2 - 1)) + 0.5, "#ffffff");
    }
  } },
  seeds: { life: Infinity, on: 1, draw(context, camera, event, age) {
    const { count = 40, seed = 9, size = 1, wind = [-1.1, 0.12, 0] } = event, random = seeded(seed);
    for (let index = 0; index < count; index++) {
      const span = 11 * size, clock = age / 24;
      const wrap = (value) => ((value % span) + span) % span - span / 2;
      const point = add(event.at, [wrap(random(0, span) + wind[0] * clock * random(0.6, 1.5)), random(0.1, 3.4) * size + Math.sin(clock * 1.6 + index) * 0.12 + wind[1] * clock, random(-4, 4) * size]);
      if (camera.depth(point) < 0.5) continue;
      const at = camera.project(point), radius = clamp(at[2] * random(0.008, 0.018), 0.8, 12);
      glow(context, at, radius * 5, "255,220,170", 0.5);
      context.fillStyle = "#fff6dc"; context.beginPath(); context.ellipse(at[0], at[1], radius, radius * 0.7, index, 0, 7); context.fill();
    }
  } },
  cutLine: { life: 12, on: 1, draw(context, camera, event, age, colours) {
    const from = camera.project(event.at), to = camera.project(event.to), u = age / 12;
    const run = [0, 0.2, 0.4, 0.6, 0.8, 1].map((v) => [mix(from[0], to[0], v), mix(from[1], to[1], v)]);
    dryBrush(context, run, (event.size ?? 0.2) * from[2] * (3.4 - u * 2), colours.slash.edge, 5 + age, 34);
    const width = (event.size ?? 0.2) * from[2] * (1 - u) ** 1.6;
    stroke(context, run, taper(width * 2.4), colours.slash.edge); stroke(context, run, taper(width), colours.slash.core);
  } },
  pillar: { life: 40, on: 1, draw(context, camera, event, age) {
    const at = camera.project(event.at), u = age / 40, open = Math.min(1, age / 4) * (1 - u) ** 0.8, wide = (event.size ?? 1) * at[2] * open;
    context.save(); context.globalCompositeOperation = "lighter";
    for (const [spread, alpha] of [[1.6, 0.28], [0.8, 0.45], [0.28, 0.9]]) {
      const beam = context.createLinearGradient(at[0] - wide * spread, 0, at[0] + wide * spread, 0);
      beam.addColorStop(0, "rgba(255,190,90,0)"); beam.addColorStop(0.5, `rgba(255,225,160,${alpha})`); beam.addColorStop(1, "rgba(255,190,90,0)");
      context.fillStyle = beam; context.fillRect(at[0] - wide * spread, -200, wide * spread * 2, at[1] + 200);
    }
    context.restore();
  } },
};

export function drawSlash(context, camera, samples, colours, seed) {
  if (samples.length < 3) return;
  const outer = samples.map((sample) => camera.project(sample.tip)), inner = samples.map((sample) => camera.project(mix(sample.tip, sample.hilt, 0.62 * sample.fresh)));
  const middle = samples.map((sample) => camera.project(mix(sample.tip, sample.hilt, 0.3 * sample.fresh)));
  context.save();
  context.globalAlpha = 0.55; context.fillStyle = colours.trail; context.fill(trace([...outer, ...[...inner].reverse()]));
  context.globalAlpha = 0.95; context.fillStyle = colours.edge; context.fill(trace([...outer, ...[...middle].reverse()]));
  const core = samples.map((sample) => camera.project(mix(sample.tip, sample.hilt, 0.13 * sample.fresh)));
  context.fillStyle = colours.core; context.fill(trace([...outer, ...core.reverse()]));
  context.restore();
  dryBrush(context, middle, outer.at(-1)[2] * 0.5, colours.core, seed, 12);
}

export function drawSpeedLines(context, { strength = 1, angle = 0, colour = "#fff6e0", seed = 1, centre, clear = 0.55 }) {
  if (centre) { radialLines(context, centre, { inner: 620 * clear * 1.6, outer: 2100, count: Math.round(110 * strength), width: 1.5, colour, seed }); return; }
  const random = seeded(seed);
  context.save(); context.translate(STAGE.width / 2, STAGE.height / 2); context.rotate(angle);
  for (let index = 0; index < 46 * strength; index++) {
    const y = random(-1, 1), gap = Math.abs(y) < clear * 0.6 ? 0.3 : 1;
    const x = random(-1700, 1500), reach = random(260, 1100) * gap;
    context.globalAlpha = random(0.35, 0.95) * gap;
    stroke(context, [[x, y * 900], [x + reach / 2, y * 900], [x + reach, y * 900]], taper(random(2, 9) * gap), colour);
  }
  context.restore();
}
