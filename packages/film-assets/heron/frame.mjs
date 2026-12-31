import { createCanvas, drawSoft } from "../kit/canvas.mjs";
import { makeCamera, mirror, STAGE } from "./camera.mjs";
import { EASES, add, clamp, distance, mix, radians, seeded } from "./math.mjs";
import { bonesAt, buildTrack, drawnTime, simulateCloth } from "./motion.mjs";
import { drawBell } from "./bell.mjs";
import { drawHeron } from "./heron.mjs";
import { drawFistTrail, drawSlash, drawSpeedLines, EFFECTS } from "./effects.mjs";
import { drawRipples, drawSky, drawWater, sceneryDrawables } from "./world.mjs";
import { radialLines, tongue, trace } from "./ink.mjs";
import { PALETTES } from "./palette.mjs";

export const OUTPUT = { width: 1920, height: 1080 };

const canvas = (width, height) => { const surface = createCanvas(width, height); return { surface, context: surface.getContext("2d") }; };
const stage = canvas(STAGE.width, STAGE.height), layer = canvas(STAGE.width, STAGE.height), output = canvas(OUTPUT.width, OUTPUT.height);
const small = canvas(480, 270), soft = canvas(480, 270);

const grain = Array.from({ length: 4 }, (_, index) => {
  const tile = canvas(960, 540), pixels = tile.context.createImageData(960, 540), random = seeded(index + 77);
  for (let offset = 0; offset < pixels.data.length; offset += 4) { const value = random(0, 255); pixels.data[offset] = pixels.data[offset + 1] = pixels.data[offset + 2] = value; pixels.data[offset + 3] = 255; }
  tile.context.putImageData(pixels, 0, 0);
  return tile.surface;
});

export function prepareFilm(film) {
  let start = 0;
  const shots = film.shots.map((shot) => {
    const tracks = Object.fromEntries(Object.entries(shot.figures).map(([name, keys]) => [name, buildTrack(name, keys)]));
    for (const event of shot.effects ?? []) if (!EFFECTS[event.type]) throw new Error(`${shot.name}: no effect named ${event.type}`);
    const prepared = { ...shot, start, tracks, cloth: {} };
    start += shot.frames;
    return prepared;
  });
  return { ...film, shots, frames: start };
}

export function cameraAt(shot, time) {
  const keys = shot.camera, index = Math.max(0, keys.findLastIndex((key) => key.at <= time));
  const from = keys[index], to = keys[index + 1] ?? from;
  const u = to === from ? 0 : EASES[to.ease ?? "both"](clamp((time - from.at) / (to.at - from.at)));
  const take = (field, fallback) => mix(from[field] ?? fallback, to[field] ?? from[field] ?? fallback, u);
  let eye = take("eye"), target = take("target");
  if (shot.follow) {
    const { figure, axes = [1, 0, 0], lag = 0 } = shot.follow;
    const root = bonesAt(figure, shot.tracks[figure], Math.max(0, time - lag)).pose.root.map((value, axis) => value * axes[axis]);
    eye = add(eye, root); target = add(target, root);
  }
  const drift = shot.handheld ?? 0.012;
  target = add(target, [Math.sin(time * 0.13) * drift, Math.sin(time * 0.19 + 1) * drift, 0]);
  return { ...makeCamera({ eye, target, lens: take("lens", 40) }), roll: take("roll", 0), zoom: take("zoom", 1) };
}

