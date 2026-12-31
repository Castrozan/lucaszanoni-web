import * as THREE from "three";
import { blend, looseFist, openHand, peaceSign } from "../girl/model/pose";
import { turned } from "../girl/model/moves";
import { light } from "../pilot/src/world/light";
import { acting, Doll } from "../girl/doll";

type Frame = (time: number) => void;
type Stage = { scene: THREE.Scene; camera: THREE.PerspectiveCamera; sun?: THREE.DirectionalLight; sky?: THREE.AmbientLight; frame?: Frame };

const LINES_BEFORE = 3;
const HANDS = { openHand: openHand(1, 0.08), peaceSign: peaceSign(1), fist: looseFist(1) };

const complaints: string[] = [];
for (const kind of ["warn", "error"] as const) {
  const say = console[kind];
  console[kind] = (...words: unknown[]): void => {
    if (String(words[0]).startsWith("THREE.")) complaints.push(words.join(" "));
    say(...words);
  };
}

export class Mistake extends Error {
  constructor(message: string, readonly line?: number) { super(message); }
}

function mistake(error: unknown): Mistake {
  const told = error instanceof Error ? error : new Error(String(error));
  const at = /<anonymous>:(\d+):\d+/.exec(told.stack ?? "");
  return new Mistake(told.message, at ? Number(at[1]) - LINES_BEFORE : undefined);
}

export class Theatre {
  private readonly renderer: THREE.WebGLRenderer;
  private stage?: Stage;
  private code?: string;
  private girl?: Doll;
  private withGirl = false;
  private started = 0;
  private before = 0;

  constructor(private readonly box: HTMLElement, private readonly fail: (error: Mistake) => void) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.renderer.shadowMap.enabled = true;
    box.append(this.renderer.domElement);
    new ResizeObserver(() => this.fit()).observe(box);
    this.fit();
    this.renderer.setAnimationLoop(() => this.tick());
  }

  meet(girl: Doll): void { this.girl = girl; }

  open(withGirl: boolean): void {
    this.withGirl = withGirl;
    this.code = undefined;
    this.started = performance.now();
  }

  play(code: string): void {
    const last = this.code;
    try {
      this.perform(code);
    } catch (error) {
      if (last !== undefined) this.perform(last);
      throw mistake(error);
    }
  }

  private perform(code: string): void {
    const old = this.stage;
    const stage = this.build();
    complaints.length = 0;
    this.girl?.reset();
    const given = {
      THREE, scene: stage.scene, camera: stage.camera, animate: (frame: Frame) => {
        if (typeof frame !== "function") throw new Error("animate needs a function: animate((time) => { ... })");
        stage.frame = frame;
      },
      ...(this.withGirl ? { girl: this.girl, sun: stage.sun, sky: stage.sky, floor: stage.scene.getObjectByName("floor"), moment: acting, turned, blend, ...HANDS } : {}),
    };
    new Function(...Object.keys(given), `"use strict";\n${code}`)(...Object.values(given));
    if (this.withGirl) this.girl!.repaint();
    this.draw(stage);
    this.stage = stage;
    this.code = code;
    if (old !== undefined) this.clear(old);
  }

  private build(): Stage {
    const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(26, 1, 0.1, 100);
    scene.background = new THREE.Color(this.withGirl ? "#b9bccb" : "#20232e");
    if (!this.withGirl) return { scene, camera };
    const sun = new THREE.DirectionalLight("#ffe2b8", 3), sky = new THREE.AmbientLight("#ffffff", 1);
    sun.position.set(-3, 4, 4);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.normalBias = 0.02;
    Object.assign(sun.shadow.camera, { left: -2.5, right: 2.5, top: 2.5, bottom: -2.5, near: 0.1, far: 30 });
    const floor = new THREE.Mesh(new THREE.CircleGeometry(3, 96).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: "#8fae8b" }));
    floor.name = "floor";
    floor.receiveShadow = true;
    camera.position.set(0.3, 1.2, 5.2);
    camera.lookAt(0, 1, 0);
    scene.add(sun, sun.target, sky, floor, this.girl!.group);
    return { scene, camera, sun, sky };
  }

  private draw(stage: Stage): void {
    const now = performance.now(), time = (now - this.started) / 1000, dt = Math.min(0.1, Math.max(0.001, (now - this.before) / 1000));
    const { scene, camera, sun, sky } = stage;
    this.before = now;
    stage.frame?.(time);
    camera.aspect = this.box.clientWidth / Math.max(1, this.box.clientHeight);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld(true);
    this.check(stage);
    if (sun !== undefined && sky !== undefined) {
      light.uKey.value.copy(sun.position).normalize();
      light.uAir.value.copy(sky.color).multiplyScalar(sky.intensity);
      light.uDusk.value.copy(light.uAir.value);
      light.uKeyTint.value.copy(sun.color).multiplyScalar(sun.intensity * 0.15).addScalar(0.55);
      light.uPixel.value = 2 * Math.tan(camera.fov * Math.PI / 360) / Math.max(600, this.box.clientHeight);
      this.girl!.draw(time, camera, dt);
    }
    this.renderer.render(scene, camera);
    if (complaints.length > 0) throw new Error(complaints.splice(0).join("\n").replace(/^THREE\.\w+: /, ""));
  }

  private check({ scene, camera }: Stage): void {
    const sound = (o: THREE.Object3D): void => {
      o.updateMatrix();
      if (!o.matrix.elements.every(Number.isFinite)) throw new Error(`The ${o.name || o.type} has a position, turn or size that is not a number`);
    };
    sound(camera);
    if (!camera.projectionMatrix.elements.every(Number.isFinite)) throw new Error("camera.fov is not a number");
    const visit = (o: THREE.Object3D): void => {
      if (o === this.girl?.group) return;
      sound(o);
      const { color, intensity, material } = o as unknown as { color?: unknown; intensity?: unknown; material?: { color?: unknown } };
      for (const c of [color, material?.color]) if (c !== undefined && !(c instanceof THREE.Color && c.toArray().every(Number.isFinite))) throw new Error(`Set the colour of the ${o.name || o.type} with color.set("#ff0000")`);
      if (intensity !== undefined && !Number.isFinite(intensity)) throw new Error(`The intensity of the ${o.type} is not a number`);
      o.children.forEach(visit);
    };
    visit(scene);
    if (this.withGirl) for (const [name, c] of Object.entries(this.girl!.colours)) if (!c.toArray().every(Number.isFinite)) throw new Error(`girl.colours.${name} is not a colour`);
  }

  private tick(): void {
    if (this.stage === undefined || this.code === undefined) return;
    try {
      this.draw(this.stage);
    } catch (error) {
      this.stage.frame = undefined;
      this.fail(mistake(error));
    }
  }

  private clear({ scene }: Stage): void {
    if (this.girl !== undefined && this.girl.group.parent === scene) scene.remove(this.girl.group);
    scene.traverse((o) => {
      const { geometry, material } = o as Partial<THREE.Mesh>;
      geometry?.dispose();
      for (const m of [material ?? []].flat()) m.dispose();
      if (o instanceof THREE.DirectionalLight) o.dispose();
    });
  }

  private fit(): void {
    this.renderer.setPixelRatio(Math.min(2, devicePixelRatio));
    this.renderer.setSize(this.box.clientWidth, Math.max(1, this.box.clientHeight));
  }
}
