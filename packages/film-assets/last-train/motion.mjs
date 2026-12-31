import { EASES, add, along, clamp, distance, dot, mix, scale, subtract, unit } from "./math.mjs";
import { HERON_POSE, heronSkeleton } from "./heron.mjs";
import { POSES } from "./poses.mjs";

const BASE = { ...HERON_POSE, neck: 0.1, drawn: 1, brow: 0, mouth: 0, shout: 0, fan: 1, thrown: 0, flare: 0.3, green: 0, tremble: 0 };
const back = (bones, up, side, deep) => along(along(along(bones.neck, bones.spine, up), bones.shoulderSide, side), bones.facing, -deep);
const shared = (bones) => ({ hair: along(bones.head, bones.headForward, -0.08) });
const tails = (bones, wide) => Object.fromEntries([["tailA", -1], ["tailB", 0], ["tailC", 1]].map(([name, sign]) => [name, along(along(bones.waist, bones.side, sign * wide), bones.facing, sign ? -0.05 : -0.1)]));
const capes = (bones) => Object.fromEntries([["capeA", -1], ["capeB", 0], ["capeC", 1]].map(([name, sign]) => [name, back(bones, -0.02, sign * 0.15, sign ? 0.06 : 0.1)]));
const HAIR = { links: 2, reach: 0.1, gravity: 9, drag: 0.8, wind: 0.5 };
const three = (name, spec, spread) => Object.fromEntries(["A", "B", "C"].map((letter, index) => [name + letter, { ...spec, fan: (index - 1) * spread }]));
const CAST = {
  ren: { base: { ...BASE, look: 34 }, build: heronSkeleton, anchors: (bones) => ({ ...shared(bones), ...tails(bones, 0.13) }), chains: { hair: HAIR, ...three("tail", { links: 5, reach: 0.125, gravity: 6.5, drag: 0.86, wind: 0.5 }, 0.055) } },
  isaura: { base: { ...BASE, look: -30 }, build: heronSkeleton, anchors: (bones) => ({ ...shared(bones), ...tails(bones, 0.12), ...capes(bones) }), chains: { hair: HAIR, ...three("tail", { links: 3, reach: 0.12, gravity: 7, drag: 0.84, wind: 0.6 }, 0.05), ...three("cape", { links: 5, reach: 0.125, gravity: 6.5, drag: 0.87, wind: 0.45 }, 0.09) } },
};
const CARRIED = ["root", "yaw", "phase", "fan", "thrown", "flare", "green"];

export function buildTrack(name, keys) {
  const base = { ...CAST[name].base, run: 0, phase: 0, spin: 0 };
  let previous = base;
  return keys.map((key) => {
    const { at, pose, ease = "both", on = 2, ...overrides } = key;
    if (pose && !POSES[name][pose]) throw new Error(`${name} has no pose named ${pose}`);
    if (!EASES[ease]) throw new Error(`no ease named ${ease}`);
    const kept = pose ? Object.fromEntries(CARRIED.filter((field) => field in previous).map((field) => [field, previous[field]])) : previous;
    previous = { ...base, ...kept, ...(pose ? POSES[name][pose] : {}), ...overrides };
    return { at, ease, on, pose: previous };
  });
}

function stride(pose, tall) {
  if (!pose.run) return pose;
  const reach = pose.run * tall;
  const step = (phase) => {
    const turn = ((phase % 1) + 1) % 1;
    if (turn < 0.38) return [mix(0.52, -0.55, turn / 0.38) * reach, 0];
    const u = (turn - 0.38) / 0.62;
    return [mix(-0.55, 0.52, EASES.both(u)) * reach, Math.sin(u * Math.PI) ** 0.8 * 0.42 * reach];
  };
  const [rightForward, rightLift] = step(pose.phase), [leftForward, leftLift] = step(pose.phase + 0.5);
  const bounce = Math.abs(Math.sin((pose.phase - 0.19) * Math.PI * 2)) * 0.09 * reach;
  return { ...pose, hip: [pose.hip[0], pose.hip[1] + bounce, pose.hip[2]], rf: [rightForward, rightLift, pose.rf[2]], lf: [leftForward, leftLift, pose.lf[2]] };
}

