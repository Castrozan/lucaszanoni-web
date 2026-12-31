import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import type { Stage } from "../kit/room";
import file from "./astolfo.glb?url";

const TALL = 1.64;

const stage: Stage = async ({ box, choices, animate }) => {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.shadowMap.enabled = true;
  box.append(renderer.domElement);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(26, 1, 0.05, 50);
  scene.background = new THREE.Color("#dfe8e6");
  const { scene: model } = await new GLTFLoader().loadAsync(file);
  const steps = new THREE.DataTexture(new Uint8Array([205, 255]), 2, 1, THREE.RedFormat);
  steps.needsUpdate = true;
  model.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    const old = o.material as THREE.MeshBasicMaterial;
    if (old.map) old.map.anisotropy = 8;
    o.material = new THREE.MeshToonMaterial({ map: old.map, color: old.color, side: old.side, transparent: old.transparent, alphaTest: old.alphaTest, gradientMap: steps });
    o.frustumCulled = false;
    o.castShadow = true;
  });
  model.updateMatrixWorld(true);
  const bounds = new THREE.Box3().setFromObject(model, true);
  model.scale.multiplyScalar(TALL / (bounds.max.y - bounds.min.y));
  model.updateMatrixWorld(true);
  bounds.setFromObject(model, true);
  const middle = bounds.getCenter(new THREE.Vector3());
  model.position.sub(new THREE.Vector3(middle.x, bounds.min.y, middle.z));

  const bone = (part: string): THREE.Object3D => {
    let found: THREE.Object3D | undefined;
    model.traverse((o) => { if (new RegExp(`Bip01_${part}_\\d+$`).test(o.name)) found ??= o; });
    if (!found) throw new Error(`the model has no ${part}`);
    return found;
  };
  const joints = ["Pelvis", "Spine1", "Head1", "L_UpperArm", "R_UpperArm", "L_Forearm", "R_Forearm", "L_Hand", "R_Hand"].map((part) => {
    const joint = bone(part);
    return { part, joint, rest: joint.quaternion.clone(), above: joint.parent!.getWorldQuaternion(new THREE.Quaternion()) };
  });
  const turn = new THREE.Quaternion(), euler = new THREE.Euler();
  const bend = (part: string, x: number, y: number, z: number): void => {
    const { joint, rest, above } = joints.find((one) => one.part === part)!;
    turn.setFromEuler(euler.set(x, y, z));
    joint.quaternion.copy(above).invert().multiply(turn).multiply(above).multiply(rest);
  };
  const breathe = (time: number): void => {
    const breath = Math.sin(time * 1.7), idle = Math.sin(time * 0.6);
    bend("Pelvis", 0, 0.06 * idle, 0);
    bend("Spine1", -0.015 * breath, 0.05 * idle, 0.012 * idle);
    bend("Head1", 0.02 * breath, 0.22 * Math.sin(time * 0.45), 0.05 * Math.sin(time * 0.7));
    for (const [side, s] of [["L", 1], ["R", -1]] as const) {
      bend(`${side}_UpperArm`, 0.05 + 0.02 * breath, 0, s * (-0.56 + 0.02 * breath));
      bend(`${side}_Forearm`, -0.28 - 0.04 * idle * s, 0, s * -0.1);
    }
  };

  const sun = new THREE.DirectionalLight("#ffffff", 2);
  sun.position.set(-2, 4, 4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.normalBias = 0.02;
  Object.assign(sun.shadow.camera, { left: -2.5, right: 2.5, top: 2.5, bottom: -2.5, near: 0.1, far: 30 });
  const floor = new THREE.Mesh(new THREE.CircleGeometry(3, 96).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: "#b5cbc3" }));
  floor.receiveShadow = true;
  scene.add(sun, new THREE.AmbientLight("#ffffff", 1.6), floor, model);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.enablePan = false;
  controls.minDistance = 0.6;
  controls.maxDistance = 9;
  controls.maxPolarAngle = 1.62;
  const look = (height: number, tall: number): void => {
    const away = tall / 2 / Math.tan(camera.fov * Math.PI / 360) / Math.min(1, camera.aspect / 0.5);
    controls.target.set(0, height, 0);
    camera.position.set(0.12, height + away * 0.03, away);
  };
  const fit = (): void => {
    renderer.setPixelRatio(Math.min(2, devicePixelRatio));
    renderer.setSize(box.clientWidth, box.clientHeight);
    camera.aspect = box.clientWidth / Math.max(1, box.clientHeight);
    camera.updateProjectionMatrix();
  };
  fit();
  new ResizeObserver(fit).observe(box);
  const whole = (): void => { controls.autoRotate = false; look(0.74, 2.3); };
  whole();
  choices([
    { name: "Whole", run: whole },
    { name: "Face", run: () => { controls.autoRotate = false; look(1.42, 0.52); } },
    { name: "Turn", run: () => { look(0.74, 2.3); controls.autoRotate = true; controls.autoRotateSpeed = 5; } },
  ]);
  animate((time) => { breathe(time); controls.update(); renderer.render(scene, camera); });
};

export default stage;
