import { DataTexture, Texture } from "three";
import { hex } from "../../clearing/field/air";
import { toon } from "./toon";

const blank: Texture = new DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
blank.needsUpdate = true;

const HAIR = `
float one(float x) { return fract(sin(x * 91.7 + 4.1) * 437.5); }
float soft1(float x) { float i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(one(i), one(i + 1.0), f); }
vec3 decorate(vec3 base, float kind, out float drawn) {
    drawn = 0.0;
    float id = floor(vArt.x), a = fract(vArt.x), c = a * 2.0 - 1.0, h = vArt.y, fine = max(fwidth(a), 0.001);
    if (id > 899.0) c *= 0.4;
    bool woven = h > 1.9;
    vec3 col = base;
    float seed = one(id), near = clamp(1.0 - fine * 14.0, 0.0, 1.0);
    float grain = soft1(a * 26.0 + id * 17.0) * 0.6 + soft1(a * 61.0 + id * 31.0) * 0.4;
    col *= mix(1.0, 0.93 + 0.14 * grain, near);
    float line = 0.0;
    for (int i = 0; i < 3; i++) { float k = 0.20 + 0.27 * float(i) + 0.13 * (one(id * 3.0 + float(i)) - 0.5) + 0.02 * sin(h * 22.0 + id); line = max(line, smoothstep(0.010 + fine, 0.0, abs(a - k)) * (0.5 + 0.5 * one(id + float(i) * 7.0))); }
    col = mix(col, base * vec3(0.55, 0.48, 0.66), 0.50 * line * near);
    float flank = smoothstep(0.62, 0.98, -c + 0.10 * sin(h * 30.0 + id * 2.0));
    col = mix(col, base * vec3(0.66, 0.59, 0.80), 0.70 * flank);
    if (woven) {
        float v = h - 2.0;
        col = mix(col, base * vec3(0.60, 0.53, 0.74), smoothstep(0.30, 0.02, v) * 0.75 + smoothstep(0.78, 1.0, v) * 0.5);
        col = mix(col, min(vec3(1.0), base * 1.32 + 0.09), 0.75 * smoothstep(0.17, 0.10, abs(v - 0.52)) * smoothstep(0.80, 0.55, abs(c)));
        return col;
    }
    float slide = clamp(normalize(cameraPosition - vWorld).y, -0.4, 0.6) * 0.012;
    float tooth = (soft1(a * 7.0 + id * 5.0) - 0.5) * 0.010 + (soft1(a * 24.0 + id * 3.0) - 0.5) * 0.005;
    float ring = 1.601 + 0.005 * sin(id * 2.3) + slide, tall = 0.0105 * sqrt(max(0.0, 1.0 - c * c));
    float gleam = smoothstep(0.0016, -0.0016, abs(h - ring + tooth) - tall) * smoothstep(0.96, 0.82, abs(c));
    float under = smoothstep(0.0012, -0.0012, abs(h - ring + 0.021 + tooth * 1.6) - 0.0030 * (1.0 - c * c)) * step(0.4, seed);
    float low = smoothstep(0.003, -0.003, abs(h - 1.335 - 0.04 * seed + tooth * 2.0) - 0.014 * sqrt(max(0.0, 1.0 - c * c))) * step(0.35, one(id + 9.0));
    float lower = smoothstep(0.003, -0.003, abs(h - 1.150 - 0.05 * seed + tooth * 2.0) - 0.012 * sqrt(max(0.0, 1.0 - c * c))) * step(0.5, one(id + 19.0));
    vec3 light = min(vec3(1.0), base * 1.25 + vec3(0.17, 0.15, 0.18));
    col = mix(col, light, clamp(gleam * 0.88 + under * 0.55 + low * 0.40 + lower * 0.34, 0.0, 1.0) * step(0.22, vPaint.a * 4.0 - 3.0 + 0.0));
    return col;
}
vec3 finish(vec3 c, vec3 base, float kind, float lit, vec3 n, vec3 v) {
    float rim = smoothstep(0.62, 0.86, 1.0 - max(dot(n, v), 0.0)) * smoothstep(-0.1, 0.6, dot(n, uKey));
    return c + base * vec3(0.55, 0.38, 0.30) * rim;
}`;

