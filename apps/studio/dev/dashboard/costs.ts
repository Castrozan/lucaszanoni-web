import { execFile } from "node:child_process";
import { join } from "node:path";
import { LIBRARY } from "../reviewPlugin";

const METER = join(LIBRARY, "sessions/video-orchestrator/performance");
const FRESH = { bill: 60_000, running: 10_000 };

export type Meter = keyof typeof FRESH;

export const isMeter = (name: string): name is Meter => name in FRESH;

const kept = new Map<Meter, { at: number; text: Promise<string> }>();

const ask = (name: Meter) =>
  new Promise<string>((resolve, reject) =>
    execFile(
      "python3",
      [join(METER, name === "bill" ? "bill.py" : "running"), "--json"],
      { cwd: METER, maxBuffer: 32_000_000, timeout: 120_000 },
      (error, out) => (error ? reject(error) : resolve(out)),
    ),
  );

export function readMeter(name: Meter): Promise<string> {
  const last = kept.get(name);
  if (last && Date.now() - last.at < FRESH[name]) return last.text;
  const text = ask(name);
  kept.set(name, { at: Date.now(), text });
  text.catch(() => kept.delete(name));
  return text;
}
