import { ShaderMaterial, Texture, Vector2, WebGLRenderTarget } from "three";
import { depth } from "./atmosphere";

export const lens = { uBlur: { value: 0 }, uFocus: { value: 2 }, uRange: { value: new Vector2(0.1, 480) } };

export const focus = new ShaderMaterial({
  uniforms: { tDiffuse: { value: new WebGLRenderTarget(4, 4).texture as Texture }, tDepth: { value: depth }, ...lens },
  vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
  fragmentShader: `
uniform sampler2D tDiffuse;
uniform sampler2D tDepth;
uniform float uBlur;
uniform float uFocus;
uniform vec2 uRange;
varying vec2 vUv;
float metres(vec2 at) { float d = texture2D(tDepth, at).r; return uRange.x * uRange.y / (uRange.x + d * (uRange.y - uRange.x)); }
float spread(float z) { return uBlur * clamp((abs(1.0 / uFocus - 1.0 / z) - 0.16) * 2.4, 0.0, 1.0); }
void main() {
    vec4 own = texture2D(tDiffuse, vUv);
    float z = metres(vUv), wide = spread(z);
    if (wide < 0.4) { gl_FragColor = own; return; }
    vec2 size = vec2(textureSize(tDiffuse, 0));
    vec3 sum = own.rgb; float total = 1.0;
    float spin = 6.2832 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
    for (float i = 1.0; i < 56.0; i += 1.0) {
        float r = sqrt(i / 56.0) * wide, a = i * 2.39996 + spin * 0.15;
        vec2 at = vUv + vec2(cos(a), sin(a)) * r / size;
        float there = spread(metres(at)), w = smoothstep(r - 1.5, r + 0.5, there + 0.5);
        vec3 c = texture2D(tDiffuse, at).rgb;
        w *= 1.0 + 1.6 * smoothstep(0.55, 1.1, max(c.r, max(c.g, c.b)));
        sum += c * w; total += w;
    }
    gl_FragColor = vec4(sum / total, 1.0);
}`,
  depthTest: false, depthWrite: false,
});
