import { drawFrame, prepareFilm } from "./frame.mjs";
import film from "./last-train.mjs";
import { playReel } from "../kit/reel";
import type { Stage } from "../kit/room";
import sound from "./sound.m4a?url";

const stage: Stage = (room) =>
  playReel(room, prepareFilm(film), drawFrame, sound);

export default stage;
