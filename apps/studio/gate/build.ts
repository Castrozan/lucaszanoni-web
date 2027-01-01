import { rmSync } from "node:fs";
import { resolve } from "node:path";
import { build } from "vite";

const STUDIO = resolve(import.meta.dirname, "..");
export const BUILT = resolve(STUDIO, "node_modules/.dashboard");

export async function keepBuilding(): Promise<void> {
  rmSync(BUILT, { recursive: true, force: true });
  const watcher = await build({
    root: STUDIO,
    mode: "owner",
    logLevel: "warn",
    build: {
      outDir: BUILT,
      assetsDir: "dashboard/assets",
      emptyOutDir: false,
      watch: { buildDelay: 2000 },
    },
  });
  if (!("on" in watcher)) throw new Error("vite did not watch the studio");
  await new Promise<void>((built) => {
    watcher.on("event", (event) => {
      if (event.code === "END") built();
      if (event.code === "ERROR") console.error(event.error);
    });
  });
}
