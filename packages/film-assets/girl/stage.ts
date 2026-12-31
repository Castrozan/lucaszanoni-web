import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import type { Stage } from "../kit/room";
import { small } from "../kit/room";
import { light } from "../pilot/src/world/light";
import { acting, Doll, Pose } from "./doll";
import { blend } from "./model/pose";

const { lerp, smoothstep } = THREE.MathUtils;

function between(a: Pose, b: Pose, k: number): Pose {
  const mixed = (from: unknown, to: unknown): unknown => {
    if (typeof from === "number") return lerp(from, to as number, k);
    if (from instanceof THREE.Vector3) return from.clone().lerp(to as THREE.Vector3, k);
    if (from instanceof THREE.Quaternion) return from.clone().slerp(to as THREE.Quaternion, k);
    if (Array.isArray(from)) return from.map((one, i) => mixed(one, (to as unknown[])[i]));
    return Object.fromEntries(Object.entries(from as object).map(([name, one]) => [name, name === "hand" ? blend(one, (to as Pose["left"]).hand, k) : mixed(one, (to as Record<string, unknown>)[name])]));
  };
  return mixed(a, b) as Pose;
}

const sway = (time: number, centre: number, reach: number): number => centre + reach * Math.sin(time * 1.4);

const ACTS: Record<string, (time: number) => Pose> = {
  "Peace sign": (time) => acting(sway(time, 5.4, 0.25)),
  "Wink": (time) => { const pose = acting(sway(time, 5.4, 0.1)); return { ...pose, mood: { ...pose.mood, closed: 0, wink: 1, mouth: 0.3, smile: 1 } }; },
  "At rest": (time) => { const pose = acting(sway(time, 0.2, 0.15)); return { ...pose, mood: { ...pose.mood, closed: time % 4 < 0.12 ? 1 : 0 } }; },
};

const stage: Stage = async ({ box, choices, animate }) => {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  box.append(renderer.domElement);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(26, 1, 0.1, 100);
  scene.background = new THREE.Color("#b9bccb");
  const sun = new THREE.DirectionalLight("#ffe2b8", 3), sky = new THREE.AmbientLight("#ffffff", 1);
  sun.position.set(-3, 4, 4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.normalBias = 0.02;
  Object.assign(sun.shadow.camera, { left: -2.5, right: 2.5, top: 2.5, bottom: -2.5, near: 0.1, far: 30 });
  const floor = new THREE.Mesh(new THREE.CircleGeometry(3, 96).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: "#8fae8b" }));
  floor.receiveShadow = true;
  const doll = await Doll.make();
  scene.add(sun, sun.target, sky, floor, doll.group);

  light.uKey.value.copy(sun.position).normalize();
  light.uAir.value.copy(sky.color).multiplyScalar(sky.intensity);
  light.uDusk.value.copy(light.uAir.value);
  light.uKeyTint.value.copy(sun.color).multiplyScalar(sun.intensity * 0.15).addScalar(0.55);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.enablePan = false;
  controls.minDistance = 0.9;
  controls.maxDistance = 9;
  controls.maxPolarAngle = 1.62;
  const fit = (): void => {
    renderer.setPixelRatio(Math.min(small() ? 1.75 : 2, devicePixelRatio));
    renderer.setSize(box.clientWidth, box.clientHeight);
    camera.aspect = box.clientWidth / Math.max(1, box.clientHeight);
    camera.updateProjectionMatrix();
    light.uPixel.value = 2 * Math.tan(camera.fov * Math.PI / 360) / Math.max(600, box.clientHeight);
  };
  const frameHer = (): void => {
    const tall = 2.5, away = tall / 2 / Math.tan(camera.fov * Math.PI / 360) / Math.min(1, camera.aspect / 0.5);
    controls.target.set(0, 0.9, 0);
    camera.position.set(0.09, 0.12, 1).normalize().multiplyScalar(away).add(controls.target);
  };
  fit();
  frameHer();
  new ResizeObserver(fit).observe(box);

  let act: string | undefined, from: Pose = acting(0), current: Pose = from, turned = 0, clock = 0;
  const choose = (next?: string) => (): void => { from = current; act = next; doll.wake(); turned = clock; };
  choices([{ name: "Say hi", run: choose() }, ...Object.keys(ACTS).map((name) => ({ name, run: choose(name) }))]);

  animate((time, dt) => {
    clock = time;
    controls.update();
    camera.updateMatrixWorld(true);
    const since = time - turned, k = smoothstep(since, 0, 0.6);
    const goal = act === undefined ? acting(since % 8) : ACTS[act](time);
    current = k < 1 ? between(from, goal, k) : goal;
    if (act === undefined && k === 1) doll.film(since, camera);
    else { doll.pose(current); doll.draw(time, camera, dt); }
    renderer.render(scene, camera);
  });
};

export default stage;
