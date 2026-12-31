import { DirectionalLight, Group, InstancedMesh, Material, Mesh, NoBlending, Object3D, PerspectiveCamera, PointLight, Scene, ShaderChunk, ShaderMaterial, Texture, TextureLoader, UniformsLib, UniformsUtils, WebGLRenderer } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

type ClayRenderer = WebGLRenderer & { camera: PerspectiveCamera; pixelRatio: number; bloom: Record<string, unknown> };

const files = import.meta.glob<string>("./assets/**/*.{glb,webp}", { query: "?url", import: "default", eager: true });

function fileAt(path: string): string {
  const found = files["./" + path.replace(/\.png$/, ".webp")];
  if (!found) throw new Error("file missing: " + path);
  return found;
}

let seed = 20261228;
Math.random = () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const models = new Map<string, Object3D>();
for (const path of ["assets/models/rocks.glb", "assets/models/scree.glb"]) {
  models.set(path, (await new GLTFLoader().loadAsync(fileAt(path))).scene);
}

ShaderChunk.packing = `#ifndef PACKED_ONCE\n#define PACKED_ONCE\n${ShaderChunk.packing}\n#endif`;
ShaderChunk.shadowmap_pars_fragment = `#include <packing>\n${ShaderChunk.shadowmap_pars_fragment}`;
ShaderChunk.shadowmap_vertex = ShaderChunk.shadowmap_vertex
  .replaceAll("inverseTransformDirection( transformedNormal, viewMatrix )", "normalize( ( vec4( transformedNormal, 0.0 ) * viewMatrix ).xyz )")
  .replaceAll("worldPosition +", "( inverse( viewMatrix ) * mvPosition ) +");

function lit(material: Material | undefined, copies = false): void {
  if (!(material instanceof ShaderMaterial)) return;
  material.fragmentShader = material.fragmentShader.replace(/\bcast\b/g, "sunCast");
  if (copies) material.vertexShader = material.vertexShader.replace(/\bmodelMatrix\b(?! \* instanceMatrix)/g, "(modelMatrix * instanceMatrix)");
  if (!material.lights || material.uniforms.directionalLights) return;
  material.uniforms = Object.assign(UniformsUtils.clone(UniformsLib.lights), material.uniforms);
}
function shade(light: DirectionalLight): void {
  const { shadow } = light, camera = shadow.camera;
  camera.left = camera.bottom = -shadows.reach;
  camera.right = camera.top = shadows.reach;
  camera.near = -90;
  camera.far = 140;
  shadow.mapSize.set(shadows.size, shadows.size);
  shadow.mapSize.set = () => shadow.mapSize;
  camera.updateProjectionMatrix();
}
const WHITE = "gl_FragColor = vec4(1.0);";
const DEPTH = "gl_FragColor = packDepthToRGBA(gl_FragCoord.z);";

function shadowOf(mesh: Mesh): ShaderMaterial | undefined {
  const own = mesh.material;
  if (!mesh.castShadow || !(own instanceof ShaderMaterial)) return undefined;
  const [before, after] = own.fragmentShader.split(WHITE);
  const body = after === undefined ? `void main() { ${DEPTH} }` : `${before}${DEPTH} } }`;
  return new ShaderMaterial({
    uniforms: own.uniforms,
    defines: own.defines,
    side: own.side,
    vertexColors: own.vertexColors,
    blending: NoBlending,
    vertexShader: own.vertexShader.replace("#include <shadowmap_vertex>", "").replace(/\bv\w+ = lamplight\(.*\);/, "").replace(/vec3 lamplight\([\s\S]*?\n}/, ""),
    fragmentShader: "#include <packing>\n" + body.replace(/#include <(lights_pars_begin|shadowmap_pars_fragment|shadowmask_pars_fragment)>/g, ""),
  });
}

export const shadows = { reach: 42, size: 4096 };
class Stage extends Scene {
  add(...objects: Object3D[]): this {
    for (const object of objects) object.traverse((o) => {
      if (o instanceof Mesh) { for (const m of [o.material].flat()) lit(m, o instanceof InstancedMesh); o.customDepthMaterial ??= shadowOf(o); }
      if (o instanceof DirectionalLight) queueMicrotask(() => shade(o));
    });
    return super.add(...objects);
  }
}
export const scene = new Stage();
scene.add(new PointLight(0x000000, 0, 1));
export const renderer = new WebGLRenderer({
  antialias: true,
  preserveDrawingBuffer: true,
  reversedDepthBuffer: true,
}) as ClayRenderer;
if (!renderer.capabilities.reversedDepthBuffer) throw new Error("this browser has no reversed depth buffer");
renderer.pixelRatio = 1;
renderer.bloom = {};

export type KeyboardCode = string;
export const input = {
  keyboard: { justPressed: (_key: string) => false, isDown: (_key: string) => false },
  pointer: { isDown: (_button: number) => false, movementX: 0, movementY: 0, wheelDeltaY: 0 },
};
export const task = { wait: async (): Promise<void> => {} };
export const audio = { muted: true, playOneShot: () => {} };

const pending: Promise<unknown>[] = [];
export const texturesReady = () => Promise.all(pending);
export const assets = {
  gltf(path: string): { scene: Object3D } {
    const found = models.get(path);
    if (!found) throw new Error("model not loaded: " + path);
    return { scene: found as Group };
  },
  texture(path: string): Texture {
    const loader = new TextureLoader();
    let texture!: Texture;
    pending.push(new Promise((resolve, reject) => { texture = loader.load(fileAt(path), resolve, undefined, () => reject(new Error("texture missing: " + path))); }));
    return texture;
  },
};
