import { readFileSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { Planned, Queue } from "../../src/dashboard/board";
import { Refusal } from "../http";
import { LIBRARY } from "../reviewPlugin";

export const QUEUE = "sessions/dashboard/queue.json";
const STATES = ["making", "next", "later", "dropped", "done"];
const PICTURE =
  /^(ours|sessions|videos|lemo-films|images|posters)\/(?!.*\.\.).+\.(mp4|jpe?g|png|webp)$/;

type Plan = {
  updated: string;
  films: Planned[];
  system: Planned[];
};

function readPlan(): Plan {
  const plan = JSON.parse(readFileSync(join(LIBRARY, QUEUE), "utf8")) as Plan;
  const unknown = [...plan.films, ...plan.system].find(
    ({ state }) => !STATES.includes(state),
  );
  if (unknown) throw new Error(`${unknown.id} has state "${unknown.state}"`);
  return plan;
}

export function readQueue(): Queue {
  const { films, system } = readPlan();
  return { films, system };
}

export const isQueued = (file: string) => {
  if (!PICTURE.test(file)) return false;
  const { films, system } = readPlan();
  return [...films, ...system].some(({ picture }) => picture === file);
};

const isWaiting = ({ state }: Planned) => state === "next" || state === "later";

export function changeQueue(id: string, choice: string): void {
  const plan = readPlan();
  const list = [plan.films, plan.system].find((rows) =>
    rows.some((row) => row.id === id),
  );
  const at = list?.findIndex((row) => row.id === id) ?? -1;
  const row = list?.[at];
  if (!list || !row) throw new Refusal(404, "that is not in the plan any more");
  if (choice === "back" ? row.state !== "dropped" : !isWaiting(row))
    throw new Refusal(409, `that is ${row.state} now`);
  if (choice === "first") {
    list.splice(at, 1);
    const front = list.findIndex(isWaiting);
    list.splice(front < 0 ? list.length : front, 0, { ...row, state: "next" });
  } else if (choice === "drop")
    list[at] = { ...row, state: "dropped", was: row.state };
  else if (choice === "back") {
    const { was = "later", ...rest } = row;
    list[at] = { ...rest, state: was };
  } else throw new Refusal(400, "first, drop or back");
  plan.updated = new Date().toISOString();
  const draft = join(LIBRARY, `${QUEUE}.${process.pid}`);
  writeFileSync(draft, `${JSON.stringify(plan, null, 2)}\n`);
  renameSync(draft, join(LIBRARY, QUEUE));
}
