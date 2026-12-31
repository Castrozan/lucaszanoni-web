import { add, cross, dot, radians, scale, subtract, unit } from "./math.mjs";

export const STAGE = { width: 2400, height: 1440 };

export function makeCamera({ eye, target, lens = 40 }) {
  const forward = unit(subtract(target, eye));
  const right = unit(cross(forward, [0, 1, 0]));
  const up = cross(right, forward);
  const focal = 540 / Math.tan(radians(lens) / 2);
  const level = unit([forward[0], 0, forward[2]]);
  const pitch = Math.asin(forward[1]);
  const camera = {
    eye, forward, right, up, focal, pitch,
    yaw: Math.atan2(level[0], -level[2]),
    horizon: STAGE.height / 2 + Math.tan(pitch) * focal,
  };
  camera.project = (point) => {
    const offset = subtract(camera.mirrored ? [point[0], -point[1], point[2]] : point, eye);
    const depth = Math.max(0.12, dot(offset, forward));
    const size = focal / depth;
    return [STAGE.width / 2 + dot(offset, right) * size, STAGE.height / 2 - dot(offset, up) * size, size, depth];
  };
  camera.depth = (point) => dot(subtract(point, eye), forward);
  camera.sky = (yaw, elevation) => {
    const turn = Math.atan2(Math.sin(yaw - camera.yaw), Math.cos(yaw - camera.yaw));
    const direction = [Math.sin(yaw) * Math.cos(elevation), Math.sin(elevation), -Math.cos(yaw) * Math.cos(elevation)];
    const depth = dot(direction, forward);
    if (Math.abs(turn) > 1.45 || depth < 0.12) return null;
    return [STAGE.width / 2 + dot(direction, right) / depth * focal, STAGE.height / 2 - dot(direction, up) / depth * focal];
  };
  return camera;
}

export const mirror = (camera) => {
  const reflected = { ...camera, mirrored: true };
  reflected.project = (point) => camera.project([point[0], -point[1], point[2]]);
  return reflected;
};

export const between = (a, b) => scale(add(a, b), 0.5);