function splitBell(target, camera, amount, paint) {
  const angle = radians(-62), centre = camera.project([amount.at[0], amount.at[1], amount.at[2]]);
  const u = amount.u, size = centre[2], water = camera.project([amount.at[0], 0, amount.at[2]])[1], above = Math.sign(centre[1] - water), sunk = water - above * size * 0.22;
  layer.context.clearRect(0, 0, STAGE.width, STAGE.height);
  paint(layer.context);
  const far = 4000, along = [Math.cos(angle), Math.sin(angle)], across = [-along[1], along[0]];
  for (const sign of [-1, 1]) {
    target.save();
    target.beginPath(); target.rect(0, above < 0 ? 0 : sunk, STAGE.width, above < 0 ? sunk : STAGE.height); target.clip();
    if (sign < 0) { const drop = amount.fall ** 2; target.translate(size * 0.35 * drop, -above * size * 1.45 * drop); }
    const slide = u ** 1.7 * size * (sign > 0 ? 1.55 : 0.12);
    const turn = sign * u ** 2 * (sign > 0 ? 0.42 : 0.07);
    target.translate(centre[0] - along[0] * slide * (sign > 0 ? 1 : -1) + across[0] * sign * u * size * 0.28, centre[1] - along[1] * slide * (sign > 0 ? 1 : -1) + u * u * size * 0.15);
    target.rotate(turn); target.translate(-centre[0], -centre[1]);
    target.beginPath();
    const a = [centre[0] - along[0] * far, centre[1] - along[1] * far], b = [centre[0] + along[0] * far, centre[1] + along[1] * far];
    target.moveTo(...a); target.lineTo(...b); target.lineTo(b[0] + across[0] * far * sign, b[1] + across[1] * far * sign); target.lineTo(a[0] + across[0] * far * sign, a[1] + across[1] * far * sign);
    target.clip(); target.drawImage(layer.surface, 0, 0); target.restore();
  }
}

export function drawFrame(film, frame) {
  const shot = film.shots.findLast((candidate) => candidate.start <= frame);
  const time = frame - shot.start;
  const mood = shot.mood ?? "dusk";
  const camera = cameraAt(shot, time);
  const flash = (shot.flashes ?? []).find((candidate) => time >= candidate.at && time < candidate.at + candidate.frames);
  const palette = PALETTES[flash?.palette ?? mood];
  const context = stage.context;
  context.setTransform(1, 0, 0, 1, 0, 0); context.globalAlpha = 1; context.globalCompositeOperation = "source-over";
  const wind = shot.wind ?? [-9, 1, 0];

  const figures = Object.entries(shot.tracks).map(([name, track]) => {
    const drawn = drawnTime(track, time);
    shot.cloth[name] ??= simulateCloth(name, track, shot.frames, wind);
    const cloth = shot.cloth[name][Math.min(shot.frames, Math.max(0, Math.round(drawn)))];
    return { name, track, drawn, bones: bonesAt(name, track, drawn), cloth };
  }).filter(({ bones }) => !bones.pose.hidden);
  const paint = (target, view) => ({ name, bones, cloth }) => name === "heron"
    ? drawHeron(target, view, bones, cloth, palette.heron, { time })
    : drawBell(target, view, bones, cloth, palette.bell, { glow: !flash, wounds: (shot.wounds ?? []).filter((wound) => time >= wound.at).map((wound) => ({ ...wound, open: clamp((time - wound.at + 1) / 3), hot: time - wound.at < 14 })) });

  if (flash) drawFlash(context, camera, flash, palette);
  else {
    context.fillStyle = "#000"; context.fillRect(0, 0, STAGE.width, STAGE.height);
    drawSky(context, camera, mood, frame);
    drawWater(context, camera, mood, frame, stage.surface);
    if (camera.horizon < STAGE.height - 60) {
      layer.context.clearRect(0, 0, STAGE.width, STAGE.height);
      const reflected = mirror(camera);
      [...figures.map((figure) => ({ depth: camera.depth(figure.bones.pose.root), draw: (target) => paint(target, reflected)(figure) })), ...sceneryDrawables(reflected, mood, frame)]
        .sort((a, b) => b.depth - a.depth).forEach((item) => item.draw(layer.context));
      context.save(); context.beginPath(); context.rect(0, Math.max(0, camera.horizon), STAGE.width, STAGE.height); context.clip();
      context.globalAlpha = 0.5;
      const slices = 90, tall = STAGE.height / slices, tick = Math.floor(frame / 3);
      for (let slice = Math.max(0, Math.floor(camera.horizon / tall)); slice < slices; slice++) {
        const sway = Math.sin(slice * 1.9 + tick * 0.9) * (2 + (slice * tall - camera.horizon) * 0.018);
        context.drawImage(layer.surface, 0, slice * tall, STAGE.width, tall + 1, sway, slice * tall, STAGE.width, tall + 1);
      }
      context.restore();
    }
    drawRipples(context, camera, mood, frame);
  }

  const items = flash ? [] : sceneryDrawables(camera, mood, frame);
  for (const figure of figures) {
    const split = shot.split && figure.name === "bell" && time >= shot.split.at;
    const depth = camera.depth(figure.name === "bell" ? figure.bones.centre : figure.bones.neck);
    items.push({ depth, draw: (target) => split
      ? splitBell(target, camera, { at: figure.bones.centre, u: clamp((time - shot.split.at) / shot.split.frames), fall: clamp((time - shot.split.at - 13) / 13) }, (surface) => paint(surface, camera)(figure))
      : paint(target, camera)(figure) });
    items.push(...trails(figure, camera, palette, depth, time));
  }
  for (const planned of shot.effects ?? []) {
    const event = planned.attach ? { ...planned, where: bonesAt(planned.attach[0], shot.tracks[planned.attach[0]], planned.at)[planned.attach[1]] } : planned;
    const effect = EFFECTS[event.type], on = event.on ?? effect.on ?? 2;
    const age = Math.floor((time - event.at) / on) * on;
    if (time < event.at || age >= effect.life) continue;
    items.push({ depth: camera.depth(event.where) - (event.near ?? 0.6), draw: (target) => effect.draw(target, camera, { ...event, at: event.where }, age, palette.effects) });
  }
  items.sort((a, b) => b.depth - a.depth).forEach((item) => item.draw(context));
  for (const lines of shot.lines ?? []) if (time >= lines.at && time < lines.at + lines.frames) {
    drawSpeedLines(context, { ...lines, colour: flash ? palette.black : lines.colour, seed: Math.floor(frame / 2) + 3, centre: lines.focus && camera.project(lines.focus) });
  }
  return finish(shot, camera, time, frame, flash);
}

