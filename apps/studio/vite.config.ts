import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";
import { dashboardPlugin } from "./dev/dashboardPlugin";
import { reviewPlugin } from "./dev/reviewPlugin";
import appRegistry from "../../packages/config/src/app-registry.json" with { type: "json" };

const mountPath = appRegistry.find((entry) => entry.id === "studio")?.mountPath;
if (!mountPath) {
  throw new Error("no app-registry entry with id studio");
}

export default defineConfig({
  base: mountPath,
  plugins: [react(), tailwindcss(), reviewPlugin(), dashboardPlugin()],
  server: { host: "localhost" },
  build: {
    target: "es2022",
    chunkSizeWarningLimit: 2000,
    rollupOptions: { input: ["index.html", "stage.html"] },
  },
});
