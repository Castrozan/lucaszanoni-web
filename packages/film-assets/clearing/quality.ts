import { small } from "../kit/room";
import { shadows } from "./clay";
import { settings } from "./settings";

settings.rich = !small();
shadows.reach = 34;
shadows.size = settings.rich ? 4096 : 2048;
