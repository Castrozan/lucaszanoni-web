import { createCanvas, drawSoft } from "../kit/canvas.mjs";
import { makeCamera, mirror, STAGE } from "./camera.mjs";
import { EASES, add, along, clamp, distance, mix, radians, seeded } from "./math.mjs";
import { bonesAt, buildTrack, drawnTime, simulateCloth } from "./motion.mjs";
import { drawPerson, fanFrame } from "./person.mjs";
import { drawSlash, drawSpeedLines, EFFECTS } from "./effects.mjs";
import { drawFurniture, drawLights, drawRain, drawStation, floorPath } from "./station.mjs";
import { radialLines, tongue, trace } from "./ink.mjs";
import { PALETTES } from "./palette.mjs";

export const OUTPUT = { width: 1920, height: 1080 };

const canvas = (width, height) => { const surface = createCanvas(width, height); return { surface, context: surface.getContext("2d") }; };
const stage = canvas(STAGE.width, STAGE.height), layer = canvas(STAGE.width, STAGE.height), output = canvas(OUTPUT.width, OUTPUT.height);
const lit = canvas(STAGE.width, STAGE.height), small = canvas(480, 270), soft = canvas(480, 270);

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

function along2(keys, time) {
  const index = Math.max(0, keys.findLastIndex(([at]) => at <= time)), [at, value] = keys[index], next = keys[index + 1];
  return next ? mix(value, next[1], EASES[next[2] ?? "in"](clamp((time - at) / (next[0] - at)))) : value;
}

export function drawFrame(film, frame) {
  const shot = film.shots.findLast((candidate) => candidate.start <= frame), time = frame - shot.start, camera = cameraAt(shot, time);
  const flash = (shot.flashes ?? []).find((candidate) => time >= candidate.at && time < candidate.at + candidate.frames), palette = PALETTES[flash?.palette ?? "night"];
  const mood = shot.mood ?? "#b2b2ea", context = stage.context, wind = shot.wind ?? [-3, 0, 0];
  context.setTransform(1, 0, 0, 1, 0, 0); context.globalAlpha = 1; context.globalCompositeOperation = "source-over";
  const figures = Object.entries(shot.tracks).map(([name, track]) => {
    const drawn = drawnTime(track, time);
    shot.cloth[name] ??= simulateCloth(name, track, shot.frames, wind);
    return { name, track, drawn, bones: bonesAt(name, track, drawn), cloth: shot.cloth[name][Math.min(shot.frames, Math.max(0, Math.round(drawn)))] };
  }).filter(({ bones }) => !bones.pose.hidden);
  const paint = (target, view) => ({ name, bones, cloth }) => drawPerson(target, view, bones, palette.cast[name], cloth, { plain: Boolean(flash) });
  if (flash) drawFlash(context, camera, flash, palette);
  else {
    const broken = shot.broken && time >= shot.broken.at ? shot.broken.x : undefined;
    drawStation(context, camera, time, { offset: shot.train ? along2(shot.train, time) : 0, broken });
    context.save(); context.globalCompositeOperation = "multiply"; context.fillStyle = mood; context.fillRect(0, 0, STAGE.width, STAGE.height); context.restore();
    drawLights(context, camera, { offset: shot.train ? along2(shot.train, time) : 0, broken });
    layer.context.setTransform(1, 0, 0, 1, 0, 0); layer.context.clearRect(0, 0, STAGE.width, STAGE.height);
    const reflected = mirror(camera);
    [...figures].sort((a, b) => camera.depth(b.bones.pelvis) - camera.depth(a.bones.pelvis)).forEach(paint(layer.context, reflected));
    context.save(); floorPath(context, camera); context.clip(); context.globalAlpha = 0.3;
    const slices = 90, tall = STAGE.height / slices, tick = Math.floor(frame / 3);
    for (let slice = 0; slice < slices; slice++) context.drawImage(layer.surface, 0, slice * tall, STAGE.width, tall + 1, Math.sin(slice * 1.7 + tick * 0.9) * 5, slice * tall, STAGE.width, tall + 1);
    context.restore();
  }
  const lights = figures.filter(({ name }) => name === "ren").map(({ bones }) => ({ at: along(bones.rightHand, bones.bladeDirection, 1.03), reach: 1 + bones.pose.flare * 0.7, colour: bones.pose.green > 0.5 ? "80,255,170" : "255,170,70", power: 0.22 + 0.24 * Math.min(1.6, bones.pose.flare) }));
  for (const event of shot.effects ?? []) if (event.type === "burst" && time >= event.at && time < event.at + 10) lights.push({ at: event.where, reach: 2.2, colour: "255,150,60", power: 0.75 * (1 - (time - event.at) / 10) });
  const items = flash ? [] : [{ depth: camera.depth([camera.eye[0] + camera.forward[0] * 3, 1, -1.9]), draw: (target) => {
    layer.context.setTransform(1, 0, 0, 1, 0, 0); layer.context.globalAlpha = 1; layer.context.globalCompositeOperation = "source-over"; layer.context.clearRect(0, 0, STAGE.width, STAGE.height);
    drawFurniture(layer.context, camera);
    layer.context.globalCompositeOperation = "source-atop"; layer.context.globalAlpha = 0.45; layer.context.fillStyle = shade(mood); layer.context.fillRect(0, 0, STAGE.width, STAGE.height);
    layer.context.globalAlpha = 1; layer.context.globalCompositeOperation = "source-over";
    target.drawImage(layer.surface, 0, 0);
  } }];
  for (const figure of figures) {
    items.push({ depth: camera.depth(figure.bones.neck), draw: (target) => flash ? paint(target, camera)(figure) : lighten(target, camera, figure, paint, mood, lights) }, ...trails(figure, camera, palette, time));
    if (!flash) items.push({ depth: 90, draw: (target) => shadow(target, camera, figure.bones) });
  }
  for (const planned of shot.effects ?? []) {
    const event = planned.attach ? { ...planned, where: bonesAt(planned.attach[0], shot.tracks[planned.attach[0]], planned.at)[planned.attach[1]] } : planned;
    const effect = EFFECTS[event.type], on = event.on ?? effect.on ?? 2, age = Math.floor((time - event.at) / on) * on;
    if (time < event.at || age >= (event.life ?? effect.life)) continue;
    items.push({ depth: camera.depth(event.where) - (event.near ?? 0.6), draw: (target) => effect.draw(target, camera, { ...event, at: event.where }, age, palette.effects) });
  }
  items.sort((a, b) => b.depth - a.depth).forEach((item) => item.draw(context));
  for (const lines of shot.lines ?? []) if (time >= lines.at && time < lines.at + lines.frames) {
    drawSpeedLines(context, { ...lines, colour: flash ? palette.black : lines.colour, seed: Math.floor(frame / 2) + 3, centre: lines.focus && camera.project(lines.focus) });
  }
  if (!flash && shot.rain !== 0) drawRain(context, frame, shot.rain ?? 130, shot.slant ?? 0.2);
  return finish(shot, camera, time, frame, flash);
}