const CLOTH = `
float grainOf(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); vec4 k = fract(sin(vec4(dot(i, vec2(127.1, 311.7)), dot(i + vec2(1.0, 0.0), vec2(127.1, 311.7)), dot(i + vec2(0.0, 1.0), vec2(127.1, 311.7)), dot(i + 1.0, vec2(127.1, 311.7)))) * 43758.5); return mix(mix(k.x, k.y, f.x), mix(k.z, k.w, f.x), f.y); }
float leaflet(vec2 p, vec2 from, float turn, float size) {
    p -= from; float c = cos(turn), s = sin(turn); p = vec2(c * p.x + s * p.y, -s * p.x + c * p.y) / size;
    float wide = 0.23 * sin(3.14159 * clamp(p.x, 0.0, 1.0)) * (1.15 - 0.4 * p.x);
    return p.x < 0.0 || p.x > 1.0 ? 1.0 : (abs(p.y) - wide) * size;
}
float sprig(vec2 p, float size) {
    p /= size; float d = 1.0;
    float stem = abs(p.x - 0.16 * p.y * p.y) - 0.012; if (p.y > 0.0 && p.y < 0.98) d = stem;
    for (int i = 0; i < 3; i++) { float y = 0.18 + 0.25 * float(i); vec2 at = vec2(0.16 * y * y, y); d = min(d, leaflet(p, at, 0.62 + 0.10 * float(i), 0.40 - 0.05 * float(i))); d = min(d, leaflet(p, at + vec2(0.0, 0.09), 2.50 - 0.06 * float(i), 0.38 - 0.05 * float(i))); }
    return min(d, leaflet(p, vec2(0.15, 0.94), 1.35, 0.36)) * size;
}
vec3 decorate(vec3 base, float kind, out float drawn) {
    drawn = 0.0; vec3 col = base;
    float x = vArt.x, y = vArt.y;
    if (x < -0.5) return col;
    if (x > 5.0 && x < 15.0) {
        vec2 p = vec2((x - 10.0), y); float w = max(fwidth(p.x), 0.001);
        float d = sprig(vec2(p.x * 0.42 + 0.03, (0.93 - p.y) * 0.95 - 0.05), 0.42);
        col = mix(col, ${hex("#7fbf94")}, 0.80 * smoothstep(w * 0.5, -w * 0.5, d));
        float fold = smoothstep(0.045, 0.0, abs(p.x - 0.42 + 0.25 * p.y)) * smoothstep(0.75, 0.05, y) + 0.7 * smoothstep(0.035, 0.0, abs(p.x + 0.50 - 0.15 * p.y)) * smoothstep(0.55, 0.05, y);
        col *= mix(vec3(1.0), vec3(0.80, 0.78, 0.90), min(1.0, fold));
        float seam = abs(abs(p.x) - 0.80); col = mix(col, ${hex("#e2c67a")}, 0.8 * smoothstep(0.010 + w, 0.004, seam) * smoothstep(0.02, 0.10, y) * smoothstep(0.86, 0.80, y));
    } else if (x < 25.0) {
        vec2 p = vec2(x - 20.0, y); float w = max(fwidth(p.x), 0.001);
        float d = min(sprig(vec2((p.x - 0.42) * 0.55, (p.y - 0.60) * 0.55), 0.17), sprig(vec2((p.x + 0.45) * 0.55, (p.y - 0.62) * 0.55), 0.16));
        col = mix(col, ${hex("#7fbf94")}, 0.80 * smoothstep(w * 0.4, -w * 0.4, d));
        float crease = smoothstep(0.55, 0.9, grainOf(vec2(p.x * 3.0 + 4.0, p.y * 9.0))) * smoothstep(0.30, 0.42, y) * smoothstep(0.72, 0.55, y);
        col *= mix(vec3(1.0), vec3(0.82, 0.80, 0.91), crease);
    } else if (x < 35.0) {
        vec2 p = vec2(x - 30.0, y);
        float folds = smoothstep(0.70, 0.98, sin(p.x * 11.0 + sin(p.y * 5.0) * 1.2)) * 0.55 + smoothstep(0.62, 0.86, grainOf(vec2(p.x * 7.0, p.y * 2.0 + 3.0))) * 0.35;
        col *= mix(vec3(1.0), vec3(0.66, 0.76, 0.80), folds);
        col = mix(col, min(vec3(1.0), base * 1.35 + 0.03), 0.35 * smoothstep(0.80, 0.99, sin(p.x * 11.0 + 2.2 + sin(p.y * 5.0) * 1.2)));
    } else if (x < 45.0) {
        vec2 p = vec2(x - 40.0, y);
        float pull = smoothstep(0.60, 0.88, grainOf(vec2(p.x * 13.0, p.y * 11.0))) * smoothstep(1.16, 1.09, y);
        col *= mix(vec3(1.0), vec3(0.84, 0.82, 0.93), pull);
        vec2 q = vec2(abs(p.x) * 0.187 - 0.012, y - 1.125); float w = max(fwidth(q.x), 0.0001), d = sprig(vec2(q.x * 0.9, q.y), 0.075);
        col = mix(col, ${hex("#cfe3d6")}, 0.7 * smoothstep(w, -w, d));
    } else if (x < 65.0) {
        float fold = smoothstep(0.66, 0.90, grainOf(vec2(vN.x * 5.0 + 3.0, y * 46.0))) * smoothstep(0.24, 0.12, y);
        col *= mix(vec3(1.0), vec3(0.82, 0.80, 0.91), fold);
    }
    return col;
}
vec3 finish(vec3 c, vec3 base, float kind, float lit, vec3 n, vec3 v) {
    float metal = step(1.5, kind) * step(kind, 2.5), up = dot(reflect(-v, n), vec3(0.25, 0.93, 0.25));
    c = mix(c, base * mix(vec3(0.46, 0.32, 0.30), vec3(1.42, 1.32, 1.05), smoothstep(-0.25, 0.75, up)), metal * 0.62);
    c += metal * vec3(1.0, 0.90, 0.66) * 0.75 * smoothstep(0.955, 0.985, dot(n, normalize(v + uKey)));
    float rim = smoothstep(0.66, 0.88, 1.0 - max(dot(n, v), 0.0)) * smoothstep(0.0, 0.6, dot(n, uKey)), flesh = step(kind, 0.5);
    float round_ = dot(n, uKey) * 0.5 + 0.5, edge = 4.0 * lit * (1.0 - lit);
    c *= mix(vec3(1.0), mix(vec3(0.93, 0.86, 0.86), vec3(1.03, 1.02, 1.00), smoothstep(0.30, 0.90, round_)) * mix(vec3(1.0), vec3(1.03, 0.94, 0.91), edge), flesh);
    c += flesh * vec3(0.060, 0.046, 0.038) * smoothstep(0.93, 0.985, dot(n, normalize(v + uKey))) * lit;
    return c + base * vec3(0.40, 0.26, 0.16) * rim * (1.0 - flesh * 0.6);
}`;

export const hairPaint = toon(HAIR, blank);
export const clothPaint = toon(CLOTH, blank);
