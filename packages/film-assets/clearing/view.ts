import { AudioListener, MathUtils, PerspectiveCamera, Vector3 } from "three";
import { KeyboardCode, input, renderer, scene } from "./clay";
import { landHeight } from "./field/land";
import { ROCKS, TREES, trunkRadius } from "./field/plan";
import { START } from "./graybox/layout";

/**
 * The visitor's eyes. Until the first key or drag the view sways slowly where the reveal is seen best; after that:
 * WASD or arrows walk, Shift runs, a drag looks round, the wheel or Q and E go up and down.
 */
const EYE = 1.62, LOWEST = 0.35, HIGHEST = 9;
/** How far from the middle one can walk, and how thick the visitor is. */
const REACH = 44, WIDE = 0.35;
/** The first view: from `high` metres up, a little behind where the wave sets off. The first step brings the eyes down to the visitor's own height. */
const FIRST = { x: START.x + 0.4, z: START.z + 10.6, high: 3.9, yaw: 0.06, pitch: -0.045 };

export const camera = new PerspectiveCamera(50, 1, 0.1, 480);
scene.add(camera);
renderer.camera = camera;
export const listener = new AudioListener();
camera.add(listener);

const at = new Vector3(FIRST.x, FIRST.high, FIRST.z), speed = new Vector3(), way = new Vector3();
const turn = { yaw: FIRST.yaw, pitch: FIRST.pitch, yawGoal: FIRST.yaw, pitchGoal: FIRST.pitch };
/** Eyes above the ground, and where they are going. */
let high = FIRST.high, highGoal = FIRST.high;
let idle = true, walked = false, clock = 0;

/** Where the visitor's feet are; y is how far they hang above the ground. */
export const walker = new Vector3();

/** Stand somewhere else at once: eyes `y` metres above the ground at (x, z), turned by `yaw` to the left and `pitch` up. The tests take their pictures with it. */
export function lookFrom(x: number, y: number, z: number, yaw: number, pitch: number): void {
    at.set(x, y, z);
    speed.set(0, 0, 0);
    turn.yaw = turn.yawGoal = yaw;
    turn.pitch = turn.pitchGoal = pitch;
    high = highGoal = y;
    idle = false;
    walked = true;
}
/** Back to where the reveal is seen best. */
export function toFirstView(): void {
    at.set(FIRST.x, FIRST.high, FIRST.z);
    speed.set(0, 0, 0);
    turn.yaw = turn.yawGoal = FIRST.yaw;
    turn.pitch = turn.pitchGoal = FIRST.pitch;
    high = highGoal = FIRST.high;
    idle = true;
    walked = false;
    clock = 0;
}
function held(a: KeyboardCode, b: KeyboardCode): number { return input.keyboard.isDown(a) || input.keyboard.isDown(b) ? 1 : 0; }

/** Step out of trunks and boulders. */
function keepOut(x: number, z: number, r: number): void {
    const dx = at.x - x, dz = at.z - z, d = Math.hypot(dx, dz);
    if (d < r + WIDE && d > 0.001) { at.x = x + dx / d * (r + WIDE); at.z = z + dz / d * (r + WIDE); }
}

export function updateView(dt: number): void {
    const real = Math.min(0.05, Math.max(dt, 0.0001));
    clock += real;
    if (input.pointer.isDown(0) || input.pointer.isDown(2)) {
        const k = 2.2 / Math.max(300, window.innerHeight);
        turn.yawGoal -= input.pointer.movementX * k;
        turn.pitchGoal = MathUtils.clamp(turn.pitchGoal - input.pointer.movementY * k, -1.2, 1.2);
        idle = idle && Math.abs(input.pointer.movementX) + Math.abs(input.pointer.movementY) === 0;
    }
    turn.yaw = MathUtils.damp(turn.yaw, turn.yawGoal, 14, real);
    turn.pitch = MathUtils.damp(turn.pitch, turn.pitchGoal, 14, real);

    const ahead = held("KeyW", "ArrowUp") - held("KeyS", "ArrowDown"), aside = held("KeyD", "ArrowRight") - held("KeyA", "ArrowLeft"), up = held("KeyE", "PageUp") - held("KeyQ", "PageDown");
    way.set(-Math.sin(turn.yaw) * ahead + Math.cos(turn.yaw) * aside, 0, -Math.cos(turn.yaw) * ahead - Math.sin(turn.yaw) * aside);
    if (way.lengthSq() > 1) { way.normalize(); }
    way.multiplyScalar(held("ShiftLeft", "ShiftRight") > 0 ? 7.5 : 3.0);
    speed.x = MathUtils.damp(speed.x, way.x, 8, real);
    speed.z = MathUtils.damp(speed.z, way.z, 8, real);
    at.addScaledVector(speed, real);
    if (!walked && (ahead !== 0 || aside !== 0)) { walked = true; highGoal = EYE; }
    highGoal = MathUtils.clamp(highGoal - input.pointer.wheelDeltaY * 0.003 + up * 3 * real, LOWEST, HIGHEST);
    high = MathUtils.damp(high, highGoal, 5, real);
    if (ahead !== 0 || aside !== 0 || up !== 0 || input.pointer.wheelDeltaY !== 0) { idle = false; }

    for (const t of TREES) { keepOut(t.x, t.z, trunkRadius(t)); }
    for (const r of ROCKS) { if (high < r.h + 0.6) { keepOut(r.x, r.z, r.r * 0.9); } }
    const far = Math.hypot(at.x, at.z);
    if (far > REACH) { at.x *= REACH / far; at.z *= REACH / far; }

    const ground = landHeight(at.x, at.z);
    at.y = ground + high;
    walker.set(at.x, high < EYE + 0.1 ? 0 : high - EYE, at.z);
    camera.position.copy(at);
    let yaw = turn.yaw;
    if (idle) {
        // A slow sway, so that near things slide against far ones.
        const s = Math.sin(clock * 0.22);
        camera.position.x += s * 0.7;
        camera.position.y += 0.06 * Math.sin(clock * 0.31);
        yaw += s * 0.05;
    }
    camera.rotation.set(turn.pitch, yaw, 0, "YXZ");
    camera.aspect = window.innerWidth / Math.max(1, window.innerHeight);
    camera.updateProjectionMatrix();
}