const shade = (colour) => `#${[1, 3, 5].map((at) => Math.round(parseInt(colour.slice(at, at + 2), 16) * 0.42).toString(16).padStart(2, "0")).join("")}`;

const soften = (colour) => `rgb(${[1, 3, 5].map((at) => Math.round(255 - (255 - parseInt(colour.slice(at, at + 2), 16)) * 0.42)).join(",")})`;

function lighten(target, camera, figure, paint, mood, lights) {
  const { context, surface } = lit;
  context.setTransform(1, 0, 0, 1, 0, 0); context.globalAlpha = 1; context.globalCompositeOperation = "source-over"; context.clearRect(0, 0, STAGE.width, STAGE.height);
  paint(context, camera)(figure);
  layer.context.setTransform(1, 0, 0, 1, 0, 0); layer.context.globalCompositeOperation = "source-over"; layer.context.globalAlpha = 1; layer.context.clearRect(0, 0, STAGE.width, STAGE.height);
  layer.context.fillStyle = soften(mood); layer.context.fillRect(0, 0, STAGE.width, STAGE.height);
  layer.context.globalCompositeOperation = "lighter";
  for (const { at, reach, colour, power } of lights) {
    if (camera.depth(at) < 0.3) continue;
    const [x, y, size] = camera.project(at), glow = layer.context.createRadialGradient(x, y, 0, x, y, size * reach);
    glow.addColorStop(0, `rgba(${colour},${power})`); glow.addColorStop(0.5, `rgba(${colour},${power * 0.45})`); glow.addColorStop(1, `rgba(${colour},0)`);
    layer.context.fillStyle = glow; layer.context.fillRect(0, 0, STAGE.width, STAGE.height);
  }
  layer.context.globalCompositeOperation = "destination-in"; layer.context.drawImage(surface, 0, 0); layer.context.globalCompositeOperation = "source-over";
  context.globalCompositeOperation = "multiply"; context.drawImage(layer.surface, 0, 0); context.globalCompositeOperation = "source-over";
  target.drawImage(surface, 0, 0);
}

function shadow(context, camera, bones) {
  const [x, , z] = bones.pelvis, wide = 0.42 / (1 + Math.max(0, bones.pelvis[1] - 0.95));
  context.save(); floorPath(context, camera); context.clip();
  context.fillStyle = "rgba(12,12,44,0.42)";
  context.fill(trace(Array.from({ length: 18 }, (_, step) => camera.project([x + Math.cos(step / 18 * 6.283) * wide, 0.01, z + Math.sin(step / 18 * 6.283) * wide * 0.5]).slice(0, 2))));
  context.restore();
}

function trails({ name, track, drawn }, camera, palette, time) {
  const window = 3.6, from = Math.max(track[0].at, time - window), items = [];
  if (drawn - from < 0.75) return items;
  const struck = (at) => track.some((key, index) => index > 0 && ["whip", "snap"].includes(key.ease) && key.arc !== false && at >= track[index - 1].at && at <= key.at);
  const sample = Array.from({ length: 21 }, (_, step) => { const at = mix(from, drawn, step / 20); return { at, bones: bonesAt(name, track, at), fresh: step / 20 }; }).filter(({ at }) => struck(at));
  const add = (path, colours, least) => {
    if (path.length < 6) return;
    const swept = path.slice(1).reduce((total, point, index) => total + distance(point.tip, path[index].tip), 0);
    if (swept > least) items.push({ depth: name === "isaura" ? 80 : camera.depth(path.at(-1).tip) + 0.2, draw: (target) => drawSlash(target, camera, path, colours, Math.floor(time / 2)) });
  };
  if (name === "ren") add(sample.map(({ bones, fresh }) => ({ tip: along(bones.rightHand, bones.bladeDirection, 1.05), hilt: along(bones.rightHand, bones.bladeDirection, 0.35), fresh: fresh ** 0.7 })), palette.effects.slash, 1.2);
  else for (const side of ["right", "left"]) add(sample.filter(({ bones }) => side === "left" || bones.pose.thrown < 0.5).map(({ bones, fresh }) => { const { hand, aim } = fanFrame(bones, side); return { tip: along(hand, aim, 0.42), hilt: along(hand, aim, 0.16), fresh: fresh ** 0.7 }; }), palette.effects.fanSlash, 1.0);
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
