import { drawFrame, prepareFilm } from "./frame.mjs";
import film from "./last-train.mjs";
import { playReel } from "../kit/reel";
import type { Stage } from "../kit/room";

const stage: Stage = (room) => playReel(room, prepareFilm(film), drawFrame);

export default stage;
