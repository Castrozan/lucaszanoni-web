import { EASES, add, along, clamp, distance, mix, scale, subtract, unit } from "./math.mjs";
import { BELL_CHAINS, BELL_POSE, bellAnchors, bellSkeleton } from "./bell.mjs";
import { HERON_CHAINS, HERON_POSE, heronAnchors, heronSkeleton } from "./heron.mjs";
import { POSES } from "./poses.mjs";

const CAST = {
  heron: { base: HERON_POSE, build: heronSkeleton, anchors: heronAnchors, chains: HERON_CHAINS },
  bell: { base: BELL_POSE, build: bellSkeleton, anchors: bellAnchors, chains: BELL_CHAINS },
};
const CARRIED = ["root", "yaw", "drawn", "phase", "crack", "hat"];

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
  return stride(pose, name === "bell" ? 1.35 : 1);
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
      const held = anchors(bonesAt(name, track, time));
      const clock = (frame * substeps + substep) / substeps;
      for (const [chain, spec] of Object.entries(chains)) {
        const nodes = state[chain], tick = 1 / 24 / substeps;
        nodes[0].at = [...held[chain]];
        for (let link = 1; link < nodes.length; link++) {
          const node = nodes[link];
          const velocity = scale(subtract(node.at, node.before), spec.drag ** (1 / substeps));
          const gust = 1 + 0.45 * Math.sin(clock * 0.31 - link * 0.75) + 0.2 * Math.sin(clock * 0.83 + link);
          const flutter = [0, Math.sin(clock * 0.62 - link * 0.95) * 3.6 * spec.wind, Math.cos(clock * 0.47 - link * 0.8) * 2.6 * spec.wind];
          const force = add(add(scale(wind, spec.wind * gust), [0, -spec.gravity, 0]), flutter);
          node.before = node.at;
          node.at = add(add(node.at, velocity), scale(force, tick * tick * 4.5));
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