function trails(figure, camera, palette, depth, time) {
  const { name, track, drawn, bones } = figure, window = 5, items = [];
  const from = Math.max(track[0].at, time - window);
  if (drawn - from < 0.75) return items;
  const sample = Array.from({ length: 21 }, (_, step) => { const at = mix(from, drawn, step / 20); return { at, bones: bonesAt(name, track, at), fresh: step / 20 }; });
  if (name === "heron" && bones.pose.drawn && sample[0].bones.pose.drawn) {
    const striking = sample.filter(({ at }) => track.some((key, index) => index > 0 && ["whip", "snap"].includes(key.ease) && at >= track[index - 1].at && at <= key.at));
    const path = striking.map(({ bones: past, fresh }) => ({ tip: past.bladeEnd, hilt: past.bladeStart, fresh: fresh ** 0.7 }));
    const swept = path.slice(1).reduce((total, point, index) => total + distance(point.tip, path[index].tip) - distance(point.hilt, path[index].hilt) * 0.7, 0);
    if (swept > 1.25) items.push({ depth: depth - 0.15, draw: (target) => drawSlash(target, camera, path, palette.effects, Math.floor(time / 2)) });
  }
  if (name === "bell") for (const hand of ["rightHand", "leftHand"]) {
    const path = sample.map(({ bones: past }) => ({ at: past[hand] }));
    if (distance(path[8].at, path[20].at) > 1.15) items.push({ depth: camera.depth(bones[hand]) + 0.3, draw: (target) => drawFistTrail(target, camera, path, palette.bell, Math.floor(time / 2)) });
  }
  return items;
}

