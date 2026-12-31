export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const subtract = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const scale = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
export const along = (a, direction, k) => [a[0] + direction[0] * k, a[1] + direction[1] * k, a[2] + direction[2] * k];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const length = (a) => Math.hypot(a[0], a[1], a[2]);
export const unit = (a) => scale(a, 1 / (length(a) || 1));
export const distance = (a, b) => length(subtract(a, b));
export const mix = (a, b, u) => Array.isArray(a) ? a.map((value, index) => mix(value, b[index], u)) : a + (b - a) * u;
export const clamp = (value, low = 0, high = 1) => Math.min(high, Math.max(low, value));
export const radians = (degrees) => degrees * Math.PI / 180;
export const ramp = (from, to, value) => clamp((value - from) / (to - from));

export function rotateAbout(vector, axis, angle) {
  const c = Math.cos(angle), s = Math.sin(angle);
  return add(add(scale(vector, c), scale(cross(axis, vector), s)), scale(axis, dot(axis, vector) * (1 - c)));
}

export function seeded(seed) {
  let state = Math.imul((seed * 7919) | 0, 2654435761) ^ 0x9e3779b9;
  return (low = 0, high = 1) => {
    state = (state + 0x6d2b79f5) | 0;
    let word = Math.imul(state ^ (state >>> 15), 1 | state);
    word = (word + Math.imul(word ^ (word >>> 7), 61 | word)) ^ word;
    return low + (high - low) * (((word ^ (word >>> 14)) >>> 0) / 4294967296);
  };
}

export const EASES = {
  linear: (u) => u,
  in: (u) => u * u * u,
  out: (u) => 1 - (1 - u) ** 3,
  both: (u) => u * u * (3 - 2 * u),
  snap: (u) => { const v = clamp(u * 2.2); return 1 - (1 - v) ** 4 + Math.sin(v * Math.PI) * 0.06; },
  whip: (u) => u ** 5,
  hold: (u) => (u >= 1 ? 1 : 0),
};

export function hull(points) {
  const sorted = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const turn = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (list) => {
    const chain = [];
    for (const point of list) {
      while (chain.length > 1 && turn(chain.at(-2), chain.at(-1), point) <= 0) chain.pop();
      chain.push(point);
    }
    chain.pop();
    return chain;
  };
  return [...half(sorted), ...half(sorted.reverse())];
}

export function bendJoint(root, target, upper, lower, hint) {
  const offset = subtract(target, root);
  const reach = clamp(length(offset), Math.abs(upper - lower) + 0.01, (upper + lower) * 0.998);
  const direction = unit(offset);
  const forward = (upper * upper - lower * lower + reach * reach) / (2 * reach);
  const side = Math.sqrt(Math.max(0, upper * upper - forward * forward));
  const bend = unit(subtract(hint, scale(direction, dot(hint, direction))));
  return { joint: along(along(root, direction, forward), bend, side), end: along(root, direction, reach) };
}
