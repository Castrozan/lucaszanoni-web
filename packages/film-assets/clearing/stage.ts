import "./quality";
import { Vector3 } from "three";
import type { Stage } from "../kit/room";
import { input, renderer, scene, texturesReady } from "./clay";
import { updateField } from "./field";
import { updateDaylight } from "./field/daylight";
import { SETTLED, wave } from "./field/wave";
import { drawScreen } from "./fx/screen";
import { settings } from "./settings";
import { camera, updateView, walker } from "./view";

const WALK_KEYS = ["KeyW", "KeyA", "KeyS", "KeyD", "KeyQ", "KeyE", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "ShiftLeft", "ShiftRight"];

const stage: Stage = async ({ box, choices, animate }) => {
  const canvas = renderer.domElement, keys = new Set<string>();
  box.append(canvas);
  canvas.style.touchAction = "none";
  let pace: "stand" | "walk" | "run" = "stand", dragging = false, seen = new Vector3();
  const { pointer } = input;
  input.keyboard.isDown = (key: string) => keys.has(key) || (pace !== "stand" && key === "KeyW") || (pace === "run" && key === "ShiftLeft");
  pointer.isDown = () => dragging;
  canvas.onpointerdown = (event) => { dragging = true; canvas.setPointerCapture(event.pointerId); seen.set(event.clientX, event.clientY, 0); };
  canvas.onpointermove = (event) => {
    if (!dragging) return;
    pointer.movementX += event.clientX - seen.x;
    pointer.movementY += event.clientY - seen.y;
    seen.set(event.clientX, event.clientY, 0);
  };
  canvas.onpointerup = canvas.onpointercancel = () => { dragging = false; };
  canvas.addEventListener("wheel", (event) => { event.preventDefault(); pointer.wheelDeltaY += event.deltaY; }, { passive: false });
  addEventListener("keydown", (event) => { if (WALK_KEYS.includes(event.code)) { keys.add(event.code); event.preventDefault(); } });
  addEventListener("keyup", (event) => keys.delete(event.code));
  addEventListener("blur", () => keys.clear());
  choices([
    { name: "Stand", run: () => { pace = "stand"; } },
    { name: "Walk", run: () => { pace = "walk"; } },
    { name: "Run", run: () => { pace = "run"; } },
  ]);

  const fit = (): void => {
    renderer.setPixelRatio(Math.min(settings.rich ? 2 : 1.25, devicePixelRatio));
    renderer.setSize(innerWidth, innerHeight);
  };
  fit();
  addEventListener("resize", fit);
  await texturesReady();
  wave.uWave.value = SETTLED;

  let frames = 0, slow = 0;
  animate((_, dt) => {
    updateView(dt);
    camera.updateMatrixWorld(true);
    pointer.movementX = pointer.movementY = pointer.wheelDeltaY = 0;
    updateDaylight(camera.position, 1, dt);
    updateField(camera, walker, dt);
    drawScreen(camera, 1, dt);
    if (!settings.rich) { renderer.setRenderTarget(null); renderer.render(scene, camera); return; }
    if (++frames > 20 && dt > 0.045) slow++;
    if (frames === 80) {
      if (slow > 30) { settings.rich = false; fit(); }
      frames = slow = 0;
    }
  });
};

export default stage;