function drawFlash(context, camera, flash, palette) {
  context.fillStyle = palette.paper; context.fillRect(0, 0, STAGE.width, STAGE.height);
  const centre = camera.project(flash.centre), random = seeded(flash.at + 5);
  radialLines(context, centre, { inner: 330, outer: 2600, count: 170, width: 1.3, colour: palette.black, seed: flash.at + 11 });
  context.fillStyle = palette.black;
  for (let index = 0; index < 26; index++) {
    const angle = index / 26 * 6.283 + random(-0.1, 0.1), far = random(900, 1500);
    context.fill(trace(tongue([centre[0] + Math.cos(angle) * far, centre[1] + Math.sin(angle) * far], angle + Math.PI, far * random(0.25, 0.72), random(60, 230), index + flash.at, 6), { smooth: false }));
  }
  context.fillStyle = palette.paper;
  for (let index = 0; index < 15; index++) context.fill(trace(tongue(centre, index / 15 * 6.283 + random(-0.2, 0.2), random(280, 780), random(70, 200), index + 90, 5), { smooth: false }));
  for (let index = 0; index < 70; index++) {
    const angle = random(0, 6.283), far = random(200, 1100), r = random(2, 13);
    context.fillStyle = random() > 0.85 ? palette.accent : palette.black;
    context.beginPath(); context.ellipse(centre[0] + Math.cos(angle) * far, centre[1] + Math.sin(angle) * far, r * random(1, 3.4), r, angle, 0, 7); context.fill();
  }
}

function finish(shot, camera, time, frame, flash) {
  const target = output.context;
  target.setTransform(1, 0, 0, 1, 0, 0); target.globalAlpha = 1; target.globalCompositeOperation = "source-over"; target.filter = "none";
  let shakeX = 0, shakeY = 0, punch = camera.zoom;
  for (const { at, power, life = 12 } of shot.shakes ?? []) {
    const age = time - at;
    if (age < 0 || age >= life) continue;
    const fade = (1 - age / life) ** 1.6 * power;
    shakeX += Math.sin(age * 2.9 + at) * fade * 0.8; shakeY += (age % 2 ? -1 : 1) * fade; punch += fade * 0.0012;
  }
  shakeX = clamp(shakeX, -150, 150); shakeY = clamp(shakeY, -110, 110);
  target.save();
  target.translate(OUTPUT.width / 2 + shakeX, OUTPUT.height / 2 + shakeY);
  target.rotate(radians(camera.roll)); target.scale(punch, punch);
  target.drawImage(stage.surface, -STAGE.width / 2, -STAGE.height / 2);
  target.restore();
  if (!flash) {
    small.context.globalCompositeOperation = "source-over"; small.context.drawImage(output.surface, 0, 0, 480, 270);
    small.context.globalCompositeOperation = "multiply"; small.context.drawImage(output.surface, 0, 0, 480, 270);
    soft.context.clearRect(0, 0, 480, 270); drawSoft(soft.context, small.surface);
    target.globalCompositeOperation = "screen"; target.globalAlpha = 0.34; target.drawImage(soft.surface, 0, 0, OUTPUT.width, OUTPUT.height);
    target.globalCompositeOperation = "multiply"; target.globalAlpha = 1;
    const vignette = target.createRadialGradient(960, 520, 520, 960, 540, 1240);
    vignette.addColorStop(0, "#ffffff"); vignette.addColorStop(1, "#8c78b4");
    target.fillStyle = vignette; target.fillRect(0, 0, OUTPUT.width, OUTPUT.height);
  }
  target.globalCompositeOperation = "overlay"; target.globalAlpha = 0.07;
  target.drawImage(grain[Math.floor(frame / 2) % 4], 0, 0, OUTPUT.width, OUTPUT.height);
  target.globalCompositeOperation = "source-over"; target.globalAlpha = 1;
  const { fadeIn = 0, fadeOut = 0 } = shot;
  const dark = Math.max(fadeIn ? 1 - time / fadeIn : 0, fadeOut ? 1 - (shot.frames - 1 - time) / fadeOut : 0);
  if (dark > 0) { target.fillStyle = `rgba(8,6,20,${clamp(dark)})`; target.fillRect(0, 0, OUTPUT.width, OUTPUT.height); }
  return output.surface;
}