export function poseAt(name, track, time) {
  const index = Math.max(0, track.findLastIndex((key) => key.at <= time));
  const from = track[index], to = track[index + 1];
  let pose = from.pose;
  if (to) {
    const u = clamp((time - from.at) / (to.at - from.at));
    const eased = EASES[to.ease](u);
    pose = Object.fromEntries(Object.keys(from.pose).map((field) => {
      const start = from.pose[field], end = to.pose[field] ?? start;
      if (field === "drawn") return [field, u >= 0.5 ? end : start];
      return [field, mix(start, end, field === "phase" ? u : eased)];
    }));
  }
  if (pose.tremble) pose = { ...pose, lean: pose.lean + Math.sin(time * 2.6) * 1.1 * pose.tremble, hip: [pose.hip[0] + Math.sin(time * 3.1) * 0.008 * pose.tremble, pose.hip[1] + Math.sin(time * 2.1 + 1) * 0.006 * pose.tremble, pose.hip[2]] };
  return stride(pose, 1);
}

export function drawnTime(track, time) {
  const index = Math.max(0, track.findLastIndex((key) => key.at <= time));
  const from = track[index], on = track[index + 1]?.on ?? 2;
  return from.at + Math.floor((time - from.at) / on) * on;
}

export const bonesAt = (name, track, time) => CAST[name].build(poseAt(name, track, time));

export function simulateCloth(name, track, frames, wind) {
  const { chains, anchors } = CAST[name];
  const state = {}, record = [];
  const started = anchors(bonesAt(name, track, 0));
  for (const [chain, spec] of Object.entries(chains)) {
    const direction = unit(add(scale(wind, 0.12), [0, -0.25 * spec.gravity, 0]));
    state[chain] = Array.from({ length: spec.links + 1 }, (_, link) => {
      const at = along(started[chain], direction, link * spec.reach);
      return { at, before: at };
    });
  }
  const substeps = 4, warmup = 40;
  for (let frame = -warmup; frame <= frames; frame++) {
    for (let substep = 0; substep < substeps; substep++) {
      const time = Math.max(0, frame - 1 + (substep + 1) / substeps);
      const body = bonesAt(name, track, time), held = anchors(body);
      const clock = (frame * substeps + substep) / substeps;
      for (const [chain, spec] of Object.entries(chains)) {
        const nodes = state[chain], tick = 1 / 24 / substeps;
        nodes[0].at = [...held[chain]];
        for (let link = 1; link < nodes.length; link++) {
          const node = nodes[link];
          const velocity = scale(subtract(node.at, node.before), spec.drag ** (1 / substeps));
          const gust = 1 + 0.45 * Math.sin(clock * 0.31 - link * 0.75) + 0.2 * Math.sin(clock * 0.83 + link);
          const flutter = [0, Math.sin(clock * 0.62 - link * 0.95) * 3.6 * spec.wind, Math.cos(clock * 0.47 - link * 0.8) * 2.6 * spec.wind];
          const force = add(add(scale(along(wind, body.facing, -0.9 * Math.max(0, dot(wind, body.facing))), spec.wind * gust), [0, -spec.gravity, 0]), flutter);
          node.before = node.at;
          node.at = add(add(node.at, velocity), scale(force, tick * tick * 4.5));
          if (chain !== "hair") {
            const off = subtract(node.at, body.pelvis), face = dot(off, body.spine) > 0 ? body.facing : body.forward, ahead = dot(off, face), limit = -0.07 - link * 0.012;
            if (ahead > limit) node.at = along(node.at, face, limit - ahead);
            const beside = subtract(node.at, nodes[0].at), sideways = beside[0] * body.side[0] + beside[1] * body.side[1] + beside[2] * body.side[2];
            node.at = along(node.at, body.side, (spec.fan * link - sideways) * 0.3);
          }
          if (chain !== "hair") node.at[1] = Math.min(node.at[1], nodes[0].at[1] + 0.02 - link * 0.015);
          if (node.at[1] < 0.03) node.at[1] = 0.03;
        }
        for (let pass = 0; pass < 14; pass++) for (let link = 1; link < nodes.length; link++) {
          const lead = nodes[link - 1], node = nodes[link];
          const gap = distance(lead.at, node.at) || 1e-6;
          const pull = scale(subtract(node.at, lead.at), (gap - spec.reach) / gap);
          if (link === 1) node.at = subtract(node.at, pull);
          else { lead.at = add(lead.at, scale(pull, 0.5)); node.at = subtract(node.at, scale(pull, 0.5)); }
        }
      }
    }
    if (frame >= 0) record.push(Object.fromEntries(Object.entries(state).map(([chain, nodes]) => [chain, nodes.map((node) => [...node.at])])));
  }
  return record;
}
