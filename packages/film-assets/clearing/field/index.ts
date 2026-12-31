import { PerspectiveCamera, Vector3 } from "three";
import { renderer } from "../clay";
import "./land";
import { updateBushes } from "./bushes";
import { updateButterflies } from "./butterflies";
import { updateDistance } from "./distance";
import { updateDrift } from "./drift";
import { updateFalls } from "./falls";
import { updateFlowers } from "./flowers";
import { updateGrass } from "./grass";
import { updateRocks } from "./rocks";
import { updateSky } from "./sky";
import { updateTrees } from "./trees";
import { countFrames } from "./wave";
import { wood } from "./wood";

const look = new Vector3();
// Trees and bushes have added their trunks and limbs by now.
wood.build();

/** Everything in the meadow, once a frame, after the camera has moved. The grass parts round `walker`. */
export function updateField(camera: PerspectiveCamera, walker: Vector3, dt: number): void {
    countFrames();
    camera.getWorldDirection(look);
    updateGrass(camera.position, look, walker, dt);
    updateTrees();
    updateBushes();
    updateRocks();
    updateFlowers(camera.position);
    updateButterflies();
    updateDrift();
    updateSky(camera.fov, window.innerHeight * renderer.pixelRatio);
    updateDistance();
    updateFalls();
}
